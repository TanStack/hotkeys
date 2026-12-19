---
title: Track Held Keys and Modifier State
id: held-key-state-helpers
description: Track which keys are currently held down with plain JavaScript, distinguish left and right modifiers, and read held key state inside event handlers without subscribing.
---

Held-key state lets your UI react while the user holds keys down, such as swapping a button from "Move to trash" to "Delete permanently" while `Shift` is held, or rendering a live key display. To reveal shortcut badges while holding a modifier, see [Hotkey Hints](./hotkey-hints).

One shared `KeyStateTracker` follows every key press on the page. Get it with `getKeyStateTracker()`. Its `store` holds the following state:

- `heldKeys`: every held key name in press order, such as `['Control', 'Shift', 'A']`
- `heldCodes`: each held key name mapped to its physical `event.code`
- `locks`: the state of Caps Lock, Num Lock, and Scroll Lock (see [Lock Keys](./key-lock-state))

Read the current state from `store.state`, and call `store.subscribe` to run code when it changes. `subscribe` returns an object with an `unsubscribe` method. Call it when the UI that reads the state goes away.

## Show all held keys

Render `heldKeys` once, then again each time the store changes:

```html
<div id="held-keys"></div>
```

```ts
import { getKeyStateTracker } from '@tanstack/hotkeys'

const tracker = getKeyStateTracker()
const output = document.querySelector<HTMLElement>('#held-keys')!

let heldKeys = tracker.store.state.heldKeys

function render() {
  output.textContent =
    heldKeys.length > 0 ? `Held: ${heldKeys.join(' + ')}` : 'No keys held'
}

render()
const subscription = tracker.store.subscribe((state) => {
  // A lock key change notifies too, but keeps the same heldKeys array
  if (state.heldKeys === heldKeys) return
  heldKeys = state.heldKeys
  render()
})

// Later, when the key display goes away
subscription.unsubscribe()
```

The store notifies subscribers on every change, including lock key changes. A change that only affects lock keys keeps the same `heldKeys` and `heldCodes` objects, so compare them by reference to skip work that does not need to run.

To format held keys with platform labels (`Shift` to `⇧` on macOS, `Escape` to `Esc`), wrap each raw key string as `{ key }` when you pass it to `formatForDisplay`:

```ts
import { formatForDisplay } from '@tanstack/hotkeys'

output.textContent = heldKeys.map((key) => formatForDisplay({ key })).join(' ')
```

## React to a single key

When your code only cares about one key, call `tracker.isKeyHeld(key)` in the subscriber and update the page only when the result changes:

```ts
import { getKeyStateTracker } from '@tanstack/hotkeys'

const tracker = getKeyStateTracker()
const deleteButton = document.querySelector<HTMLButtonElement>('#delete')!

let isShiftHeld = tracker.isKeyHeld('Shift')

function render() {
  deleteButton.textContent = isShiftHeld ? 'Delete permanently' : 'Move to trash'
}

render()
deleteButton.addEventListener('click', () => {
  if (tracker.isKeyHeld('Shift')) permanentlyDelete(file)
  else moveToTrash(file)
})

const subscription = tracker.store.subscribe(() => {
  const next = tracker.isKeyHeld('Shift')
  if (next === isShiftHeld) return
  isShiftHeld = next
  render()
})

// Later, when the file row goes away
subscription.unsubscribe()
```

Letters match case-insensitively (`'a'` and `'A'` are identical), while named keys are case-sensitive (`'Shift'`, `'Escape'`).

## Distinguish left and right modifiers

`heldCodes` maps each held key name to its physical `event.code`, so you can tell `ShiftLeft` apart from `ShiftRight`:

```ts
import { getKeyStateTracker } from '@tanstack/hotkeys'

const tracker = getKeyStateTracker()
const notice = document.querySelector<HTMLElement>('#right-shift')!

function render() {
  // e.g. { Shift: 'ShiftLeft', Control: 'ControlRight' }
  notice.hidden = tracker.store.state.heldCodes.Shift !== 'ShiftRight'
}

render()
const subscription = tracker.store.subscribe(render)

// Later, when the notice goes away
subscription.unsubscribe()
```

While both `Shift` keys are held, `heldCodes.Shift` holds only the one pressed last.

## Read held keys without subscribing to updates

Inside click or canvas handlers where you only need to check key state at the moment of the event, call the tracker's methods directly:

```ts
import { getKeyStateTracker } from '@tanstack/hotkeys'

const tracker = getKeyStateTracker()
const canvas = document.querySelector<HTMLCanvasElement>('#canvas')!

canvas.addEventListener('click', () => {
  if (tracker.isKeyHeld('Space')) startPanning()
  else if (tracker.isAnyKeyHeld(['Shift', 'Control'])) addToSelection()
  else select()
})
```

The tracker also provides `getHeldKeys()` and `areAllKeysHeld(keys)`. For simple modifier checks in mouse or wheel events, the native event's `shiftKey`, `altKey`, `metaKey`, and `ctrlKey` properties are already available. Browsers also set `ctrlKey` during trackpad pinch gestures.

## Keep the tracker running

The first call to `getKeyStateTracker()` creates the tracker, and it starts listening on `window` right away. It only knows about keys pressed after that call, so call it when your page starts, not inside the handler that first reads it.

The tracker has no start or stop methods. Unsubscribing does not stop it, and it keeps listening for the life of the page. Never call `tracker.destroy()` or `KeyStateTracker.resetInstance()` in app code, because [hotkey hints](./hotkey-hints) and every other subscriber share the same instance. Reset it only between tests. See [Reset singletons between tests](./testing#reset-singletons-between-tests).

## Automatic stuck-key protection

Browsers frequently drop `keyup` events when focus leaves the page or when OS shortcuts run. TanStack Hotkeys guards against stuck held keys automatically:

- **Focus loss and context menus:** switching apps (`Command+Tab`) or hiding the tab clears held state. Opening a native context menu releases every held key except modifiers that are still down. Custom context menus that call `preventDefault()` on `contextmenu` keep held state intact.
- **macOS `Command` release:** releasing `Command` on macOS clears other held keys, because macOS swallows `keyup` events for keys released while `Command` is down.
- **Swallowed modifier keyups:** OS shortcuts that steal a `keyup` without blurring the window (such as macOS `Cmd+Shift+4` screenshots) resync on the next keyboard or mouse event.

## Need Caps Lock or Num Lock?

Lock keys toggle on and off rather than staying physically held, so `tracker.isKeyHeld('CapsLock')` is only `true` while the key is pressed down. To check whether Caps Lock, Num Lock, or Scroll Lock is active, see [Lock Keys](./key-lock-state).
