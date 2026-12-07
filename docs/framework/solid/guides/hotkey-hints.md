---
title: Show Keyboard Shortcut Hints While a Modifier Is Held in Solid
id: hotkey-hints
description: Reveal keyboard shortcut hints next to buttons in Solid while the user holds a modifier key, using createHotkeyHint.
---

Showing `<kbd>` badges on every button can clutter a toolbar. `createHotkeyHint` lets you keep buttons clean by default and reveal each shortcut badge only while the user holds one of its modifier keys.

`createHotkeyHint` is a display helper only; it does not register a shortcut on its own, so pair it with `createHotkey` or `createHotkeys`. It returns a reactive accessor.

## Show a hint next to a button

```tsx
import { Show } from 'solid-js'
import {
  createFormatForDisplay,
  createHotkey,
  createHotkeyHint,
} from '@tanstack/solid-hotkeys'

const saveHotkey = 'Mod+S'

function SaveButton() {
  const formatForDisplay = createFormatForDisplay()
  createHotkey(saveHotkey, save)
  const showHint = createHotkeyHint(saveHotkey)

  return (
    <button onClick={save}>
      Save{' '}
      <Show when={showHint()}>
        <kbd>{formatForDisplay(saveHotkey)}</kbd>
      </Show>
    </button>
  )
}
```

Holding `Command` on macOS or `Control` on Windows and Linux reveals `Save ⌘ S` or `Save Ctrl+S`, and releasing the modifier (or leaving the window) hides it again. On right-to-left pages, add `dir="ltr"` to the `<kbd>` element so symbols stay in order (see [Formatting & Display](./formatting-display#keep-labels-in-order-on-right-to-left-pages)).

## How hints decide when to appear

By default, holding **any** modifier belonging to a shortcut shows its hint. For `'Alt+Shift+[KeyK]'`, holding `Alt`, `Shift`, or both shows the hint, while holding an extra modifier (such as `Control+Alt`) hides it so only matching combinations stay visible.

Pass `{ exact: true }` when you want the hint to appear only when *every* required modifier is held at once:

```tsx
const showHint = createHotkeyHint('Alt+Shift+[KeyK]', { exact: true }) // Requires Alt AND Shift
```

A few built-in rules keep hints accurate to what can actually fire:

- **Modifier shortcuts only:** unmodified hotkeys like `Escape` or `G` never show hints, and `AltGr` never triggers hints since it types characters.
- **Sequences check the first step:** `createHotkeyHint(['Mod+K', 'Mod+C'])()` returns `true` while `Mod` is held.
- **Active registrations only:** the hotkey must have at least one enabled registration in an active [scope](./hotkeys-provider-and-scopes) (and, for element-targeted hotkeys, focus must be inside that element). If a hotkey overrides `platform`, pass the same `platform` to `createHotkeyHint`. Both the hotkey and options may be accessors.

## Hints for App (Global) Hotkeys

Pass an [App (Global) Hotkey](./app-hotkeys) accessor directly so hints stay in sync whenever users rebind or unbind shortcuts. A small shared `<Hint>` component keeps toolbars tidy:

```tsx
import { Show } from 'solid-js'
import {
  createFormatForDisplay,
  createHotkey,
  createHotkeyHint,
  useAppHotkeys,
} from '@tanstack/solid-hotkeys'
import type { AppHotkeyId } from '@tanstack/solid-hotkeys'

function Hint(props: { id: AppHotkeyId }) {
  const formatForDisplay = createFormatForDisplay()
  const appHotkeys = useAppHotkeys()
  const appHotkey = () => appHotkeys()[props.id]
  const showHint = createHotkeyHint(appHotkey)

  return (
    <Show when={showHint() && appHotkey().hotkey}>
      {(hotkey) => <kbd>{formatForDisplay(hotkey())}</kbd>}
    </Show>
  )
}

function Toolbar() {
  const appHotkeys = useAppHotkeys()
  createHotkey(() => appHotkeys()['doc.save'], save)

  return (
    <button onClick={save}>
      Save <Hint id="doc.save" />
    </button>
  )
}
```

## Check held modifiers outside Solid

Outside Solid components (such as canvas draw loops), combine `matchesHeldModifiers` with `getKeyStateTracker()` and `getHotkeyManager().hasActiveRegistration()`:

```ts
import {
  getHotkeyManager,
  getKeyStateTracker,
  matchesHeldModifiers,
} from '@tanstack/solid-hotkeys'

const tracker = getKeyStateTracker()

const showHint =
  matchesHeldModifiers('Mod+S', tracker.getHeldKeys()) &&
  getHotkeyManager().hasActiveRegistration('Mod+S')
```

See [Held Keys](./held-key-state-helpers) for more on `getKeyStateTracker`, and explore live hints in the [Kitchen Sink example](../examples/kitchen-sink) and [createHeldKeys example](../examples/createHeldKeys).
