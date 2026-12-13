---
title: Quick Start
id: quick-start
description: Add keyboard shortcuts to a Vue app with TanStack Hotkeys. Register hotkeys, show them in your UI, and group them with scoped providers.
---

This guide walks through adding keyboard shortcuts to a Vue app. If you have not installed `@tanstack/vue-hotkeys` yet, start with [Installation](../../installation).

## Register your first hotkey

You do not need a provider or global setup to start. Call `useHotkey` inside the component that owns the action:

```vue
<script setup lang="ts">
import { useHotkey } from '@tanstack/vue-hotkeys'

useHotkey('Mod+S', () => saveDocument())
</script>

<template>
  <textarea />
</template>
```

With no extra options, this single call handles the common edge cases for you. `Mod` resolves to Command on macOS and Control on Windows and Linux. Pressing `Mod+S` runs `saveDocument()`, blocks the browser's Save Page dialog, and still works while the user is typing inside the `<textarea>`. When the component unmounts, the listener cleans itself up.

See [Sensible Defaults](../../guides/sensible-defaults) for every built-in rule and how to change it.

## Register several hotkeys at once

When a component needs more than one shortcut, register them together with `useHotkeys`:

```vue
<script setup lang="ts">
import { useHotkeys } from '@tanstack/vue-hotkeys'

useHotkeys([
  { hotkey: 'Mod+S', callback: () => save() },
  { hotkey: 'Mod+Enter', callback: () => publish() },
  { hotkey: 'Mod+D', callback: () => duplicate() },
])
</script>

<template>
  <textarea />
</template>
```

Because `useHotkeys` also accepts a ref or getter returning the array, you can generate shortcuts from reactive data whose length changes over time.

## Register a sequence

Pass an array of chords anywhere a hotkey is accepted to create a multi-step sequence, pressed one key after another:

```ts
useHotkey(['G', 'G'], () => scrollToTop())
```

By default, the user has 1 second between steps. `useHotkeys` accepts chords and sequences in the same array:

```ts
useHotkeys([
  { hotkey: 'Mod+K', callback: () => openSearch() },
  { hotkey: ['G', 'H'], callback: () => goHome() },
  { hotkey: ['G', 'S'], callback: () => goToSettings() },
])
```

## Show shortcuts in your UI

Keep your UI labels in sync with your registered shortcuts by passing the same binding to `useFormatForDisplay`:

```vue
<script setup lang="ts">
import { useFormatForDisplay, useHotkey } from '@tanstack/vue-hotkeys'
import type { HotkeyChord } from '@tanstack/vue-hotkeys'

const saveHotkey: HotkeyChord = 'Mod+S'

useHotkey(saveHotkey, () => save())
const formatForDisplay = useFormatForDisplay()
</script>

<template>
  <button @click="save">
    Save <kbd>{{ formatForDisplay(saveHotkey) }}</kbd>
  </button>
</template>
```

This renders `⌘ S` on macOS and `Ctrl+S` on Windows and Linux. Typing the constant as `HotkeyChord` catches typos and invalid modifier order at compile time. Use `Hotkey` if the binding can also be a sequence.

In server-rendered apps such as Nuxt, Vite SSR, or Astro, pass the request's platform to `HotkeysProvider` so server HTML matches the browser on the first paint. See [SSR & Hydration](./guides/ssr).

## Control when hotkeys run

Hotkeys follow component lifecycles (and also clean up automatically inside a Vue `effectScope`). Put a shortcut inside the component it belongs to so it only exists while that UI is on screen:

```vue
<!-- App.vue -->
<script setup lang="ts">
import { ref } from 'vue'
import SettingsDialog from './SettingsDialog.vue'

const isOpen = ref(false)
</script>

<template>
  <button @click="isOpen = true">Settings</button>
  <SettingsDialog v-if="isOpen" @close="isOpen = false" />
</template>
```

```vue
<!-- SettingsDialog.vue -->
<script setup lang="ts">
import { useHotkey } from '@tanstack/vue-hotkeys'

const emit = defineEmits<{ close: [] }>()

// Active only while the dialog is open
useHotkey('Escape', () => emit('close'))
</script>

<template>
  <div role="dialog">...</div>
</template>
```

When a component stays mounted but its shortcut should pause under certain conditions, pass `enabled` as a ref or getter:

```ts
useHotkey('Mod+S', () => save(), { enabled: hasUnsavedChanges })
```

### Limit a hotkey to one element

Hotkeys listen on `document` by default so they work regardless of focus. To limit a shortcut to a single region of the page, pass a template ref as `target`:

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { useHotkey } from '@tanstack/vue-hotkeys'

const panel = ref<HTMLDivElement | null>(null)

// Fires only while the panel or something inside it has focus
useHotkey('Escape', () => closePanel(), { target: panel })
</script>

<template>
  <div ref="panel" tabindex="0">...</div>
