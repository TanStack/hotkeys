---
title: Testing Hotkeys
id: testing
description: Write reliable unit tests for plain JavaScript hotkeys by resetting singleton managers, pinning the target platform, testing sequences and inputs, and mocking lock keys.
---

Because TanStack Hotkeys uses page-level singletons for the [hotkey manager](./hotkey-manager) and held-key tracker, two habits keep tests deterministic across operating systems and test files: resetting those singletons after each test, and pinning `platform`.

## Reset singletons between tests

Registrations (`manager.register`), manual scopes (`activateScope`), held-key state, and registrations left behind by failed tests stay in the singleton instances until something removes them.

Reset `HotkeyManager` and `KeyStateTracker` in `afterEach`:

```ts
import { afterEach, expect, it, vi } from 'vitest'
import {
  HotkeyManager,
  KeyStateTracker,
  getHotkeyManager,
} from '@tanstack/hotkeys'

afterEach(() => {
  document.body.replaceChildren()
  HotkeyManager.resetInstance()
  KeyStateTracker.resetInstance()
})

it('saves with Mod+S', () => {
  const save = vi.fn()
  getHotkeyManager().register('Mod+S', save, { platform: 'mac' })

  document.dispatchEvent(
    new KeyboardEvent('keydown', { key: 's', metaKey: true, bubbles: true }),
  )

  expect(save).toHaveBeenCalledOnce()
})
```

`resetInstance()` tears down all listeners and clears registrations so the next test starts fresh. The next call to `getHotkeyManager()` or `getKeyStateTracker()` creates a new instance.

A reset leaves behind any reference to the old instance. If a module stores the manager or tracker in a top-level variable, or subscribes to one of its stores when it is imported, it keeps using the destroyed instance in later tests. Call `getHotkeyManager()` and `getKeyStateTracker()` inside the functions that need them, and have setup functions return a cleanup function that your test calls:

```ts
import { getHotkeyManager } from '@tanstack/hotkeys'

export function setupEditor(onSave: () => void) {
  const handle = getHotkeyManager().register('Mod+S', onSave)
  return () => handle.unregister()
}
```

## Pin the platform

Simulated DOM environments do not always match your dev machine or CI runner (for example, `happy-dom` on macOS detects `'windows'`), which changes what `Mod` resolves to. The manager has no default options, so pass `platform` on each registration (or reuse a shared options object) and pass the same `platform` to `formatForDisplay`:

```ts
import { formatForDisplay, getHotkeyManager } from '@tanstack/hotkeys'

const testOptions = { platform: 'mac' } as const

getHotkeyManager().register('Mod+S', save, testOptions)
expect(formatForDisplay('Mod+S', testOptions)).toBe('⌘ S')
```

If your app code chooses the platform, let it accept a `platform` argument so tests can pass `'mac'`.

## Dispatch keyboard events

Keep the following details in mind when creating synthetic `KeyboardEvent` instances:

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
- **Set `composed: true` inside a shadow root.** An event dispatched on an element inside a shadow root stops at the shadow boundary without `composed: true`, so a `document` hotkey never sees it.

## Test sequences and timeouts

Dispatch each step in order and use fake timers to test the sequence `timeout` (`1000` ms by default):

```ts
const goHome = vi.fn()
getHotkeyManager().register(['G', 'H'], goHome)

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

The store from [`getHotkeyHintStore()`](./hotkey-hints) waits 250 milliseconds before it shows a hint. Hold the modifier without pressing another key, then advance fake timers past the delay, or read the store from `getHotkeyHintStore(0)` to skip the delay.

A hint store follows the manager and tracker that existed when its first subscriber subscribed. Unsubscribe from every hint store before you reset the singletons, so the next subscriber starts it again on the new instances. The hint mode outlives `resetInstance()`, so if a test changes it, call `setHotkeyHintMode('matching')` afterwards.

## Test element targets and inputs

To test element-scoped hotkeys or `ignoreInputs` inside an `<input>` or `<textarea>`, add the element to the document, focus it, and dispatch the event directly on it with `bubbles: true`:

```ts
const shortcutCallback = vi.fn()
getHotkeyManager().register('K', shortcutCallback)

const input = document.createElement('input')
document.body.append(input)
input.focus()
input.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', bubbles: true }))
expect(shortcutCallback).not.toHaveBeenCalled()
```

## Test lock keys

Simulated DOMs such as `happy-dom` ignore `modifierCapsLock` in `KeyboardEvent` init options, and the key state tracker only reads trusted events. To test code that reads [lock key state](./key-lock-state), define `isTrusted` and `getModifierState` on the test event before dispatching. This test covers a function that shows a Caps Lock warning and returns its cleanup:

```ts
// caps-lock-warning.ts
import { getKeyStateTracker } from '@tanstack/hotkeys'

export function mountCapsLockWarning(warning: HTMLElement) {
  const subscription = getKeyStateTracker().store.subscribe((state) => {
    warning.textContent = state.locks.CapsLock ? 'Caps Lock is on' : ''
  })
  return () => subscription.unsubscribe()
}
```

```ts
import { afterEach, expect, it } from 'vitest'
import { KeyStateTracker } from '@tanstack/hotkeys'
import type { LockKey } from '@tanstack/hotkeys'
import { mountCapsLockWarning } from './caps-lock-warning'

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

it('warns when Caps Lock is on', () => {
  const warning = document.createElement('span')
  document.body.append(warning)
  const unmount = mountCapsLockWarning(warning)

  document.dispatchEvent(
    withLocks(
      new KeyboardEvent('keydown', { key: 'A', code: 'KeyA', bubbles: true }),
      { CapsLock: true },
    ),
  )

  expect(warning.textContent).toBe('Caps Lock is on')
  unmount()
})
```

Store subscribers run synchronously, so the warning text updates before `dispatchEvent` returns. This helper works in `happy-dom`. Real browsers and `jsdom` do not let scripts redefine `isTrusted`.
