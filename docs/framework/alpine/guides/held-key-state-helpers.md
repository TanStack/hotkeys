---
title: Track Held Keys and Modifier State in Alpine
id: held-key-state-helpers
description: Track which keys are currently held down in Alpine, distinguish left and right modifiers, and read held key state inside event handlers without extra subscriptions.
redirect_from:
  - framework/alpine/guides/key-state-tracking
---

Held-key helpers let your UI react while the user holds keys down, such as swapping a button from "Move to trash" to "Delete permanently" while `Shift` is held, or rendering a live key display. To reveal shortcut badges while holding a modifier, see [Hotkey Hints](./hotkey-hints).

Create these helpers once on an owner from `createHotkeysScope` (inside `Alpine.data`, `x-init`, or `init()`, never inside a reactive expression like `x-text`) and read their reactive `.value` anywhere.

## Show all held keys

`createHeldKeys()` exposes every currently held key in press order through `.value` (for example, `['Control', 'Shift', 'A']`):

```ts
import Alpine from 'alpinejs'
import { createHotkeysScope } from '@tanstack/alpine-hotkeys'

Alpine.data('keyDisplay', () => {
  const hotkeys = createHotkeysScope()
  const heldKeys = hotkeys.createHeldKeys()

  return {
    get label() {
      return heldKeys.value.length > 0
        ? `Held: ${heldKeys.value.join(' + ')}`
        : 'No keys held'
    },
    destroy() {
      hotkeys.destroy()
    },
  }
})
```

```html
<div x-data="keyDisplay" x-text="label"></div>
```

To format held keys with platform labels (`Shift` to `⇧` on macOS, `Escape` to `Esc`), wrap each raw key string as `{ key }` when passing it to `formatForDisplay`.

## React to a single key

When a component only cares about one key, call `createKeyHold(key)` (or pass a getter if the key can change) and read its boolean `.value`:

```ts
Alpine.data('fileItem', (file: File) => {
  const hotkeys = createHotkeysScope()
  const shift = hotkeys.createKeyHold('Shift')

  return {
    file,
    get isShiftHeld() {
      return shift.value
    },
    destroy() {
      hotkeys.destroy()
    },
  }
})
```

```html
<div x-data="fileItem(file)">
  <span x-text="file.name"></span>
  <button type="button" x-show="isShiftHeld" @click="permanentlyDelete(file)">
    Delete permanently
  </button>
  <button type="button" x-show="!isShiftHeld" @click="moveToTrash(file)">
    Move to trash
  </button>
</div>
```

Letters match case-insensitively (`'a'` and `'A'` are identical), while named keys are case-sensitive (`'Shift'`, `'Escape'`). Because HTML expressions are not type-checked by TypeScript, double-check key casing when calling `$hotkeys.createKeyHold()` in markup.

## Distinguish left and right modifiers

`createHeldKeyCodes()` maps each held key name to its physical `event.code`, letting you tell `ShiftLeft` apart from `ShiftRight`:

```ts
Alpine.data('modifierSides', () => {
  const hotkeys = createHotkeysScope()
  const heldCodes = hotkeys.createHeldKeyCodes() // e.g. value: { Shift: 'ShiftLeft', Control: 'ControlRight' }

  return {
    get rightShift() {
      return heldCodes.value.Shift === 'ShiftRight'
    },
    destroy() {
      hotkeys.destroy()
    },
  }
})
```

```html
<p x-data="modifierSides" x-show="rightShift">Right Shift is held</p>
```

## Read held keys without reactive subscriptions

Inside click or canvas handlers where you only need to check key state at the moment of the event, read the shared tracker from `getKeyStateTracker()`:

```ts
import Alpine from 'alpinejs'
import { getKeyStateTracker } from '@tanstack/alpine-hotkeys'

Alpine.data('canvas', () => {
  const tracker = getKeyStateTracker()

  return {
    onClick() {
      if (tracker.isKeyHeld('Space')) startPanning()
      else if (tracker.isAnyKeyHeld(['Shift', 'Control'])) addToSelection()
      else select()
    },
  }
})
```

```html
<canvas x-data="canvas" @click="onClick()"></canvas>
```

Call `getKeyStateTracker()` during component setup so it starts listening before the user holds a key. The tracker also provides `getHeldKeys()` and `areAllKeysHeld(keys)`. Never destroy the shared tracker on component `destroy()`, because all held-key helpers share the same instance. For simple modifier checks in mouse or wheel events, the native event's `shiftKey`, `altKey`, `metaKey`, and `ctrlKey` properties are already available.

## Automatic stuck-key protection

Browsers frequently drop `keyup` events when focus leaves the page or when OS shortcuts run. TanStack Hotkeys guards against stuck held keys automatically:

- **Focus loss and context menus:** switching apps (`Command+Tab`) or hiding the tab clears held state. Opening a native context menu releases every held key except modifiers that are still down. Custom context menus that call `preventDefault()` on `contextmenu` keep held state intact.
- **macOS `Command` release:** releasing `Command` on macOS clears other held keys, because macOS swallows `keyup` events for keys released while `Command` is down.
- **Swallowed modifier keyups:** OS shortcuts that steal a `keyup` without blurring the window (such as macOS `Cmd+Shift+4` screenshots) resync on the next keyboard or mouse event.

## Need Caps Lock or Num Lock?

Lock keys toggle on and off rather than staying physically held, so `createKeyHold('CapsLock').value` is only `true` while the key is pressed down. To check whether Caps Lock, Num Lock, or Scroll Lock is active, see [Lock Keys](./key-lock-state).

See the [createHeldKeys example](../examples/createHeldKeys) and [createKeyHold example](../examples/createKeyHold).
