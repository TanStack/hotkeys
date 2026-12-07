---
title: Read Lock Key State in Lit
id: key-lock-state
description: Detect whether Caps Lock, Num Lock, or Scroll Lock is on in Lit with KeyLockStateController, handle the unknown initial state, and read lock state in event handlers.
---

`KeyLockStateController` reports whether a lock key is turned on. Use it for a Caps Lock warning on a password field, or a Num Lock reminder on a numeric entry form.

## Read a lock's state

`new KeyLockStateController(this, key)` accepts `'CapsLock'`, `'NumLock'`, or `'ScrollLock'` (or a getter returning one) and exposes `value`:

- `true` when the lock is on
- `false` when the lock is off
- `null` when the browser has not reported the lock yet

```ts
import { LitElement, html, nothing } from 'lit'
import { customElement } from 'lit/decorators.js'
import { KeyLockStateController } from '@tanstack/lit-hotkeys'

@customElement('caps-lock-badge')
class CapsLockBadge extends LitElement {
  private capsLock = new KeyLockStateController(this, 'CapsLock')

  render() {
    const on = this.capsLock.value
    if (on === null) return nothing
    return html`<span>Caps Lock ${on ? 'on' : 'off'}</span>`
  }
}
```

The controller requests a host update only when `value` changes.

Lock keys toggle rather than stay held down, so `new KeyHoldController(this, 'CapsLock')` answers a different question: it tracks whether the key is physically pressed, not whether Caps Lock is active. (On macOS, Chrome and Safari emit `keydown` when Caps Lock turns on and `keyup` when it turns off, which can make `KeyHoldController` look like lock state there, but it does not work reliably across platforms.) Always use `KeyLockStateController` to read lock state, and see [Held Keys](./held-key-state-helpers) for physically held keys.

## Why the value starts as `null` and resets on blur

Browsers provide no API to query lock state on page load. Lock state only arrives on real user input events (`keydown`, `keyup`, `mousedown`, and `mousemove`) via `event.getModifierState()`. Until the user presses a key, clicks, or moves the mouse over the focused page, every lock reports `null`. Synthetic events dispatched by page code are ignored because they always report locks as off.

Treat `null` as **unknown**, not as **off**:

- For a Caps Lock warning, show nothing until `this.capsLock.value === true`. The very first keystroke in the password field updates the value immediately.
- For a Num Lock reminder, check `this.numLock.value === false` explicitly rather than `!this.numLock.value` so macOS users (where `NumLock` is always `null`) never see a false warning.

Every lock also resets back to `null` when the window loses focus or the tab is hidden, because the user could toggle a lock in another app. Once the window regains focus, the next input event updates the value again. Held keys reset at the same moments (see [Automatic stuck-key protection](./held-key-state-helpers#automatic-stuck-key-protection)).

## Browser and platform support

| Lock | Chromium (Chrome, Edge, Electron) | Firefox | Safari |
| --- | --- | --- | --- |
| Caps Lock | Yes | Yes | Yes |
| Num Lock | Yes | Yes, except macOS | No |
| Scroll Lock | Yes | Yes | No |

Because Mac keyboards have no Num Lock or Scroll Lock keys (and Firefox on macOS repurposes the Num Lock flag for numpad keys), `NumLock` and `ScrollLock` always return `null` on macOS and iOS. Caps Lock works across every desktop browser and OS. Other spec keys such as `FnLock` and `SymbolLock` are not exposed by browsers.

## Examples

### Warn about Caps Lock on a password field

```ts
import { LitElement, html } from 'lit'
import { customElement } from 'lit/decorators.js'
import { KeyLockStateController } from '@tanstack/lit-hotkeys'

@customElement('password-field')
export class PasswordField extends LitElement {
  private capsLock = new KeyLockStateController(this, 'CapsLock')

  render() {
    return html`
      <label>
        Password
        <input type="password" autocomplete="current-password" />
        <span role="status">
          ${this.capsLock.value ? 'Caps Lock is on' : ''}
        </span>
      </label>
    `
  }
}
```

Keeping the `role="status"` element rendered and updating only its text ensures screen readers announce the warning when Caps Lock turns on.

### Show Num Lock state on a numeric form

```ts
import { LitElement, html, nothing } from 'lit'
import { customElement } from 'lit/decorators.js'
import { KeyLockStateController } from '@tanstack/lit-hotkeys'

@customElement('quantity-form')
class QuantityForm extends LitElement {
  private numLock = new KeyLockStateController(this, 'NumLock')

  render() {
    const on = this.numLock.value
    return html`
      <form>
        <label>
          Quantity
          <input inputmode="numeric" />
        </label>
        ${on === false
          ? html`<p>
              Num Lock is off. Turn it on to type numbers on the numpad.
            </p>`
          : on === true
            ? html`<p>Num Lock is on</p>`
            : nothing}
      </form>
    `
  }
}
```

## Read lock state in an event handler

To inspect a lock once inside a key or mouse handler without subscribing your element to updates, call `event.getModifierState()` directly:

```ts
import { LitElement, html } from 'lit'
import { customElement } from 'lit/decorators.js'

@customElement('password-input')
class PasswordInput extends LitElement {
  private onKeydown(event: KeyboardEvent) {
    if (event.key === 'Enter') {
      logSignInAttempt({ capsLock: event.getModifierState('CapsLock') })
    }
  }

  render() {
    return html`<input type="password" @keydown=${this.onKeydown} />`
  }
}
```

Keep in mind that `event.getModifierState()` returns raw browser values without the tracker's macOS or synthetic-event guards. When you need the tracked value outside a key or mouse event (such as in a submit handler or timer), call `getKeyStateTracker().getKeyLockState('CapsLock')`.

To mock lock keys in unit tests (such as with Vitest and `happy-dom`), see [Test lock keys](./testing#test-lock-keys). Try lock indicators live in the [Key Lock State example](../examples/key-lock-state).
