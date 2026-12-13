---
title: Testing Hotkeys in Solid
id: testing
description: Write reliable unit and component tests for Solid hotkeys by resetting singleton managers, pinning the target platform, testing sequences and inputs, and mocking lock keys.
---

Because TanStack Hotkeys uses page-level singletons for the [hotkey manager](./hotkey-manager) and held-key tracker, two habits keep component and primitive tests deterministic across operating systems and test files: resetting those singletons after each test, and pinning `platform`.

## Reset singletons between tests

Disposing a component cleans up its `createHotkey` registrations, but imperative registrations (`manager.register`), manual scopes (`activateScope`), held-key state, and registrations left behind by failed tests remain in the singleton instances.

Call `cleanup()` and reset `HotkeyManager` and `KeyStateTracker` in `afterEach`:

```tsx
import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, render } from '@solidjs/testing-library'
import {
  HotkeyManager,
  KeyStateTracker,
  createHotkey,
} from '@tanstack/solid-hotkeys'

afterEach(() => {
  cleanup()
  HotkeyManager.resetInstance()
  KeyStateTracker.resetInstance()
})

it('saves with Mod+S', () => {
  const save = vi.fn()

  function Editor() {
    createHotkey('Mod+S', save, { platform: 'mac' })
    return null
  }

  render(() => <Editor />)
  document.dispatchEvent(
    new KeyboardEvent('keydown', { key: 's', metaKey: true, bubbles: true }),
  )

  expect(save).toHaveBeenCalledOnce()
})
```

`resetInstance()` tears down all listeners and clears registrations so the next test starts fresh.

## Pin the platform

Simulated DOM environments do not always match your dev machine or CI runner (for example, `happy-dom` on macOS detects `'windows'`), which changes what `Mod` resolves to. Pass `platform` on the primitive or wrap your test tree in [`HotkeysProvider`](./hotkeys-provider-and-scopes):

```tsx
render(() => (
  <HotkeysProvider defaultOptions={{ platform: 'mac' }}>
    <Editor />
  </HotkeysProvider>
))
```

## Dispatch keyboard events

Keep these details in mind when creating synthetic `KeyboardEvent` instances:

- **Set `bubbles: true` and `cancelable: true`.** Listeners attach to `document` or target elements, and asserting `event.defaultPrevented` requires `cancelable: true`.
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
- **Flush signal updates with `flush()`.** Solid 2 batches signal writes. When a callback updates a signal or a test triggers a click, call `flush()` from `'solid-js'` before asserting on the DOM or dispatching the next key.

## Test sequences and timeouts

Dispatch each step in order and use fake timers to test the sequence `timeout` (`1000` ms by default):

```tsx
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

[`createHotkeyHint`](./hotkey-hints) waits 250 milliseconds before it shows a hint. Hold the modifier without pressing another key, then advance fake timers past the delay, or pass `delay: 0` to the hint. The hint mode outlives `resetInstance()`, so if a test changes it, call `setHotkeyHintMode('matching')` afterwards.

## Test element targets and inputs

To test element-scoped hotkeys or `ignoreInputs` inside an `<input>` or `<textarea>`, focus the element first and dispatch the event directly on it with `bubbles: true`:

```ts
const { getByRole } = render(() => <Search />)
const input = getByRole('textbox')
input.focus()
input.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', bubbles: true }))
expect(shortcutCallback).not.toHaveBeenCalled()
```

## Test lock keys

Simulated DOMs such as `happy-dom` ignore `modifierCapsLock` in `KeyboardEvent` init options, and the key state tracker only reads trusted events. To test components using [`createKeyLockState`](./key-lock-state), define `isTrusted` and `getModifierState` on the test event before dispatching, then call `flush()`:

```tsx
import { afterEach, expect, it } from 'vitest'
import { flush } from 'solid-js'
import { cleanup, render } from '@solidjs/testing-library'
import { KeyStateTracker } from '@tanstack/solid-hotkeys'
import type { LockKey } from '@tanstack/solid-hotkeys'
import { PasswordField } from './PasswordField'

afterEach(() => {
  cleanup()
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

it('warns when Caps Lock is on', () => {
  const view = render(() => <PasswordField />)

  document.dispatchEvent(
    withLocks(
      new KeyboardEvent('keydown', { key: 'A', code: 'KeyA', bubbles: true }),
      { CapsLock: true },
    ),
  )
  flush()

  expect(view.getByRole('status').textContent).toBe('Caps Lock is on')
})
```

This helper works in `happy-dom`. Real browsers and `jsdom` do not let scripts redefine `isTrusted`.
