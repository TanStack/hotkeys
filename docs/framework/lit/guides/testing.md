---
title: Testing Hotkeys in Lit
id: testing
description: Write reliable unit and element tests for Lit hotkeys by resetting singleton managers, pinning the target platform, testing sequences and shadow DOM inputs, and mocking lock keys.
---

Because TanStack Hotkeys uses page-level singletons for the [hotkey manager](./hotkey-manager) and held-key tracker, two habits keep element and controller tests deterministic across operating systems and test files: resetting those singletons after each test, and pinning `platform`.

> [!NOTE]
> The examples below use `@customElement` and `@hotkey`, so configure your test runner to compile decorators the same way your app build does. Without decorator support, register the same hotkeys with `HotkeyController`.

## Reset singletons between tests

Disconnecting an element cleans up its `@hotkey` and `HotkeyController` registrations, but imperative registrations (`manager.register`), manual scopes (`activateScope`), held-key state, and registrations left behind by failed tests remain in the singleton instances.

Remove test elements and reset `HotkeyManager` and `KeyStateTracker` in `afterEach`:

```ts
import { afterEach, expect, it, vi } from 'vitest'
import { LitElement } from 'lit'
import { customElement } from 'lit/decorators.js'
import { HotkeyManager, KeyStateTracker, hotkey } from '@tanstack/lit-hotkeys'

@customElement('test-editor')
class TestEditor extends LitElement {
  @hotkey('Mod+S', { platform: 'mac' })
  save() {
    this.dispatchEvent(new CustomEvent('save'))
  }
}

afterEach(() => {
  document.body.replaceChildren()
  HotkeyManager.resetInstance()
  KeyStateTracker.resetInstance()
})

it('saves with Mod+S', async () => {
  const save = vi.fn()
  const editor = new TestEditor()
  editor.addEventListener('save', save)

  document.body.append(editor)
  await editor.updateComplete
  document.dispatchEvent(
    new KeyboardEvent('keydown', { key: 's', metaKey: true, bubbles: true }),
  )

  expect(save).toHaveBeenCalledOnce()
})
```

`resetInstance()` tears down all listeners and clears registrations so the next test starts fresh.

## Pin the platform

Simulated DOM environments do not always match your dev machine or CI runner (for example, `happy-dom` on macOS detects `'windows'`), which changes what `Mod` resolves to. Because Lit has no provider component, pass `platform` on each hotkey (or reuse a shared options object) and pass the same `platform` to `FormatForDisplayController` and `HotkeyHintController`:

```ts
const testOptions = { platform: 'mac' } as const

@hotkey('Mod+S', testOptions)
save() {}

private formatForDisplay = new FormatForDisplayController(this, testOptions)
```

## Dispatch keyboard events

Keep five details in mind when creating synthetic `KeyboardEvent` instances:

- **Set `bubbles: true` and `cancelable: true`.** Listeners attach to `document` or target elements, and asserting `event.defaultPrevented` requires `cancelable: true`.
- **Set `composed: true` inside a shadow root.** An event dispatched on an element inside a Lit shadow root stops at the shadow boundary without `composed: true`, so a `document` hotkey never sees it.
- **Include `code` for physical bindings.** Bindings like `[KeyS]` match `event.code`, not `event.key`:

```ts
const event = new KeyboardEvent('keydown', {
  key: 's',
  code: 'KeyS',
  metaKey: true,
  bubbles: true,
  cancelable: true,
})
document.dispatchEvent(event)
expect(event.defaultPrevented).toBe(true)
```

- **Dispatch `keydown` before `keyup`.** Hotkeys with `eventType: 'keyup'` only fire on the release of a matching press they observed.
- **Simulate key repeat.** Pass `repeat: true` to test `requireReset: true` chords (repeats never advance sequences). A non-repeat `keydown` counts as a fresh press even without an intervening `keyup`.

## Test sequences and timeouts

Dispatch each step in order and use fake timers to test the sequence `timeout` (`1000` ms by default):

```ts
vi.useFakeTimers()
try {
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'g', bubbles: true }))
  vi.advanceTimersByTime(500)
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'h', bubbles: true }))
  expect(goHome).toHaveBeenCalledOnce()
} finally {
  vi.useRealTimers()
}
```

## Test hotkey hints

[`HotkeyHintController`](./hotkey-hints) waits 250 milliseconds before it shows a hint. Hold the modifier without pressing another key, then advance fake timers past the delay, or pass `delay: 0` to the hint. The hint mode outlives `resetInstance()`, so if a test changes it, call `setHotkeyHintMode('matching')` afterwards.

## Test element targets and inputs

To test element-scoped hotkeys or `ignoreInputs` inside an `<input>` or `<textarea>`, await `editor.updateComplete` (so `HotkeyController` has read its `target`), focus the element, and dispatch the event directly on it with `bubbles: true` and `composed: true` when inside a shadow root:

```ts
await editor.updateComplete
const input = editor.shadowRoot!.querySelector('input')!
input.focus()
input.dispatchEvent(
  new KeyboardEvent('keydown', { key: 'k', bubbles: true, composed: true }),
)
expect(shortcutCallback).not.toHaveBeenCalled()
```

## Test lock keys

Simulated DOMs such as `happy-dom` ignore `modifierCapsLock` in `KeyboardEvent` init options, and the key state tracker only reads trusted events. To test elements using [`KeyLockStateController`](./key-lock-state), define `isTrusted` and `getModifierState` on the test event before dispatching:

```ts
import { afterEach, expect, it } from 'vitest'
import { KeyStateTracker } from '@tanstack/lit-hotkeys'
import type { LockKey } from '@tanstack/lit-hotkeys'
import { PasswordField } from './password-field'

afterEach(() => {
  document.body.replaceChildren()
  KeyStateTracker.resetInstance()
})

function withLocks<TEvent extends Event>(
  event: TEvent,
  locks: Partial<Record<LockKey, boolean>>,
): TEvent {
  Object.defineProperty(event, 'isTrusted', { value: true })
  Object.defineProperty(event, 'getModifierState', {
    value: (key: string) => locks[key as LockKey] === true,
  })
  return event
}

it('warns when Caps Lock is on', async () => {
  const field = new PasswordField()
  document.body.append(field)
  await field.updateComplete

  document.dispatchEvent(
    withLocks(
      new KeyboardEvent('keydown', { key: 'A', code: 'KeyA', bubbles: true }),
      { CapsLock: true },
    ),
  )
  await field.updateComplete

  expect(field.shadowRoot?.querySelector('[role="status"]')?.textContent).toBe(
    'Caps Lock is on',
  )
})
```

This helper works in `happy-dom`. Real browsers and `jsdom` do not let scripts redefine `isTrusted`.