</template>
```

An element only receives keyboard events while it or a descendant has focus, so add `tabindex="0"` if the container is not natively focusable. See [Hotkey targets](./guides/hotkeys#hotkey-targets) for component refs and elements mounted conditionally.

## Add providers and scopes (optional)

Everything above works without a provider. Add `HotkeysProvider` when you want to change defaults across your app or group shortcuts into scopes.

To change default options globally, wrap your app at the root:

```vue
<!-- App.vue -->
<script setup lang="ts">
import { HotkeysProvider } from '@tanstack/vue-hotkeys'
</script>

<template>
  <HotkeysProvider :default-options="{ hotkey: { timeout: 1500 } }">
    <AppContent />
  </HotkeysProvider>
</template>
```

To turn a group of shortcuts on and off together, nest a `HotkeysProvider` with a `scope`. Adding `exclusive` suspends every other scope while that subtree is mounted, which keeps modals and confirmation dialogs from triggering background shortcuts:

```vue
<!-- DocumentView.vue -->
<script setup lang="ts">
import { ref } from 'vue'
import { HotkeysProvider } from '@tanstack/vue-hotkeys'
import ConfirmDialog from './ConfirmDialog.vue'

const isConfirming = ref(false)
</script>

<template>
  <button @click="isConfirming = true">Delete</button>
  <HotkeysProvider v-if="isConfirming" scope="confirm-dialog" exclusive>
    <ConfirmDialog @confirm="remove" @cancel="isConfirming = false" />
  </HotkeysProvider>
</template>
```

```vue
<!-- ConfirmDialog.vue -->
<script setup lang="ts">
import { useHotkeys } from '@tanstack/vue-hotkeys'

const emit = defineEmits<{ confirm: []; cancel: [] }>()

useHotkeys([
  { hotkey: 'Enter', callback: () => emit('confirm') },
  { hotkey: 'Escape', callback: () => emit('cancel') },
])
</script>

<template>
  <div role="dialog">...</div>
</template>
```

While `ConfirmDialog` is open, `Enter` and `Escape` belong exclusively to it, and background shortcuts resume automatically when it closes.

> [!NOTE]
> Composables read the nearest provider *above* the component calling them, so register the dialog's hotkeys inside a child of its `HotkeysProvider`.

See [HotkeysProvider & Scopes](./guides/hotkeys-provider-and-scopes) for `provideHotkeysContext`, `<KeepAlive>`, nested scope precedence, and toggling scopes with `enabled`.

## Where to go next

Core guides:

- [Hotkeys](./guides/hotkeys): chords, options, dynamic lists, targets, platform overrides, and alternates
- [Sequences](./guides/sequences): multi-key shortcuts, timeouts, and overlapping prefixes
- [HotkeysProvider & Scopes](./guides/hotkeys-provider-and-scopes): shared defaults and scoped shortcut groups
- [Choosing Valid Hotkeys](./guides/choosing-valid-hotkeys): why some strings are type errors and which keys browsers reserve

Sensible defaults:

- [Defaults Overview](../../guides/sensible-defaults): what works out of the box and how to override it
- [Inputs & Browser Behavior](../../guides/inputs-and-browser-defaults): text fields, native controls, and `preventDefault`
- [Key Matching & Layouts](../../guides/key-matching-and-layouts): `Mod`, exact modifiers, physical keys, and layout fallbacks

App Hotkeys & UI:

- [App (Global) Hotkeys](./guides/app-hotkeys): declare shortcuts in one place across routes
- [Custom (User) Hotkeys](./guides/custom-hotkeys): let users rebind, reset, and persist custom shortcuts
- [Hotkey Recording](./guides/custom-hotkey-recording): let users record custom shortcuts by pressing keys
- [Formatting & Display](./guides/formatting-display): platform labels, keycaps, RTL pages, and `aria-keyshortcuts`
- [Cheat Sheets & Command Palettes](./guides/cheat-sheet-ui-helpers): list shortcuts and trigger actions from a palette
- [Hotkey Hints](./guides/hotkey-hints): reveal shortcut badges while holding a modifier or partway through a sequence
- [Held Keys](./guides/held-key-state-helpers) & [Lock Keys](./guides/key-lock-state): track live key and lock state
- [Accessibility](./guides/accessibility): screen readers and WCAG 2.1.4 compliance

Advanced & Integration:

- [SSR & Hydration](./guides/ssr): server-render platform labels in Nuxt, Vite SSR, VitePress, and Astro
- [Keyboard Layouts](./guides/keyboard-layouts): type-check keys from international layouts
- [Testing](./guides/testing): reset singletons, pin platforms, and test lock keys
- [Hotkey Manager](./guides/hotkey-manager): register hotkeys and use core utilities outside Vue
- [UI Libraries & Overlays](../../guides/ui-libraries-and-overlays): coordinate with Radix Vue, Reka UI, Headless UI, and editors
- [Devtools](../../devtools): inspect registered hotkeys, scopes, and held keys live
