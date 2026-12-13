---
title: Show Keyboard Shortcut Hints in Vue
id: hotkey-hints
description: Reveal keyboard shortcut hints next to buttons in Vue while the user holds a modifier key or is partway through a key sequence, using useHotkeyHint.
---

Showing `<kbd>` badges on every button can clutter a toolbar. `useHotkeyHint` lets you keep buttons clean by default and reveal each shortcut badge only while the user holds one of its modifier keys or is partway through its sequence.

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

Holding `Command` on macOS or `Control` on Windows and Linux for a moment reveals `Save ⌘ S` or `Save Ctrl+S`, and releasing the modifier (or leaving the window) hides it again. On right-to-left pages, add `dir="ltr"` to the `<kbd>` element so symbols stay in order (see [Formatting & Display](./formatting-display#keep-labels-in-order-on-right-to-left-pages)).

## How hints decide when to appear

By default, a hint shows for either of these reasons:

- **The user holds one of its modifiers.** For `'Alt+Shift+[KeyK]'`, holding `Alt`, `Shift`, or both shows the hint. Holding an extra modifier, such as `Control+Alt`, hides it.
- **The user has started its sequence.** After `G`, the hint for `['G', 'I']` shows until the sequence completes, another key resets it, or its [`timeout`](./sequences) passes. No modifier needs to be held.

Pass `{ exact: true }` when you want a held modifier to show the hint only when *every* required modifier is held at once:

```ts
const showHint = useHotkeyHint('Alt+Shift+[KeyK]', { exact: true }) // Requires Alt AND Shift
```

These rules keep hints accurate to what can fire:

- **Only registered hotkeys that can fire show hints.** The hotkey needs at least one enabled registration in an active [scope](./hotkeys-provider-and-scopes). For element-targeted hotkeys, focus must also be inside that element.
- **Single keys show no hint.** Hotkeys without a modifier, such as `Escape`, show one only in the [modes that always show hints](#always-show-hints-or-turn-them-off). `AltGr` never shows hints, because it types characters.
- **Text fields don't hide hints.** While focus is in an input, hints still show for hotkeys that don't fire there, such as `K`.
- **A sequence that starts with a modifier shows for both reasons.** The hint for `['Mod+K', 'Mod+C']` shows while `Mod` is held, and again after `Mod+K`.
- **Labels and keys use the same platform.** Hints use the provider's `platform`. If a hotkey sets its own `platform`, pass the same `platform` to the hint.

### Change the delay

Hints wait 250 milliseconds before they show, so a shortcut the user already knows doesn't flash hints across the page. Pressing another key during that time, such as the `S` in `Mod+S`, keeps hints hidden until every modifier is released. Once hints are visible, they follow the held keys without waiting again.

Pass `delay` to wait a different number of milliseconds, or `0` to show the hint at once:

```ts
const showHint = useHotkeyHint('Mod+S', { delay: 0 })
```

A sequence waits once, after its first step. With the default `timeout` of 1000 milliseconds, the hint for `['G', 'I']` is visible for the last 750. Raise the sequence's `timeout` to give people longer to read it. If `timeout` is shorter than the delay, the hint never shows. `delay` is read once, when the hint is created.

To change `delay`, `exact`, or `platform` for every hint, pass `defaultOptions.hotkeyHint` to `HotkeysProvider`:

```vue
<HotkeysProvider :default-options="{ hotkeyHint: { delay: 400 } }">
  <AppContent />
</HotkeysProvider>
```

## Show what the user can press next

`useHotkeyHints` returns a ref that lists every registration whose hint is visible, app hotkeys and one-off hotkeys alike. Use it to build a panel that appears when the user pauses partway through a sequence, or a list of what the held modifier can do:

```vue
<script setup lang="ts">
import { useFormatForDisplay, useHotkeyHints } from '@tanstack/vue-hotkeys'

const formatForDisplay = useFormatForDisplay()
const hints = useHotkeyHints()
</script>

<template>
  <ul>
    <li v-for="hint in hints" :key="hint.id">
      <kbd>{{ formatForDisplay(hint.hotkey) }}</kbd>
      {{ hint.options.meta?.name }}
    </li>
  </ul>
</template>
```

With `['G', 'I']` and `['G', 'S']` registered, pressing `G` and pausing lists both. Completing a sequence, pressing a key that isn't in one, or waiting out the `timeout` clears the list.

Each item is a registration, with the same fields as in a [cheat sheet](./cheat-sheet-ui-helpers#list-the-hotkeys-on-screen). For a sequence, `matchedStepCount` is the number of steps already pressed, so a label can dim them. [Alternates](./hotkeys#add-more-hotkeys-for-one-action) are left out, so each action appears once. It accepts `delay` and `exact`, and matches each registration on its own platform.

## Always show hints, or turn them off

The hint mode decides when hints show across the whole app:

| Mode | When hints show | Which hotkeys |
| --- | --- | --- |
| `'off'` | Never | None |
| `'matching'` (default) | While a modifier is held or a sequence is in progress | The ones that can fire |
| `'active'` | Always | The ones that can fire |
| `'all'` | Always | Every registered hotkey |

`'all'` includes hotkeys that are disabled, suspended by a scope or a user setting, or on an element without focus. Use it to show the shortcuts of the whole page from a [cheat sheet](./cheat-sheet-ui-helpers#show-every-shortcut-on-the-page), even one whose exclusive scope suspends them. Hotkeys that nothing registers, and app hotkeys the user unbound, show no hint in any mode.

`useHotkeyHintMode` returns a writable ref, so it works with `v-model`:

```vue
<script setup lang="ts">
import { useHotkeyHintMode } from '@tanstack/vue-hotkeys'

const mode = useHotkeyHintMode()
</script>

<template>
  <label>
    <input
      v-model="mode"
      type="checkbox"
      true-value="all"
      false-value="matching"
    />
    Always show shortcuts
  </label>
</template>
```

Outside components, call `setHotkeyHintMode('all')`.

To keep the user's choice, pass the saved mode to `HotkeysProvider`:

```vue
<script setup lang="ts">
import { HotkeysProvider } from '@tanstack/vue-hotkeys'

const settings = useSettings()
</script>

<template>
  <HotkeysProvider
    :hotkey-hint-mode="settings.hintMode"
    @hotkey-hint-mode-change="(mode) => (settings.hintMode = mode)"
  >
    <Editor />
  </HotkeysProvider>
</template>
```

These rules decide which value applies:

- **The last write wins.** `:hotkey-hint-mode` applies when the provider mounts and whenever its value changes. A change from the ref or `setHotkeyHintMode` stays until `:hotkey-hint-mode` changes again.
- **`@hotkey-hint-mode-change` runs only for changes made with the ref or `setHotkeyHintMode`**, so it is the place to save the user's choice.
- **Leaving `:hotkey-hint-mode` out changes nothing.** When a provider that sets it unmounts, the value from before applies again.
- **Set the app's value on the root provider.** The setting is app-wide even when a nested provider sets it, so a provider that mounts later, such as a dialog's, overrides the root until it unmounts.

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
