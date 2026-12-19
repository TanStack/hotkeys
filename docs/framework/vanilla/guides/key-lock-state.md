---
title: Read Lock Key State
id: key-lock-state
description: Detect whether Caps Lock, Num Lock, or Scroll Lock is on with plain JavaScript, handle the unknown initial state, and read lock state in event handlers.
---

The shared key state tracker reports whether a lock key is turned on. Use it for a Caps Lock warning on a password field, or a Num Lock reminder on a numeric entry form.

## Read a lock's state

`getKeyStateTracker().store.state.locks` holds one entry each for `'CapsLock'`, `'NumLock'`, and `'ScrollLock'`. Each entry is one of the following values:

- `true` when the lock is on
- `false` when the lock is off
- `null` when the browser has not reported the lock yet

Read the current value, then subscribe to the store to update the page when it changes:

```ts
import { getKeyStateTracker } from '@tanstack/hotkeys'

const tracker = getKeyStateTracker()
const badge = document.querySelector<HTMLElement>('#caps-lock-badge')!

let capsLock = tracker.store.state.locks.CapsLock

function render() {
  badge.hidden = capsLock === null
  badge.textContent = `Caps Lock ${capsLock ? 'on' : 'off'}`
}

render()
const subscription = tracker.store.subscribe((state) => {
  if (state.locks.CapsLock === capsLock) return
  capsLock = state.locks.CapsLock
  render()
})

// Later, when the badge goes away
subscription.unsubscribe()
```

The store also notifies subscribers when held keys change, so compare the new value with the last one before you update the page. `tracker.getKeyLockState('CapsLock')` returns the same value as `tracker.store.state.locks.CapsLock`.

Lock keys toggle rather than stay held down, so `tracker.isKeyHeld('CapsLock')` answers a different question: it tracks whether the key is physically pressed, not whether Caps Lock is active. (On macOS, Chrome and Safari emit `keydown` when Caps Lock turns on and `keyup` when it turns off, which can make `isKeyHeld` look like lock state there, but it does not work reliably across platforms.) Always read `locks` to get lock state, and see [Held Keys](./held-key-state-helpers) for physically held keys.

## Why the value starts as `null` and resets on blur

Browsers provide no API to query lock state on page load. Lock state only arrives on real user input events (`keydown`, `keyup`, `mousedown`, and `mousemove`) via `event.getModifierState()`. Until the user presses a key, clicks, or moves the mouse over the focused page, every lock reports `null`. Synthetic events dispatched by page code are ignored because they always report locks as off.

The tracker starts listening on the first call to `getKeyStateTracker()`, so call it when your page starts. Input events from before that call are lost.

Treat `null` as **unknown**, not as **off**:

- For a Caps Lock warning, show nothing until `locks.CapsLock === true`. The very first keystroke in the password field updates the value immediately.
- For a Num Lock reminder, check `locks.NumLock === false` explicitly rather than `!locks.NumLock` so macOS users (where `NumLock` is always `null`) never see a false warning.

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

```html
<label>
  Password
  <input type="password" autocomplete="current-password" />
  <span id="caps-lock-warning" role="status"></span>
</label>
```

```ts
import { getKeyStateTracker } from '@tanstack/hotkeys'

const tracker = getKeyStateTracker()
const warning = document.querySelector<HTMLElement>('#caps-lock-warning')!

function render() {
  const { CapsLock } = tracker.store.state.locks
  const text = CapsLock ? 'Caps Lock is on' : ''
  if (warning.textContent !== text) warning.textContent = text
}

render()
const subscription = tracker.store.subscribe(render)

// Later, when the form goes away
subscription.unsubscribe()
```

Keeping the `role="status"` element in the page and updating only its text ensures screen readers announce the warning when Caps Lock turns on. The store also notifies subscribers when held keys change, so the comparison keeps screen readers from repeating the warning.

### Show Num Lock state on a numeric form

```html
<form>
  <label>
    Quantity
    <input inputmode="numeric" />
  </label>
  <p id="num-lock-status" hidden></p>
</form>
```

```ts
import { getKeyStateTracker } from '@tanstack/hotkeys'

const tracker = getKeyStateTracker()
const status = document.querySelector<HTMLElement>('#num-lock-status')!

function render(numLock: boolean | null) {
  status.hidden = numLock === null
  status.textContent =
    numLock === false
      ? 'Num Lock is off. Turn it on to type numbers on the numpad.'
      : 'Num Lock is on'
}

render(tracker.store.state.locks.NumLock)
const subscription = tracker.store.subscribe((state) => {
  render(state.locks.NumLock)
})

// Later, when the form goes away
subscription.unsubscribe()
```

## Read lock state in an event handler

To inspect a lock once inside a key or mouse handler without subscribing to the store, call `event.getModifierState()` directly:

```ts
const password = document.querySelector<HTMLInputElement>('#password')!

password.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    logSignInAttempt({ capsLock: event.getModifierState('CapsLock') })
  }
})
```

Keep in mind that `event.getModifierState()` returns raw browser values without the tracker's macOS or synthetic-event guards. When you need the tracked value outside a key or mouse event (such as in a submit handler or timer), call `getKeyStateTracker().getKeyLockState('CapsLock')`.

To mock lock keys in unit tests (such as with Vitest and `happy-dom`), see [Test lock keys](./testing#test-lock-keys).
