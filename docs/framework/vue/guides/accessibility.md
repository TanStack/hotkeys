---
title: Accessible Keyboard Shortcuts in Vue
id: accessibility
description: Make Vue keyboard shortcuts accessible by announcing them to screen readers with aria-keyshortcuts and letting users disable or remap single-key shortcuts for WCAG 2.1.4.
---

Keyboard shortcuts speed up navigation for keyboard users, but they can interfere with assistive technology when built carelessly. Screen readers cannot announce a shortcut unless its control sets `aria-keyshortcuts`, and speech-input software types spoken words as single keystrokes that accidentally trigger letter shortcuts.

This guide covers what TanStack Hotkeys protects automatically and what your app should add.

## Built-in protections

Three accessibility safeguards run out of the box:

- **Text inputs and ARIA widgets stay usable.** Under `ignoreInputs: 'auto'`, single keys and `Shift`/`Alt` chords stay quiet in text fields, `<select>`, and `contenteditable` elements, while buttons, links, menus, listboxes, tabs, and grids keep their own navigation keys. See [Inputs & Browser Behavior](../../../guides/inputs-and-browser-defaults.md).
- **`AltGr` types characters, not shortcuts.** Typing `@` or `€` with `AltGr` never triggers `Control+Alt` bindings.
- **Open overlays keep `Escape`.** While a modal `<dialog>`, light-dismiss `popover`, or ARIA dialog or menu is open, outer `Escape` hotkeys skip the key so the overlay closes first. See [UI Libraries & Overlays](../../../guides/ui-libraries-and-overlays.md).

## Announce shortcuts to screen readers

Screen readers read a control's shortcut from its [`aria-keyshortcuts`](https://w3c.github.io/aria/#aria-keyshortcuts) attribute. A visible `<kbd>` label is not enough, because screen readers may read `<kbd>` as plain text or skip symbols like `⌘`.

Call `useFormatForAria()` to format a hotkey for `aria-keyshortcuts` using the same platform and keyboard layout as `useFormatForDisplay()`:

```vue
<script setup lang="ts">
import { computed } from 'vue'
import {
  useAppHotkeys,
  useFormatForAria,
  useFormatForDisplay,
  useHotkey,
} from '@tanstack/vue-hotkeys'

const emit = defineEmits<{ search: [] }>()

const appHotkeys = useAppHotkeys()
useHotkey(() => appHotkeys.value['search.open'], () => emit('search'))

const formatForAria = useFormatForAria()
const formatForDisplay = useFormatForDisplay()
const hotkey = computed(() => appHotkeys.value['search.open'].hotkey)
</script>

<template>
  <button @click="emit('search')" :aria-keyshortcuts="formatForAria(hotkey)">
    Search <kbd v-if="hotkey">{{ formatForDisplay(hotkey) }}</kbd>
  </button>
</template>
```

Keep these guidelines in mind:

- **Attach it to the control the shortcut activates.** Put `aria-keyshortcuts` on the button or focusable input; the attribute only announces the binding, so register the hotkey as usual.
- **Only working shortcuts are announced.** `useFormatForAria()` returns `undefined` (so Vue omits the attribute) while no active registration can fire that hotkey, such as when it is disabled, suspended, or still server-rendering. If two controls share the same binding and only one is disabled, omit the attribute on the disabled button yourself.
- **Pair with a visible `<kbd>` and App (Global) Hotkeys.** Render a visible label alongside the attribute from the same binding so screen reader users and sighted users see the same shortcut, even after rebinding.
- **Document sequences in a cheat sheet.** ARIA has no syntax for multi-step sequences (`['G', 'H']`), so `useFormatForAria()` returns `undefined` for them. List sequences in a [cheat sheet](./cheat-sheet-ui-helpers) instead.

