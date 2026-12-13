---
title: HotkeysProvider, Default Options, and Hotkey Scopes in Vue
id: hotkeys-provider-and-scopes
description: Use HotkeysProvider in Vue to set default options for hotkeys and recorders, provide app hotkeys, and turn groups of hotkeys on and off with the dialogs, panels, and tabs they belong to.
---

`HotkeysProvider` is optional. Without one, every hotkey uses the built-in defaults and belongs to the `'global'` scope, staying active whenever its component is mounted.

Add `HotkeysProvider` (or call `provideHotkeysContext` in `setup`) when you want to:

- Override default options for hotkeys or recorders across your app or a feature subtree
- Group shortcuts into **scopes** that turn on and off with dialogs, panels, or tabs
- Provide centralized [App (Global) Hotkeys](./app-hotkeys) and user overrides

## Set default options

Pass `:default-options` to configure defaults for everything nested inside the provider:

```vue
<!-- App.vue -->
<script setup lang="ts">
import { HotkeysProvider } from '@tanstack/vue-hotkeys'
</script>

<template>
  <HotkeysProvider
    :default-options="{
      hotkey: { requireReset: true, timeout: 1500 },
      hotkeyRecorder: { idleTimeoutMs: 2000 },
    }"
  >
    <AppContent />
  </HotkeysProvider>
</template>
```

