---
title: Testing Hotkeys in Ember
id: testing
description: Write reliable rendering and unit tests for Ember hotkeys by resetting singleton managers, pinning the target platform, testing sequences and inputs, and testing lock keys.
---

Because TanStack Hotkeys uses page-level singletons for the [hotkey manager](./hotkey-manager) and held-key tracker, two habits keep rendering and unit tests deterministic across operating systems and test files: resetting those singletons after each test, and pinning `platform`.

## Reset singletons between tests

Removing a helper or modifier from a template cleans up its registrations, but imperative registrations (`manager.register`), manual scopes (`activateScope`), held-key state, and registrations left behind by failed tests remain in the singleton instances.

Clear the rendered template and reset `HotkeyManager` and `KeyStateTracker` in `afterEach`:

```gts
import { module, test } from 'qunit'
import { clearRender, render, settled } from '@ember/test-helpers'
import { setupRenderingTest } from 'ember-qunit'
import {
  HotkeyManager,
  KeyStateTracker,
  useHotkey,
} from '@tanstack/ember-hotkeys'

module('Integration | editor hotkeys', function (hooks) {
  setupRenderingTest(hooks)

  hooks.afterEach(async function () {
    await clearRender()
    HotkeyManager.resetInstance()
    KeyStateTracker.resetInstance()
  })

  test('saves with Mod+S', async function (assert) {
    let saves = 0
    const save = () => saves++

    await render(
      <template>{{useHotkey 'Mod+S' save platform='mac'}}</template>,
    )
    document.dispatchEvent(
      new KeyboardEvent('keydown', { key: 's', metaKey: true, bubbles: true }),
    )
    await settled()

    assert.strictEqual(saves, 1)
  })
})
```

`resetInstance()` tears down all listeners and clears registrations so the next test starts fresh.

## Pin the platform

Simulated DOM environments and CI runners do not always match your development OS, which changes what `Mod` resolves to. Pass `platform='mac'`, `'windows'`, or `'linux'` as a named argument on `useHotkey`/`onHotkey`, or set it once for a group of helpers, modifiers, recorders, and formatters with `createHotkeysScope`:

```gts
import Component from '@glimmer/component'
import { createHotkeysScope } from '@tanstack/ember-hotkeys'

class Editor extends Component {
  hotkeys = createHotkeysScope({ platform: 'mac' })
  save = () => saveDocument()

  <template>
    {{this.hotkeys.useHotkey 'Mod+S' this.save}}
  </template>
}
```

Pass the scope to `useFormatForDisplay(scope)` so labels in the same test use the same platform. A `platform` argument on a single helper wins over the scope's default.

## Dispatch keyboard events

Keep five details in mind when creating synthetic `KeyboardEvent` instances in Ember tests:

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
assert.true(event.defaultPrevented)
```

- **Dispatch `keydown` before `keyup`.** Hotkeys with `eventType='keyup'` only fire on the release of a matching press they observed.
- **Simulate key repeat.** Pass `repeat: true` to test `requireReset=true` chords (repeats never advance sequences). A non-repeat `keydown` counts as a fresh press even without an intervening `keyup`.
- **Await `settled()` after events that update tracked state.** Wait before dispatching the next event when options or arguments depend on tracked changes.

## Test sequences and timeouts

Dispatch each step in order. QUnit does not include built-in fake timers, so use a library such as `sinon` to test the sequence `timeout` (`1000` ms by default). Restore the fake clock before awaiting `settled()`:

```ts
import sinon from 'sinon'

const clock = sinon.useFakeTimers()
try {
  document.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'g', bubbles: true }),
  )
  clock.tick(500)
  document.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'h', bubbles: true }),
  )
} finally {
  clock.restore()
}

assert.strictEqual(goHomeCount, 1)
```

## Test hotkey hints

[`useHotkeyHint`](./hotkey-hints) waits 250 milliseconds before it shows a hint. Hold the modifier without pressing another key, then advance fake timers past the delay, or pass `delay: 0` to the hint. The hint mode outlives `resetInstance()`, so if a test changes it, call `setHotkeyHintMode('matching')` afterwards.

## Test element targets and inputs

For hotkeys registered with `onHotkey` or `onHotkeys`, or to test `ignoreInputs` inside an `<input>` or `<textarea>`, `await render(...)` first, focus the element, and dispatch the event directly on it with `bubbles: true`:

```ts
import { find, settled } from '@ember/test-helpers'

const input = find('input')!
input.focus()
input.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', bubbles: true }))
await settled()

assert.strictEqual(shortcutCount, 0)
```

## Test lock keys

Ember rendering tests run in a real browser where `event.isTrusted` is read-only. Because the key state tracker ignores untrusted synthetic events (which always report locks as off), a browser test cannot spoof `isTrusted` on a dispatched `KeyboardEvent`.

Verify the initial unknown (`null`) state in rendering tests, and reset `KeyStateTracker` after each test:

```gts
import { module, test } from 'qunit'
import { clearRender, find, render } from '@ember/test-helpers'
import { setupRenderingTest } from 'ember-qunit'
import { KeyStateTracker } from '@tanstack/ember-hotkeys'
import PasswordField from 'my-app/components/password-field'

module('Integration | password field', function (hooks) {
  setupRenderingTest(hooks)

  hooks.afterEach(async function () {
    await clearRender()
    KeyStateTracker.resetInstance()
  })

  test('hides the warning while Caps Lock is unknown', async function (assert) {
    await render(<template><PasswordField /></template>)

    assert.strictEqual(find('[role="status"]')?.textContent, '')
  })
})
```

To test the `true` and `false` branches of UI built on [`useKeyLockState`](./key-lock-state), extract the display mapping into a plain helper function and unit-test each value (`true`, `false`, `null`). If you run unit tests in a simulated DOM (such as Vitest with `happy-dom`), you can also redefine `isTrusted` and `getModifierState` on synthetic events via `Object.defineProperty` before dispatching them.
