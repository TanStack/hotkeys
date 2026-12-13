---
title: Testing Hotkeys in Angular
id: testing
description: Write reliable unit and component tests for Angular hotkeys by resetting singleton managers, pinning the target platform, testing sequences and inputs, and mocking lock keys.
---

Because TanStack Hotkeys uses page-level singletons for the [hotkey manager](./hotkey-manager) and held-key tracker, two habits keep Angular unit and component tests deterministic across operating systems and test files: resetting those singletons after each test, and pinning `platform`.

## Reset singletons between tests

Destroying a component cleans up its `injectHotkey` registrations, but imperative registrations (`manager.register`), manual scopes (`activateScope`), held-key state, and registrations left behind by failed tests remain in the singleton instances.

Reset `HotkeyManager` and `KeyStateTracker` in `afterEach`:

```ts
import { provideZonelessChangeDetection } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import {
  HotkeyManager,
  KeyStateTracker,
  injectHotkey,
} from '@tanstack/angular-hotkeys'

beforeEach(() => {
  TestBed.configureTestingModule({
    providers: [provideZonelessChangeDetection()],
  })
})

afterEach(() => {
  TestBed.resetTestingModule()
  HotkeyManager.resetInstance()
  KeyStateTracker.resetInstance()
})

it('saves with Mod+S', () => {
  const save = vi.fn()

  TestBed.runInInjectionContext(() => {
    injectHotkey('Mod+S', save, { platform: 'mac' })
  })
  TestBed.flushEffects()

  document.dispatchEvent(
    new KeyboardEvent('keydown', { key: 's', metaKey: true, bubbles: true }),
  )

  expect(save).toHaveBeenCalledOnce()
})
```

Because `injectHotkey` registers inside an effect, call `TestBed.flushEffects()` before dispatching events. `resetInstance()` tears down all listeners and clears registrations so the next test starts fresh.

## Pin the platform

Simulated DOM environments do not always match your dev machine or CI runner (for example, `happy-dom` on macOS detects `'windows'`), which changes what `Mod` resolves to. Pass `platform` on the hotkey or provide it once for the whole test with [`provideHotkeys`](./provide-hotkeys-and-scopes):

```ts
TestBed.configureTestingModule({
  providers: [
    provideZonelessChangeDetection(),
    provideHotkeys({ defaultOptions: { platform: 'mac' } }),
  ],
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

[`injectHotkeyHint`](./hotkey-hints) waits 250 milliseconds before it shows a hint. Hold the modifier without pressing another key, then advance fake timers past the delay, or pass `delay: 0` to the hint. The hint mode outlives `resetInstance()`, so if a test changes it, call `setHotkeyHintMode('matching')` afterwards.

## Test element targets and inputs

To test element-scoped hotkeys or `ignoreInputs` inside an `<input>` or `<textarea>`, create the component with `TestBed.createComponent`, focus the element, and dispatch the event directly on it with `bubbles: true`:

```ts
const fixture = TestBed.createComponent(SearchComponent)
fixture.detectChanges()
TestBed.flushEffects()

const input: HTMLInputElement = fixture.nativeElement.querySelector('input')
input.focus()
input.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', bubbles: true }))
expect(shortcutCallback).not.toHaveBeenCalled()
```

A `target` from `viewChild` resolves after the first change detection, so call `fixture.detectChanges()` and `TestBed.flushEffects()` before dispatching.

## Test lock keys

Simulated DOMs such as `happy-dom` ignore `modifierCapsLock` in `KeyboardEvent` init options, and the key state tracker only reads trusted events. To test components using [`injectKeyLockState`](./key-lock-state), define `isTrusted` and `getModifierState` on the test event before dispatching:

```ts
import { provideZonelessChangeDetection } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { KeyStateTracker } from '@tanstack/angular-hotkeys'
import type { LockKey } from '@tanstack/angular-hotkeys'
import { PasswordFieldComponent } from './password-field.component'

beforeEach(() => {
  TestBed.configureTestingModule({
    providers: [provideZonelessChangeDetection()],
  })
})

afterEach(() => {
  TestBed.resetTestingModule()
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
  const fixture = TestBed.createComponent(PasswordFieldComponent)
  fixture.detectChanges()

  document.dispatchEvent(
    withLocks(
      new KeyboardEvent('keydown', { key: 'A', code: 'KeyA', bubbles: true }),
      { CapsLock: true },
    ),
  )
  fixture.detectChanges()

  const element = fixture.nativeElement as HTMLElement
  expect(element.querySelector('[role="status"]')?.textContent).toBe(
    'Caps Lock is on',
  )
})
```

This helper works in `happy-dom`. Real browsers and `jsdom` do not let scripts redefine `isTrusted`.
