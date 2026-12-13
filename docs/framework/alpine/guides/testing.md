---
title: Testing Hotkeys in Alpine
id: testing
description: Write reliable unit and component tests for Alpine hotkeys by resetting singleton managers, pinning the target platform, testing sequences and inputs, and mocking lock keys.
---

Because TanStack Hotkeys uses page-level singletons for the [hotkey manager](./hotkey-manager) and held-key tracker, two habits keep component and scope tests deterministic across operating systems and test files: resetting those singletons after each test, and pinning `platform`.

## Reset singletons between tests

Destroying an owner from `createHotkeysScope` cleans up its `createHotkey` registrations, but imperative registrations (`manager.register`), manual scopes (`activateScope`), held-key state, and registrations left behind by failed tests remain in the singleton instances.

Destroy every created scope and reset `HotkeyManager` and `KeyStateTracker` in `afterEach`:

```ts
import Alpine from 'alpinejs'
import { afterEach, expect, it, vi } from 'vitest'
import {
  HotkeyManager,
  KeyStateTracker,
  createHotkeysScope,
  hotkeysPlugin,
} from '@tanstack/alpine-hotkeys'

Alpine.plugin(hotkeysPlugin)

const scopes: Array<ReturnType<typeof createHotkeysScope>> = []

afterEach(() => {
  scopes.splice(0).forEach((scope) => scope.destroy())
  HotkeyManager.resetInstance()
  KeyStateTracker.resetInstance()
  document.body.replaceChildren()
})

it('saves with Mod+S', () => {
  const save = vi.fn()
  const hotkeys = createHotkeysScope({ platform: 'mac' })
  scopes.push(hotkeys)

  hotkeys.createHotkey('Mod+S', save)
  document.dispatchEvent(
    new KeyboardEvent('keydown', { key: 's', metaKey: true, bubbles: true }),
  )

  expect(save).toHaveBeenCalledOnce()
})
```

Register `Alpine.plugin(hotkeysPlugin)` before calling `createHotkeysScope()`. Tests do not need mounted DOM markup unless they use `Alpine.data`. `resetInstance()` tears down all listeners and clears registrations so the next test starts fresh.

To test an `Alpine.data` component, install `hotkeysPlugin` first, mount the markup, call `Alpine.initTree(element)`, and call `Alpine.destroyTree(element)` during cleanup.

## Pin the platform

Simulated DOM environments do not always match your dev machine or CI runner (for example, `happy-dom` on macOS detects `'windows'`), which changes what `Mod` resolves to. Pass `platform` to `createHotkeysScope` or on an individual hotkey:

```ts
const hotkeys = createHotkeysScope({ platform: 'mac' }) // Hotkeys, recorders, and labels

hotkeys.createHotkey('Mod+S', save, { platform: 'mac' }) // Single hotkey
```

## Dispatch keyboard events

Keep five details in mind when creating synthetic `KeyboardEvent` instances:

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
- **Flush Alpine updates after state changes.** Reactive options and getters update on Alpine's next tick, so `await Alpine.nextTick()` before dispatching the next keypress.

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

[`createHotkeyHint`](./hotkey-hints) waits 250 milliseconds before it shows a hint. Hold the modifier without pressing another key, then advance fake timers past the delay, or pass `delay: 0` to the hint. The hint mode outlives `resetInstance()`, so if a test changes it, call `setHotkeyHintMode('matching')` afterwards.

## Test element targets and inputs

To test element-scoped hotkeys or `ignoreInputs` inside an `<input>` or `<textarea>`, focus the element first and dispatch the event directly on it with `bubbles: true`:

```ts
const input = document.querySelector('input')!
input.focus()
input.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', bubbles: true }))
expect(shortcutCallback).not.toHaveBeenCalled()
```

When a `target` getter reads `$refs` or reactive state, call `Alpine.initTree(element)` and `await Alpine.nextTick()` before dispatching an event on the target.

## Test lock keys

Simulated DOMs such as `happy-dom` ignore `modifierCapsLock` in `KeyboardEvent` init options, and the key state tracker only reads trusted events. To test components using [`createKeyLockState`](./key-lock-state), define `isTrusted` and `getModifierState` on the test event before dispatching:

```ts
import Alpine from 'alpinejs'
import { afterEach, expect, it } from 'vitest'
import {
  KeyStateTracker,
  createHotkeysScope,
  hotkeysPlugin,
} from '@tanstack/alpine-hotkeys'
import type { LockKey } from '@tanstack/alpine-hotkeys'

Alpine.plugin(hotkeysPlugin)

const scopes: Array<ReturnType<typeof createHotkeysScope>> = []

afterEach(() => {
  scopes.splice(0).forEach((scope) => scope.destroy())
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

it('reports Caps Lock from a trusted event', () => {
  const hotkeys = createHotkeysScope()
  scopes.push(hotkeys)
  const capsLock = hotkeys.createKeyLockState('CapsLock')
  expect(capsLock.value).toBe(null)

  document.dispatchEvent(
    withLocks(
      new KeyboardEvent('keydown', { key: 'A', code: 'KeyA', bubbles: true }),
      { CapsLock: true },
    ),
  )

  expect(capsLock.value).toBe(true)
})
```

This helper works in `happy-dom`. Real browsers and `jsdom` do not let scripts redefine `isTrusted`.
