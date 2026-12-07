---
title: Show Keyboard Shortcut Hints While a Modifier Is Held in Svelte
id: hotkey-hints
description: Reveal keyboard shortcut hints next to buttons in Svelte while the user holds a modifier key, using getHotkeyHint.
---

Showing `<kbd>` badges on every button can clutter a toolbar. `getHotkeyHint` lets you keep buttons clean by default and reveal each shortcut badge only while the user holds one of its modifier keys.

`getHotkeyHint` is a display helper only; it does not register a shortcut on its own, so pair it with `createHotkey` or `createHotkeys`. Read its reactive `visible` getter rather than destructuring it once.

## Show a hint next to a button

```svelte
<script lang="ts">
  import {
    createHotkey,
    getFormatForDisplay,
    getHotkeyHint,
  } from '@tanstack/svelte-hotkeys'

  const saveHotkey = 'Mod+S'

  const formatForDisplay = getFormatForDisplay()
  createHotkey(saveHotkey, save)
  const hint = getHotkeyHint(saveHotkey)
</script>

<button onclick={save}>
  Save {#if hint.visible}<kbd>{formatForDisplay(saveHotkey)}</kbd>{/if}
</button>
```

Holding `Command` on macOS or `Control` on Windows and Linux reveals `Save ⌘ S` or `Save Ctrl+S`, and releasing the modifier (or leaving the window) hides it again. On right-to-left pages, add `dir="ltr"` to the `<kbd>` element so symbols stay in order (see [Formatting & Display](./formatting-display#keep-labels-in-order-on-right-to-left-pages)).

## How hints decide when to appear

By default, holding **any** modifier belonging to a shortcut shows its hint. For `'Alt+Shift+[KeyK]'`, holding `Alt`, `Shift`, or both shows the hint, while holding an extra modifier (such as `Control+Alt`) hides it so only matching combinations stay visible.

Pass `{ exact: true }` when you want the hint to appear only when *every* required modifier is held at once:

```ts
const hint = getHotkeyHint('Alt+Shift+[KeyK]', { exact: true }) // Requires Alt AND Shift
```

A few built-in rules keep hints accurate to what can actually fire:

- **Modifier shortcuts only:** unmodified hotkeys like `Escape` or `G` never show hints, and `AltGr` never triggers hints since it types characters.
- **Sequences check the first step:** `getHotkeyHint(['Mod+K', 'Mod+C']).visible` is `true` while `Mod` is held.
- **Active registrations only:** the hotkey must have at least one enabled registration in an active [scope](./hotkeys-provider-and-scopes) (and, for element-attached hotkeys, focus must be inside that element). If a hotkey overrides `platform`, pass the same `platform` to `getHotkeyHint`. Both the hotkey and options accept getters (`() => ...`) for reactive values.

## Hints for App (Global) Hotkeys

Pass an [App (Global) Hotkey](./app-hotkeys) via a getter so hints stay in sync whenever users rebind or unbind shortcuts. A small shared `Hint.svelte` component keeps toolbars tidy:

```svelte
<!-- Hint.svelte -->
<script lang="ts">
  import {
    getAppHotkeys,
    getFormatForDisplay,
    getHotkeyHint,
  } from '@tanstack/svelte-hotkeys'
  import type { AppHotkeyId } from '@tanstack/svelte-hotkeys'

  let { id }: { id: AppHotkeyId } = $props()
  const formatForDisplay = getFormatForDisplay()
  const appHotkeys = getAppHotkeys()
  const appHotkey = $derived(appHotkeys.current[id])
  const hint = getHotkeyHint(() => appHotkey)
</script>

{#if hint.visible && appHotkey.hotkey}
  <kbd>{formatForDisplay(appHotkey.hotkey)}</kbd>
{/if}
```

```svelte
<!-- Toolbar.svelte -->
<script lang="ts">
  import { createHotkey, getAppHotkeys } from '@tanstack/svelte-hotkeys'
  import Hint from './Hint.svelte'

  const appHotkeys = getAppHotkeys()
  createHotkey(() => appHotkeys.current['doc.save'], save)
</script>

<button onclick={save}>
  Save <Hint id="doc.save" />
</button>
```

## Check held modifiers outside Svelte

Outside Svelte components (such as canvas draw loops), combine `matchesHeldModifiers` with `getKeyStateTracker()` and `getHotkeyManager().hasActiveRegistration()`:

```ts
import {
  getHotkeyManager,
  getKeyStateTracker,
  matchesHeldModifiers,
} from '@tanstack/svelte-hotkeys'

const tracker = getKeyStateTracker()

const showHint =
  matchesHeldModifiers('Mod+S', tracker.getHeldKeys()) &&
  getHotkeyManager().hasActiveRegistration('Mod+S')
```

See [Held Keys](./held-key-state-helpers) for more on `getKeyStateTracker`, and explore live hints in the [Kitchen Sink example](../examples/kitchen-sink) and [get-held-keys example](../examples/get-held-keys).
