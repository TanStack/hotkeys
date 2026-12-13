---
name: vue-hotkeys
description: >-
  Use when adding or fixing keyboard shortcuts in a Vue 3 app with
  @tanstack/vue-hotkeys: useHotkey and useHotkeys composables, refs and getters
  as options, template-ref targets, HotkeysProvider and provideHotkeysContext
  scopes, app hotkey composables, recorders, held-key and hint composables, or
  replacing @keydown handlers and window keydown listeners.
metadata:
  purpose: >-
    Vue bindings for TanStack Hotkeys: composables, reactive options, providers,
    and Vue-specific reactivity pitfalls to avoid.
  type: framework
  framework: vue
  library: '@tanstack/vue-hotkeys'
  library_version: '0.35.0'
sources:
  - src/useHotkey.ts
  - src/useHotkeys.ts
  - src/HotkeysProvider.tsx
  - src/HotkeysProviderContext.ts
  - src/useAppHotkeys.ts
  - src/useHotkeyRecorder.ts
  - TanStack/hotkeys:docs/framework/vue/quick-start.md
  - TanStack/hotkeys:docs/framework/vue/guides/hotkeys-provider-and-scopes.md
requires:
  - '@tanstack/hotkeys#hotkeys-core'
---

# TanStack Hotkeys in Vue

## API discovery

Find the public export in `node_modules/@tanstack/vue-hotkeys/dist/index.d.ts`. Read the declaration with its JSDoc. For registration see `useHotkey.d.ts`.

No provider is required for basic registration.

- **Registration:** `useHotkey`, `useHotkeys` (accept refs or getters for changing hotkeys, definitions, and options), `defineHotkey` (type-checks standalone items for `useHotkeys`).
- **Providers & context:** `<HotkeysProvider>` (`defaultOptions`, `scope`, `exclusive`, `enabled`, `suspendCharacterKeys`, `appHotkeys`, emits `custom-hotkeys-change`), `provideHotkeysContext(options)`, `useHotkeysContext`, `useDefaultHotkeysOptions`.
- **Display & layout:** `useFormatForDisplay`, `useFormatForAria`, `useKeyboardLayout` (prefer these composables over the deprecated plain `formatForDisplay`/`formatForAria` exports in components).
- **App catalog & recording:** `useAppHotkeys`, `useAppHotkeyList`, `useCustomHotkeys`, `useHotkeyRecorder`.
- **Live inspection & key state:** `useHotkeyRegistrations`, `useHotkeyScopesState`, `useHotkeyHint`, `useKeyHold`, `useKeyLockState` (use for Caps/Num/Scroll Lock instead of `useKeyHold`), `useHeldKeys`, `useHeldKeyCodes`.

Follow `HotkeyOptions` to `@tanstack/hotkeys/dist/hotkey-manager.d.ts` for `ignoreInputs`. With pnpm, resolve core from the adapter. For binding and focus rules load `@tanstack/hotkeys#hotkeys-core`.

## Shortcut registration

Prefer calling the Vue composables synchronously in `setup` inside the component that owns each action. Import everything (including core helpers like `defineAppHotkeys` and `matchesKeyboardEvent`) from `@tanstack/vue-hotkeys`.

```vue
<script setup lang="ts">
import { useFormatForDisplay, useHotkey } from '@tanstack/vue-hotkeys'
import { ref } from 'vue'

const isDirty = ref(false)
const panel = ref<HTMLDivElement | null>(null)

useHotkey('Mod+S', () => save(), { enabled: isDirty })
useHotkey('Escape', () => closePanel(), { target: panel })
const formatForDisplay = useFormatForDisplay()
</script>

<template>
  <div ref="panel" tabindex="0" @input="isDirty = true">
    Save <kbd>{{ formatForDisplay('Mod+S') }}</kbd>
  </div>
</template>
```

## Reactive options, element targets and providers

- **Pass the ref, not `.value`.** `{ enabled: isDirty.value }` reads once in `setup` and never updates; `{ target: panel.value }` is `null` in `setup` so it never registers. Pass `isDirty` and `panel` directly. `enabled` and `target` accept refs or getters; for other reactive options, pass a getter for the options object (`() => ({ ... })`).
- **Component template refs need a single static root element.** `useTemplateRef<InstanceType<typeof Panel>>('panel')` (Vue 3.5+) resolves to the component's root element when set. Multi-root fragments, text roots, or roots swapped later by `v-if` are not followed; put the ref on a DOM element instead.
- **Register dialog hotkeys in a child of the provider.** `<HotkeysProvider>` in a component's template or `provideHotkeysContext` in its `setup` applies only to descendant components. Register the dialog's hotkeys in a child component with a unique per-instance scope name (such as `` `dialog-${useId()}` `` on Vue 3.5+).
- **Destructure `useHotkeyRecorder` for templates.** Vue templates unwrap only top-level refs, so `v-if="recorder.isRecording"` is always truthy. Destructure `const { isRecording, startRecording } = useHotkeyRecorder(...)`.
- **Wrap external `useHotkeys` items in `defineHotkey`.** `useHotkeys` checks inline array items; wrap external items in `defineHotkey({ hotkey, callback, options })` so callback context and options stay type-checked.
- **Read refs and props inside the callback.** Callbacks are not tracked during `setup`.
- **UI libraries and editors that call `preventDefault()`.** With Ark UI, Tiptap, ProseMirror, CodeMirror, or PrimeVue menus/selects/pickers, pass `ignoreDefaultPrevented: true` in `defaultOptions.hotkey` on `<HotkeysProvider>` or `provideHotkeysContext`.
- **Tests and SSR platform.** Set `defaultOptions.platform` to `'mac'` in tests (or `detectPlatform(userAgent)` in SSR layouts) so hotkeys, labels, recorders, and app hotkey conflict checks share one platform.

## App hotkeys, guides and devtools

- App hotkeys, cheat sheets, command palettes, and user rebinding in Vue -> load `@tanstack/hotkeys#app-hotkeys` and read [App hotkeys in Vue](references/app-hotkeys.md).
- Guides -> `https://tanstack.com/hotkeys/latest/docs/framework/vue/guides/<page>.md` (`hotkeys`, `hotkeys-provider-and-scopes`, `app-hotkeys`, `choosing-valid-hotkeys`).
- Devtools -> `HotkeysDevtoolsPanel` from `@tanstack/vue-hotkeys-devtools`.