- **`hotkey`:** sets defaults for every `useHotkey` and `useHotkeys` below the provider (`requireReset` applies to chords, `timeout` applies to sequences). Composable-level options always override provider defaults.
- **`hotkeyRecorder`:** sets defaults for every `useHotkeyRecorder` below the provider.
- **`hotkeyHint`:** sets defaults, such as `delay`, for every `useHotkeyHint` and `useHotkeyHints` below the provider (see [Hotkey Hints](./hotkey-hints#change-the-delay)).
- **`formatForDisplay`:** sets defaults, such as `useSymbols`, `keyLabels`, or `alternatesSeparator`, for every label from `useFormatForDisplay` below the provider (see [Formatting & Display](./formatting-display#customize-symbols-separators-and-key-labels)).
- **`keyboardLayout: false`:** stops display formatters from querying the browser's keyboard layout map (see [Formatting & Display](./formatting-display#label-physical-keys-for-the-users-keyboard)).

Nested providers merge their `defaultOptions` on top of their parent's, so a feature subtree can customize one setting without replacing the root configuration.

## Group hotkeys into scopes

Real apps reuse keys all the time. `Escape` should close the active dialog instead of the sidebar behind it, and `Mod+S` inside a comment drawer should post the comment instead of saving the document. Rather than threading `enabled` props through dozens of composables, wrap each UI region in a scoped `HotkeysProvider`.

Every `useHotkey` and `useHotkeys` call inherits the `scope` of its nearest scoped ancestor provider. Composables outside any scoped provider belong to `'global'`, which is always active:

```vue
<!-- App.vue -->
<script setup lang="ts">
import { HotkeysProvider } from '@tanstack/vue-hotkeys'
</script>

<template>
  <HotkeysProvider>
    <Toolbar />
    <HotkeysProvider scope="editor">
      <Editor />
    </HotkeysProvider>
  </HotkeysProvider>
</template>
```

```vue
<!-- Editor.vue -->
<script setup lang="ts">
import { useHotkey } from '@tanstack/vue-hotkeys'

// Automatically belongs to the 'editor' scope
useHotkey('Mod+B', () => toggleBold())
</script>

<template>
  <div>...</div>
</template>
```

To provide a scope to children without adding a `<HotkeysProvider>` wrapper in the template, call `provideHotkeysContext` in `setup`. Its options mirror `HotkeysProvider` props and accept refs or getters:

```vue
<!-- EditorPane.vue -->
<script setup lang="ts">
import { provideHotkeysContext } from '@tanstack/vue-hotkeys'

const props = defineProps<{ active: boolean }>()

provideHotkeysContext({ scope: 'editor', enabled: () => props.active })
</script>

<template>
  <!-- Editor's hotkeys belong to the 'editor' scope -->
  <Editor />
</template>
```

Like Vue's `provide`, `provideHotkeysContext` applies to descendant components, not to the component calling it.

Two rules keep scopes predictable:

- **Providers without `scope` inherit.** A nested provider that only sets `defaultOptions` stays in its parent's scope.
- **Scopes are identified by name.** Two mounted providers with `scope="editor"` share the `'editor'` scope, which remains active until both unmount. Give independent regions unique scope names so they toggle separately.

## Scopes and targets

Scopes and [`target`](./hotkeys#hotkey-targets) both restrict when a hotkey fires, but they watch different signals:

| | Scope | Target |
| --- | --- | --- |
| Controls | Whether the hotkey is active | Which DOM events reach the hotkey |
| Driven by | Mounted and enabled providers | Keyboard focus location |
| Follows | Vue component tree (including `<Teleport>`) | DOM hierarchy |
| Configured via | `HotkeysProvider scope`, `provideHotkeysContext`, or `scope` option | `target` option |
| Best for | Dialogs, panels, tabs, views | Focusable widgets (lists, code editors) |

You can combine both on the same shortcut:

```vue
<!-- Editor.vue, rendered inside <HotkeysProvider scope="editor"> -->
<script setup lang="ts">
import { ref } from 'vue'
import { useHotkey } from '@tanstack/vue-hotkeys'

const outline = ref<HTMLElement | null>(null)

// Active anywhere while the 'editor' scope is active
useHotkey('Mod+B', () => toggleBold())

// Active in 'editor' AND only while focus is inside the outline
useHotkey('Delete', () => deleteHeading(), { target: outline })
</script>

<template>
  <nav ref="outline" tabindex="0">...</nav>
</template>
```

## Nested scopes win

When two active scopes bind the same chord on the same target (or a sequence that completes in both), only the highest-precedence scope runs:

1. A nested scope beats its parent scopes.
2. Sibling scopes resolve by activation order, so the most recently activated scope wins.

```vue
<!-- DocumentView.vue, rendered inside <HotkeysProvider scope="document"> -->
<script setup lang="ts">
import { HotkeysProvider, useHotkey } from '@tanstack/vue-hotkeys'

useHotkey('Mod+S', () => saveDocument())
</script>

<template>
  <HotkeysProvider scope="comments">
    <!-- CommentBox registers Mod+S too, and wins while mounted -->
    <CommentBox />
  </HotkeysProvider>
</template>
```

When `CommentBox` unmounts, `Mod+S` immediately returns to saving the document. Because registrations in different scopes do not collide, `conflictBehavior` never warns about them. Element-targeted hotkeys still fire before `document` hotkeys when focus is inside that element, as long as their scope is active.

## Turn a scope off with `enabled`

Pass `:enabled="false"` to pause a scope without unmounting its component tree. This fits tabs, split views, and background panels that need to preserve DOM state:

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { HotkeysProvider } from '@tanstack/vue-hotkeys'

const current = ref('inbox')
</script>

<template>
  <HotkeysProvider
    v-for="name in folders"
    :key="name"
    :scope="name"
    :enabled="current === name"
  >
    <!-- Only the active FolderPane handles Alt+N -->
    <FolderPane :name="name" />
  </HotkeysProvider>
</template>
```

`FolderPane` does not need to know which tab is active. Disabling a provider cascades downward to every nested scope inside it (even if that provider sets no `scope` of its own, though `'global'` itself can never be disabled). Hotkeys in paused scopes stay visible in devtools and report `'suspended'` in [`useAppHotkeyList`](./cheat-sheet-ui-helpers#list-every-app-hotkey).

### Pages cached by `<KeepAlive>`

Components cached by `<KeepAlive>` automatically unregister their hotkeys and release their provider scopes while deactivated, so a hidden dialog's exclusive scope cannot block the active view. Everything restores automatically when the view activates again. This also applies to `<RouterView>` and `<NuxtPage keepalive>` pages that use `<KeepAlive>`. A hotkey created in a Pinia store or another `effectScope` made outside the component belongs to that scope, so it stays on.

## Exclusive scopes

An `exclusive` scope suspends every other scope, including `'global'`, while active. Use it for modals, command palettes, and confirmation dialogs that should own the keyboard until dismissed:

```vue
<!-- EditDialog.vue -->
<script setup lang="ts">
import { HotkeysProvider } from '@tanstack/vue-hotkeys'
</script>

<template>
  <HotkeysProvider scope="edit-dialog" exclusive>
    <Teleport to="body">
      <!-- DialogBody registers Escape to close and Mod+S to save -->
      <DialogBody />
    </Teleport>
  </HotkeysProvider>
</template>
```

While the dialog is open, `Mod+S` saves the dialog and background shortcuts pause. Because Vue's `provide`/`inject` follows the component tree rather than the DOM, `<Teleport>` content still inherits `'edit-dialog'`, and nested scopes inside the dialog keep working.

### Allow specific scopes alongside an exclusive one

Pass `:exclusive="{ allow: [...] }"` to keep selected scopes active while an exclusive scope is open:

```vue
<HotkeysProvider
  scope="edit-dialog"
  :exclusive="{ allow: ['global', 'command-palette'] }"
>
  <DialogBody />
</HotkeysProvider>
```

Allowed scopes still follow normal precedence (for example, a command palette opened on top of the dialog gets `Escape` first) and only run if mounted and enabled. Inline `allow` arrays are compared by value, so recreating the array on re-render does not reactivate the scope.

### Stacked exclusive scopes

If a second exclusive scope opens on top of the first (such as a confirmation dialog inside an edit dialog), the higher-precedence exclusive scope takes over and only its `allow` list applies. Give each exclusive dialog a distinct `scope` name, because activating the same exclusive scope twice logs a dev warning.

## Override the scope on one hotkey

Pass `scope` to an individual composable when one shortcut should break out of its surrounding provider:

```ts
// Stays in 'global' even when this component renders inside a feature scope
useHotkey('Mod+K', () => openPalette(), { scope: 'global' })
```

A hotkey can name any scope, though it fires only while a `HotkeysProvider`, `provideHotkeysContext`, or `manager.activateScope` has that scope active.

## Provide App (Global) Hotkeys

Pass your declared [App (Global) Hotkeys](./app-hotkeys) along with any saved [Custom (User) Hotkeys](./custom-hotkeys) overrides and change listener to the root `HotkeysProvider`:

```vue
<template>
  <HotkeysProvider
    :app-hotkeys="appHotkeys"
    :custom-hotkeys="savedHotkeys"
    @custom-hotkeys-change="saveHotkeys"
  >
    <AppContent />
  </HotkeysProvider>
</template>
```

Nested providers inherit `appHotkeys` and `customHotkeys` from above, so configure them once at the root.

### Scopes with App (Global) Hotkeys

An app hotkey declaration can specify a `scope`, which overrides the provider where it registers:

```ts
export const appHotkeys = defineAppHotkeys({
  'doc.save': { hotkey: 'Mod+S', meta: { name: 'Save' }, scope: 'document' },
  'comment.post': { hotkey: 'Mod+S', meta: { name: 'Post comment' }, scope: 'comments' },
  'palette.open': { hotkey: 'Mod+K', meta: { name: 'Command palette' }, scope: 'global' },
})
```

Declarations without a `scope` inherit the provider's scope when mounted. Because [app-wide conflict checks](./custom-hotkeys#app-wide-conflict-detection) (`findConflicts` and `setCustomHotkey`) allow different named scopes to share keys while treating `'global'` and unscoped declarations as conflicting with everything, declare `scope` on any app hotkeys meant to reuse the same key.

## Set app-wide preferences

These settings apply to the whole app, whichever provider sets them, so set them on your root `HotkeysProvider`:

- **`:suspend-character-keys`** pauses document-level single-key shortcuts (`K`, `['G', 'H']`) for users who turn them off. `@suspend-character-keys-change` runs when `useSuspendCharacterKeys` changes it. See [Accessibility](./accessibility#let-users-turn-off-character-key-shortcuts).
- **`:hotkey-hint-mode`** decides when hints show. `@hotkey-hint-mode-change` runs when `useHotkeyHintMode` changes it. See [Hotkey Hints](./hotkey-hints#always-show-hints-or-turn-them-off). `provideHotkeysContext` takes the same options as refs or getters.

## Inspecting and managing scopes outside Vue

- Use the [Devtools](../../../devtools) to inspect active, suspended, allowed, and exclusive scopes live.
- Read live scope state inside Vue with `useHotkeyScopesState` or activate scopes for non-Vue overlays with `manager.activateScope`. See [Activate a scope](./hotkey-manager#activate-a-scope).
- `HotkeysProvider` and `provideHotkeysContext` require a component instance; hotkeys registered in a bare `effectScope` outside a component pass `scope` directly in their options.
- See the [Scopes example](../examples/scopes) for nested, `enabled`, and `exclusive` scopes working together.
