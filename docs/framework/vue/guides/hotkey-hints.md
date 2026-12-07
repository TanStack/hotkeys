---
title: Show Keyboard Shortcut Hints While a Modifier Is Held in Vue
id: hotkey-hints
description: Reveal keyboard shortcut hints next to buttons in Vue while the user holds a modifier key, using useHotkeyHint.
---

Showing `<kbd>` badges on every button can clutter a toolbar. `useHotkeyHint` lets you keep buttons clean by default and reveal each shortcut badge only while the user holds one of its modifier keys.

`useHotkeyHint` is a display helper only; it does not register a shortcut on its own, so pair it with `useHotkey` or `useHotkeys`. It returns a `ComputedRef<boolean>` that templates unwrap automatically, and its arguments accept refs or getters.

## Show a hint next to a button

```vue
<script setup lang="ts">
import {
  useFormatForDisplay,
  useHotkey,
  useHotkeyHint,
} from '@tanstack/vue-hotkeys'

const saveHotkey = 'Mod+S'

const formatForDisplay = useFormatForDisplay()
useHotkey(saveHotkey, save)
const showHint = useHotkeyHint(saveHotkey)
</script>

<template>
  <button @click="save">
    Save <kbd v-if="showHint">{{ formatForDisplay(saveHotkey) }}</kbd>
  </button>
</template>
```

Holding `Command` on macOS or `Control` on Windows and Linux reveals `Save ⌘ S` or `Save Ctrl+S`, and releasing the modifier (or leaving the window) hides it again. On right-to-left pages, add `dir="ltr"` to the `<kbd>` element so symbols stay in order (see [Formatting & Display](./formatting-display#keep-labels-in-order-on-right-to-left-pages)).

## How hints decide when to appear

By default, holding **any** modifier belonging to a shortcut shows its hint. For `'Alt+Shift+[KeyK]'`, holding `Alt`, `Shift`, or both shows the hint, while holding an extra modifier (such as `Control+Alt`) hides it so only matching combinations stay visible.

Pass `{ exact: true }` when you want the hint to appear only when *every* required modifier is held at once:

```ts
const showHint = useHotkeyHint('Alt+Shift+[KeyK]', { exact: true }) // Requires Alt AND Shift
```

A few built-in rules keep hints accurate to what can actually fire:

- **Modifier shortcuts only:** unmodified hotkeys like `Escape` or `G` never show hints, and `AltGr` never triggers hints since it types characters.
- **Sequences check the first step:** `useHotkeyHint(['Mod+K', 'Mod+C'])` returns `true` while `Mod` is held.
- **Active registrations only:** the hotkey must have at least one enabled registration in an active [scope](./hotkeys-provider-and-scopes) (and, for element-targeted hotkeys, focus must be inside that element). If a hotkey overrides `platform`, pass the same `platform` to `useHotkeyHint`.

## Hints for App (Global) Hotkeys

Pass an [App (Global) Hotkey](./app-hotkeys) (or a computed ref of one) directly so hints stay in sync whenever users rebind or unbind shortcuts. A small shared `<Hint>` component keeps toolbars tidy:

```vue
<!-- Hint.vue -->
<script setup lang="ts">
import { computed } from 'vue'
import {
  useAppHotkeys,
  useFormatForDisplay,
  useHotkeyHint,
} from '@tanstack/vue-hotkeys'
import type { AppHotkeyId } from '@tanstack/vue-hotkeys'

const props = defineProps<{ id: AppHotkeyId }>()

const formatForDisplay = useFormatForDisplay()
const appHotkeys = useAppHotkeys()
const appHotkey = computed(() => appHotkeys.value[props.id])
const showHint = useHotkeyHint(appHotkey)
</script>

<template>
  <kbd v-if="showHint && appHotkey.hotkey">
    {{ formatForDisplay(appHotkey.hotkey) }}
  </kbd>
</template>
```

```vue
<!-- Toolbar.vue -->
<script setup lang="ts">
import { useAppHotkeys, useHotkey } from '@tanstack/vue-hotkeys'
import Hint from './Hint.vue'

const appHotkeys = useAppHotkeys()
useHotkey(() => appHotkeys.value['doc.save'], save)
</script>

<template>
  <button @click="save">Save <Hint id="doc.save" /></button>
</template>
```

## Check held modifiers outside Vue

Outside Vue components (such as canvas draw loops), combine `matchesHeldModifiers` with `getKeyStateTracker()` and `getHotkeyManager().hasActiveRegistration()`:

```ts
import {
  getHotkeyManager,
  getKeyStateTracker,
  matchesHeldModifiers,
} from '@tanstack/vue-hotkeys'

const tracker = getKeyStateTracker()

const showHint =
  matchesHeldModifiers('Mod+S', tracker.getHeldKeys()) &&
  getHotkeyManager().hasActiveRegistration('Mod+S')
```

See [Held Keys](./held-key-state-helpers) for more on `getKeyStateTracker`, and explore live hints in the [Kitchen Sink example](../examples/kitchen-sink) and [useHeldKeys example](../examples/useHeldKeys).
