---
title: Track Held Keys and Modifier State in Solid
id: held-key-state-helpers
description: Track which keys are currently held down in Solid, distinguish left and right modifiers, and read held key state inside event handlers without extra reactive tracking.
redirect_from:
  - framework/solid/guides/key-state-tracking
---

Held-key primitives let your UI react while the user holds keys down, such as swapping a button from "Move to trash" to "Delete permanently" while `Shift` is held, or rendering a live key display. To reveal shortcut badges while holding a modifier, see [Hotkey Hints](./hotkey-hints).

Each primitive returns a reactive accessor.

## Show all held keys

`createHeldKeys()` returns an accessor for every currently held key in press order (for example, `['Control', 'Shift', 'A']`):

```tsx
import { createHeldKeys } from '@tanstack/solid-hotkeys'

function KeyDisplay() {
  const heldKeys = createHeldKeys()

  return (
    <div>
      {heldKeys().length > 0 ? `Held: ${heldKeys().join(' + ')}` : 'No keys held'}
    </div>
  )
}
```

To format held keys with platform labels (`Shift` to `⇧` on macOS, `Escape` to `Esc`), wrap each raw key string as `{ key }` when passing it to `formatForDisplay`.

## React to a single key

When a component only cares about one key, call `createKeyHold(key)`. It returns a boolean accessor that updates only when that key's state changes, and accepts an accessor for a dynamic key:

```tsx
import { Show } from 'solid-js'
import { createKeyHold } from '@tanstack/solid-hotkeys'

function FileItem(props: { file: File }) {
  const isShiftHeld = createKeyHold('Shift')

  return (
    <div>
      <span>{props.file.name}</span>
      <Show
        when={isShiftHeld()}
        fallback={
          <button onClick={() => moveToTrash(props.file)}>Move to trash</button>
        }
      >
        <button onClick={() => permanentlyDelete(props.file)}>
          Delete permanently
        </button>
      </Show>
    </div>
  )
}
```

Letters match case-insensitively (`'a'` and `'A'` are identical), while named keys are case-sensitive (`'Shift'`, `'Escape'`).

## Distinguish left and right modifiers

`createHeldKeyCodes()` returns an accessor mapping each held key name to its physical `event.code`, letting you tell `ShiftLeft` apart from `ShiftRight`:

```tsx
import { Show } from 'solid-js'
import { createHeldKeyCodes } from '@tanstack/solid-hotkeys'

function ModifierSides() {
  const heldCodes = createHeldKeyCodes() // e.g. { Shift: 'ShiftLeft', Control: 'ControlRight' }

  return (
    <Show when={heldCodes().Shift === 'ShiftRight'}>
      <p>Right Shift is held</p>
    </Show>
  )
}
```

## Read held keys without subscribing to reactive updates

Inside click or canvas handlers where you only need to check key state at the moment of the event, read the shared tracker from `getKeyStateTracker()`:

```tsx
import { getKeyStateTracker } from '@tanstack/solid-hotkeys'

function Canvas() {
  const tracker = getKeyStateTracker()

  const onClick = () => {
    if (tracker.isKeyHeld('Space')) startPanning()
    else if (tracker.isAnyKeyHeld(['Shift', 'Control'])) addToSelection()
    else select()
  }

  return <canvas onClick={onClick} />
}
```

Call `getKeyStateTracker()` during component setup so it starts listening before the user holds a key. The tracker also provides `getHeldKeys()` and `areAllKeysHeld(keys)`. Never destroy the shared tracker on cleanup, because all held-key primitives share the same instance. For simple modifier checks in mouse or wheel events, the native event's `shiftKey`, `altKey`, `metaKey`, and `ctrlKey` properties are already available.

## Automatic stuck-key protection

Browsers frequently drop `keyup` events when focus leaves the page or when OS shortcuts run. TanStack Hotkeys guards against stuck held keys automatically:

- **Focus loss and context menus:** switching apps (`Command+Tab`) or hiding the tab clears held state. Opening a native context menu releases every held key except modifiers that are still down. Custom context menus that call `preventDefault()` on `contextmenu` keep held state intact.
- **macOS `Command` release:** releasing `Command` on macOS clears other held keys, because macOS swallows `keyup` events for keys released while `Command` is down.
- **Swallowed modifier keyups:** OS shortcuts that steal a `keyup` without blurring the window (such as macOS `Cmd+Shift+4` screenshots) resync on the next keyboard or mouse event.

## Need Caps Lock or Num Lock?

Lock keys toggle on and off rather than staying physically held, so `createKeyHold('CapsLock')()` is only `true` while the key is pressed down. To check whether Caps Lock, Num Lock, or Scroll Lock is active, see [Lock Keys](./key-lock-state).

See the [createHeldKeys example](../examples/createHeldKeys) and [createKeyHold example](../examples/createKeyHold).