See [Format for `aria-keyshortcuts`](./formatting-display#format-for-aria-keyshortcuts) for exact key-name formatting rules.

## Let users turn off character-key shortcuts

[WCAG 2.1.4 (Character Key Shortcuts, Level A)](https://www.w3.org/WAI/WCAG22/Understanding/character-key-shortcuts.html) applies to any shortcut made only of printable characters, including `K`, `?`, `Shift+K`, `Space`, and sequences like `['G', 'H']`. Speech-input users dictate words as individual key presses, and people with motor tremors press keys accidentally, so unmodified character shortcuts can fire unintentionally.

Every character-key shortcut in your app must satisfy at least one of three options:

1. A user setting to turn character-key shortcuts off.
2. A way to remap them to include `Control`, `Alt`, or `Meta`.
3. Scoping them to a focused element so they fire only while that widget has focus.

### Turn them off

Give users a setting, such as **Single-key shortcuts**, with `useSuspendCharacterKeys`. It returns a writable ref:

```vue
<script setup lang="ts">
import { useSuspendCharacterKeys } from '@tanstack/vue-hotkeys'

const suspended = useSuspendCharacterKeys()
</script>

<template>
  <label>
    <input
      v-model="suspended"
      type="checkbox"
      :true-value="false"
      :false-value="true"
    />
    Single-key shortcuts
  </label>
</template>
```

While character keys are suspended, document-level character-key shortcuts pause across the app and report `'suspended'` in cheat sheets (the same status as an inactive scope). Outside Vue, call `getHotkeyManager().setSuspendCharacterKeys(true)`.

To keep the user's choice, pass the saved setting to your root `HotkeysProvider` (or to `provideHotkeysContext`):

```vue
<script setup lang="ts">
import { HotkeysProvider } from '@tanstack/vue-hotkeys'

const settings = useSettings()
</script>

<template>
  <HotkeysProvider
    :suspend-character-keys="!settings.characterKeyShortcuts"
    @suspend-character-keys-change="
      (suspended) => (settings.characterKeyShortcuts = !suspended)
    "
  >
    <Editor />
  </HotkeysProvider>
</template>
```

These rules decide which value applies:

- **The last write wins.** `:suspend-character-keys` applies when the provider mounts and whenever its value changes. A change from the ref or `setSuspendCharacterKeys` stays until `:suspend-character-keys` changes again.
- **`@suspend-character-keys-change` runs only for changes made with the ref or `setSuspendCharacterKeys`**, so it is the place to save the user's choice.
- **Leaving `:suspend-character-keys` out changes nothing.** When a provider that sets it unmounts, the value from before applies again.
- **Set the app's value on the root provider.** The setting is app-wide even when a nested provider sets it, so a provider that mounts later, such as a dialog's, overrides the root until it unmounts. `false` overrides too, so leave the value out of providers that don't set it.

Avoid setting `preventDefault: 'always'` on character-key shortcuts that users can turn off, or they will continue swallowing keys while suspended.

These shortcuts keep working while character keys are suspended:

| Hotkey | Why it keeps working |
| --- | --- |
| `Mod+K`, `Control+K`, `Alt+K` | Includes `Control`, `Alt`, or `Meta` |
| `Escape`, `Enter`, `Tab`, `ArrowUp`, `F1` | Does not type a character |
| `['Mod+K', 'C']` | At least one step uses a modifier or non-character key |
| Element-targeted hotkeys (`target` other than `body` or root) | Fires only while focus is inside that widget |

Suspension inspects the *current* effective binding, so if a user remaps `K` to `Mod+K`, it continues working even while character keys are suspended.

### Let users remap them

[Custom (User) Hotkeys](./custom-hotkeys) paired with [Hotkey Recording](./custom-hotkey-recording) meet WCAG 2.1.4 on their own as long as users can rebind every character-key shortcut to include `Control`, `Alt`, or `Meta` (adding `Shift` alone still counts as a character-key shortcut). Offering both a master toggle and per-action remapping gives users the most control.

### Scope them to an element

If a single-key shortcut only makes sense inside one widget (such as `J` and `K` moving through a focused list), pass that element as `target`. See [Hotkey targets](./hotkeys#hotkey-targets).

## Discoverability, RTL, and assistive-technology keys

- **Make shortcuts discoverable:** list shortcuts in a [cheat sheet](./cheat-sheet-ui-helpers) and reveal [hints](./hotkey-hints) while the user holds a modifier or is partway through a sequence. A setting that [always shows hints](./hotkey-hints#always-show-hints-or-turn-them-off) helps people who cannot hold a key down or who forget shortcuts.
- **Right-to-left pages:** add `dir="ltr"` to visible `<kbd>` labels (or `isolate: true` for inline strings) so keys do not reverse on RTL pages (see [Formatting & Display](./formatting-display#keep-labels-in-order-on-right-to-left-pages)). `aria-keyshortcuts` is never visually rendered, so pass its value unchanged.
- **Leave screen reader browse-mode keys alone:** screen readers use single letters in browse mode (for example, NVDA jumps by heading with `H` and by link with `K`) before the page sees them. Prefer `Mod` chords for app-wide actions, keep single-key shortcuts opt-in or widget-scoped, and avoid browser-reserved chords like `Mod+L` or `Mod+W`.

Explore these patterns together in the [Accessibility example](../examples/accessibility) and [App Hotkeys example](../examples/app-hotkeys).
