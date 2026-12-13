---
title: Testing Hotkeys in Vue
id: testing
description: Write reliable unit and component tests for Vue hotkeys by resetting singleton managers, pinning the target platform, testing sequences and inputs, and mocking lock keys.
---

Because TanStack Hotkeys uses page-level singletons for the [hotkey manager](./hotkey-manager) and held-key tracker, two habits keep component and composable tests deterministic across operating systems and test files: resetting those singletons after each test, and pinning `platform`.

## Reset singletons between tests

Unmounting a component cleans up its `useHotkey` registrations, but imperative registrations (`manager.register`), manual scopes (`activateScope`), held-key state, and registrations left behind by failed tests remain in the singleton instances.

Reset `HotkeyManager` and `KeyStateTracker` in `afterEach`:

```ts
import { afterEach, expect, it, vi } from 'vitest'
import { defineComponent } from 'vue'
import { mount } from '@vue/test-utils'
import {
  HotkeyManager,
  KeyStateTracker,
  useHotkey,
} from '@tanstack/vue-hotkeys'

afterEach(() => {
  HotkeyManager.resetInstance()
  KeyStateTracker.resetInstance()
})

it('saves with Mod+S', () => {
  const save = vi.fn()

  const Editor = defineComponent({
    setup() {
      useHotkey('Mod+S', save, { platform: 'mac' })
      return () => null
    },
  })

  const wrapper = mount(Editor)
  document.dispatchEvent(
    new KeyboardEvent('keydown', { key: 's', metaKey: true, bubbles: true }),
  )

  expect(save).toHaveBeenCalledOnce()
  wrapper.unmount()
})
```

`resetInstance()` tears down all listeners and clears registrations so the next test starts fresh.

## Pin the platform

Simulated DOM environments do not always match your dev machine or CI runner (for example, `happy-dom` on macOS detects `'windows'`), which changes what `Mod` resolves to. Pass `platform` on the composable or wrap your test tree in [`HotkeysProvider`](./hotkeys-provider-and-scopes):

```ts
import { h } from 'vue'
import { mount } from '@vue/test-utils'
import { HotkeysProvider } from '@tanstack/vue-hotkeys'

const wrapper = mount({
  render: () =>
    h(HotkeysProvider, { defaultOptions: { platform: 'mac' } }, () =>
      h(Editor),
    ),
})
```

## Dispatch keyboard events

Keep four details in mind when creating synthetic `KeyboardEvent` instances:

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

[`useHotkeyHint`](./hotkey-hints) waits 250 milliseconds before it shows a hint. Hold the modifier without pressing another key, then advance fake timers past the delay, or pass `delay: 0` to the hint. The hint mode outlives `resetInstance()`, so if a test changes it, call `setHotkeyHintMode('matching')` afterwards.

## Test element targets and inputs

To test element-scoped hotkeys or `ignoreInputs` inside an `<input>` or `<textarea>`, mount the component with `attachTo: document.body` so `focus()` works, focus the element, and dispatch the event directly on it with `bubbles: true`:

```ts
const wrapper = mount(SearchBox, { attachTo: document.body })

const input = wrapper.get('input').element
input.focus()
input.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', bubbles: true }))
expect(shortcutCallback).not.toHaveBeenCalled()

wrapper.unmount()
```

Reactive changes to options such as `enabled` apply after `await nextTick()`.

## Test lock keys

Simulated DOMs such as `happy-dom` ignore `modifierCapsLock` in `KeyboardEvent` init options, and the key state tracker only reads trusted events. To test components using [`useKeyLockState`](./key-lock-state), define `isTrusted` and `getModifierState` on the test event before dispatching:

```ts
import { afterEach, expect, it } from 'vitest'
import { nextTick } from 'vue'
import { mount } from '@vue/test-utils'
import { KeyStateTracker } from '@tanstack/vue-hotkeys'
import type { LockKey } from '@tanstack/vue-hotkeys'
import PasswordField from './PasswordField.vue'

afterEach(() => {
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
  const wrapper = mount(PasswordField)

  document.dispatchEvent(
    withLocks(
      new KeyboardEvent('keydown', { key: 'A', code: 'KeyA', bubbles: true }),
      { CapsLock: true },
    ),
  )
  await nextTick()

  expect(wrapper.get('[role="status"]').text()).toBe('Caps Lock is on')
  wrapper.unmount()
})
```

This helper works in `happy-dom`. Real browsers and `jsdom` do not let scripts redefine `isTrusted`.
