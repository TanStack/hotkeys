---
title: Show Keyboard Shortcut Hints While a Modifier Is Held in Solid
id: hotkey-hints
description: Reveal keyboard shortcut hints next to buttons in Solid while the user holds a modifier, with createHotkeyHint.
---

Some apps hide shortcut badges until the user holds a modifier key, keeping buttons clean while still making shortcuts discoverable on demand.

`createHotkeyHint` returns an accessor that's `true` while the user holds modifiers belonging to an active hotkey. It's an optional display helper and doesn't register a shortcut itself, so pair it with `createHotkey`.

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

Holding `Command` on macOS or `Control` elsewhere reveals `Save ⌘ S` or `Save Ctrl+S`. See [Formatting & Display](./formatting-display) for formatting options.

## When a hint shows

- **Any matching modifier shows the hint.** For `Alt+Shift+[KeyK]`, holding `Alt`, `Shift`, or both shows it. Pass `{ exact: true }` to require every modifier instead:

```tsx
const showHint = createHotkeyHint('Alt+Shift+[KeyK]', { exact: true }) // Requires Alt and Shift
```

- **Extra modifiers hide it.** Holding `Control` and `Alt` shows hints only for shortcuts using both.
- **Releases and blur hide it.** Releasing all modifiers or leaving the window hides hints cleanly.
- **Non-modifier and `AltGr` keys.** Other held keys are ignored, and `AltGr` never triggers hints since it types characters.
- **Modifier-only requirement.** Unmodified shortcuts such as `Escape` or `G` never show hints.
- **Only active registrations count.** The hotkey must have at least one enabled registration in an active [scope](./hotkeys-provider-and-scopes). This checks across all registrations, so if two components register `Mod+S` and one is enabled, both hints appear.
- **Targets follow focus.** An element-targeted hotkey shows its hint only while focus is inside that element. `document` and `window` hotkeys show regardless of focus.
- **Custom platforms.** If the hotkey overrides `platform`, pass the same `platform` to `createHotkeyHint`. The hotkey and the options can also be accessors.

## Hints for sequences

Sequences reveal their hint while the user holds the modifiers of their first step:

```tsx
const showHint = createHotkeyHint(['Mod+K', 'Mod+C']) // true while Mod is held
```

## Hints for app hotkeys

Pass an [app hotkey](./app-hotkeys) directly so hints stay synchronized even when users rebind shortcuts. Unassigned app hotkeys never show a hint. A small shared `<Hint>` component keeps buttons tidy:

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

## Hints on right-to-left pages

On a page with `dir="rtl"`, the browser displays many hint labels in reverse order, so `Ctrl+/` displays as `/+Ctrl`. Set `dir="ltr"` on the `<kbd>` that holds the hint. See [Keep labels in order on right-to-left pages](./formatting-display#keep-labels-in-order-on-right-to-left-pages).

## Check held modifiers without the primitive

Outside Solid components, such as canvas draw loops, combine `matchesHeldModifiers` with `getKeyStateTracker()` and `getHotkeyManager().hasActiveRegistration()`:

```ts
import {
  getHotkeyManager,
  getKeyStateTracker,
  matchesHeldModifiers,
} from '@tanstack/solid-hotkeys'

const tracker = getKeyStateTracker()

matchesHeldModifiers('Mod+S', tracker.getHeldKeys()) // true while Mod is held

const showHint =
  matchesHeldModifiers('Mod+S', tracker.getHeldKeys()) &&
  getHotkeyManager().hasActiveRegistration('Mod+S') // Same check as createHotkeyHint
```

See [Held Keys](./held-key-state-helpers) for the tracker and the other held-key primitives, and the [Kitchen Sink example](../examples/kitchen-sink) for hints on live buttons.

The [createHeldKeys example](../examples/createHeldKeys) shows hints next to the held-key state.
