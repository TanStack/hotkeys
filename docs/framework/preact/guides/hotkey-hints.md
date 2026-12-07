---
title: Show Keyboard Shortcut Hints While a Modifier Is Held in Preact
id: hotkey-hints
description: Reveal keyboard shortcut hints next to buttons in Preact while the user holds a modifier key, using useHotkeyHint.
---

Showing `<kbd>` badges on every button can clutter a toolbar. `useHotkeyHint` lets you keep buttons clean by default and reveal each shortcut badge only while the user holds one of its modifier keys.

`useHotkeyHint` is a display helper only; it does not register a shortcut on its own, so pair it with `useHotkey` or `useHotkeys`.

## Show a hint next to a button

```tsx
import {
  useFormatForDisplay,
  useHotkey,
  useHotkeyHint,
} from '@tanstack/preact-hotkeys'

const saveHotkey = 'Mod+S'

function SaveButton() {
  const formatForDisplay = useFormatForDisplay()
  useHotkey(saveHotkey, save)
  const showHint = useHotkeyHint(saveHotkey)

  return (
    <button onClick={save}>
      Save {showHint && <kbd>{formatForDisplay(saveHotkey)}</kbd>}
    </button>
  )
}
```

Holding `Command` on macOS or `Control` on Windows and Linux reveals `Save ⌘ S` or `Save Ctrl+S`, and releasing the modifier (or leaving the window) hides it again. On right-to-left pages, add `dir="ltr"` to the `<kbd>` element so symbols stay in order (see [Formatting & Display](./formatting-display#keep-labels-in-order-on-right-to-left-pages)).

## How hints decide when to appear

By default, holding **any** modifier belonging to a shortcut shows its hint. For `'Alt+Shift+[KeyK]'`, holding `Alt`, `Shift`, or both shows the hint, while holding an extra modifier (such as `Control+Alt`) hides it so only matching combinations stay visible.

Pass `{ exact: true }` when you want the hint to appear only when *every* required modifier is held at once:

```tsx
const showHint = useHotkeyHint('Alt+Shift+[KeyK]', { exact: true }) // Requires Alt AND Shift
```

A few built-in rules keep hints accurate to what can actually fire:

- **Modifier shortcuts only:** unmodified hotkeys like `Escape` or `G` never show hints, and `AltGr` never triggers hints since it types characters.
- **Sequences check the first step:** `useHotkeyHint(['Mod+K', 'Mod+C'])` returns `true` while `Mod` is held.
- **Active registrations only:** the hotkey must have at least one enabled registration in an active [scope](./hotkeys-provider-and-scopes) (and, for element-targeted hotkeys, focus must be inside that element). If a hotkey overrides `platform`, pass the same `platform` to `useHotkeyHint`.

## Hints for App (Global) Hotkeys

Pass an [App (Global) Hotkey](./app-hotkeys) directly so hints stay in sync whenever users rebind or unbind shortcuts. A small shared `<Hint>` component keeps toolbars tidy:

```tsx
import {
  useAppHotkeys,
  useFormatForDisplay,
  useHotkey,
  useHotkeyHint,
} from '@tanstack/preact-hotkeys'
import type { AppHotkeyId } from '@tanstack/preact-hotkeys'

function Hint({ id }: { id: AppHotkeyId }) {
  const formatForDisplay = useFormatForDisplay()
  const appHotkey = useAppHotkeys()[id]
  const showHint = useHotkeyHint(appHotkey)

  return showHint && appHotkey.hotkey ? (
    <kbd>{formatForDisplay(appHotkey.hotkey)}</kbd>
  ) : null
}

function Toolbar() {
  useHotkey(useAppHotkeys()['doc.save'], save)

  return (
    <button onClick={save}>
      Save <Hint id="doc.save" />
    </button>
  )
}
```

## Check held modifiers outside Preact

Outside Preact components (such as canvas draw loops), combine `matchesHeldModifiers` with `getKeyStateTracker()` and `getHotkeyManager().hasActiveRegistration()`:

```ts
import {
  getHotkeyManager,
  getKeyStateTracker,
  matchesHeldModifiers,
} from '@tanstack/preact-hotkeys'

const tracker = getKeyStateTracker()

const showHint =
  matchesHeldModifiers('Mod+S', tracker.getHeldKeys()) &&
  getHotkeyManager().hasActiveRegistration('Mod+S')
```

See [Held Keys](./held-key-state-helpers) for more on `getKeyStateTracker`, and explore live hints in the [Kitchen Sink example](../examples/kitchen-sink) and [useHeldKeys example](../examples/useHeldKeys).
