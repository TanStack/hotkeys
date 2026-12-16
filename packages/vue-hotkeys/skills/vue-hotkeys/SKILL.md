---
name: vue-hotkeys
description: >-
  For Vue features that respond to key presses or show keyboard shortcuts in the UI or ARIA attributes,
  including command palettes, shortcut hints on buttons, dialog controls,
  held keys, and rebinding. Use this skill when considering adding event listeners for keydown or keyup.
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

Use TanStack Vue Hotkeys for keyboard shortcuts and keydown or keyup handlers. If users can rebind shortcuts, read the active binding from the app catalog for both registration and labels.

## API discovery

Find the public export in `node_modules/@tanstack/vue-hotkeys/dist/index.d.ts`. Read the declaration with its JSDoc. For registration see `useHotkey.d.ts`.

No provider is required for basic registration.

- **Registration:** `useHotkey`, `useHotkeys` (accept refs or getters for changing hotkeys, definitions, and options), `defineHotkeyEntry` (type-checks standalone items for `useHotkeys`).
- **Providers & context:** `<HotkeysProvider>` (`defaultOptions`, `scope`, `exclusive`, `enabled`, `suspendCharacterKeys`, `hotkeyHintMode`, `appHotkeys`, emits `custom-hotkeys-change`), `provideHotkeysContext(options)`, `useHotkeysContext`, `useDefaultHotkeysOptions`.
- **Labels:** `useFormatForDisplay`, `useFormatForAria`.
- **App catalog & recording:** `useAppHotkeys`, `useAppHotkeyList`, `useCustomHotkeys`, `useHotkeyRecorder`.
- **Live inspection & key state:** `useHotkeyRegistrations`, `useHotkeyScopesState`, `useHotkeyHint`, `useHotkeyHints` (every hint showing now, for a list of next keys), `useKeyHold`, `useKeyLockState` (use for Caps/Num/Scroll Lock instead of `useKeyHold`), `useHeldKeys`, `useHeldKeyCodes`.
- **App-wide preferences:** `useHotkeyHintMode` (`'off'`, `'matching'`, `'active'`, or `'all'`) and `useSuspendCharacterKeys`. Each returns a writable ref.

Follow `HotkeyOptions` to `@tanstack/hotkeys/dist/hotkey-manager.d.ts` for `ignoreInputs`. With pnpm, resolve core from the adapter. For binding and focus rules load `@tanstack/hotkeys#hotkeys-core`.

## Register and Display keyboard shortcuts

Call composables synchronously in setup.

- String `useHotkey('Mod+S', save)`
- Raw object (`RawHotkeyChord`) `useHotkey({ key: 'S', mod: true }, save)`
- Platform override `useHotkey({ default: 'Mod+Y', mac: 'Mod+Shift+Z' }, redo)`
- One action, two keys `useHotkey({ default: 'Space', alternates: ['K'] }, togglePlay)`
- Multiple actions `useHotkeys(definitions, commonOptions)`

Reuse the registered binding for the visible label and, when appropriate, `aria-keyshortcuts`.

```vue
<script setup lang="ts">
import {
  useFormatForAria,
  useFormatForDisplay,
  useHotkey,
  type HotkeyChord,
} from '@tanstack/vue-hotkeys'

const props = defineProps<{ save: () => void }>()
const binding: HotkeyChord = 'Mod+S'
const formatForDisplay = useFormatForDisplay()
const formatForAria = useFormatForAria()
useHotkey(binding, () => props.save())
</script>

<template>
  <button
    type="button"
    @click="props.save()"
    :aria-keyshortcuts="formatForAria(binding)"
  >
    Save <kbd>{{ formatForDisplay(binding) }}</kbd>
  </button>
</template>
```

For separate keycaps, render each part of `formatForDisplay(binding, { parts: true })` in a `<kbd>`. Include `layoutMap` for physical keys if supplied.

## Keep defaults unless the shortcut needs an override

`Mod+K` works while typing. Keep native text undo and target Enter to the message field.

```ts no-check
useHotkey('Mod+K', openCommands)
useHotkey('Mod+Z', undo, { ignoreInputs: true })
useHotkey('Enter', send, { target: messageRef })
```

For focus rules and overrides, read `references/inputs-and-browser-defaults.md` in `@tanstack/hotkeys#hotkeys-core`.

## Reactive options, element targets and providers

- **Pass the ref, not `.value`.** `{ enabled: isDirty.value }` reads once in `setup` and never updates; `{ target: panel.value }` is `null` in `setup` so it never registers. Pass `isDirty` and `panel` directly. `enabled` and `target` accept refs or getters; for other reactive options, pass a getter for the options object (`() => ({ ... })`).
- **Component template refs need a single static root element.** `useTemplateRef<InstanceType<typeof Panel>>('panel')` (Vue 3.5+) resolves to the component's root element when set. Multi-root fragments, text roots, or roots swapped later by `v-if` are not followed; put the ref on a DOM element instead.
- **Register dialog hotkeys in a child of the provider.** `<HotkeysProvider>` in a component's template or `provideHotkeysContext` in its `setup` applies only to descendant components. Register the dialog's hotkeys in a child component with a unique per-instance scope name (such as `` `dialog-${useId()}` `` on Vue 3.5+).
- **Destructure `useHotkeyRecorder` for templates.** Vue templates unwrap only top-level refs, so `v-if="recorder.isRecording"` is always truthy. Destructure `const { isRecording, startRecording } = useHotkeyRecorder(...)`.
- **Wrap external `useHotkeys` items in `defineHotkeyEntry`.** `useHotkeys` checks inline array items; wrap external items in `defineHotkeyEntry({ hotkey, callback, options })` so callback context and options stay type-checked.
- **Read refs and props inside the callback.** Callbacks are not tracked during `setup`.
- **UI libraries and editors that call `preventDefault()`.** With Ark UI, Tiptap, ProseMirror, CodeMirror, or PrimeVue menus/selects/pickers, pass `ignoreDefaultPrevented: true` in `defaultOptions.hotkey` on `<HotkeysProvider>` or `provideHotkeysContext`.
- **Tests and SSR platform.** Set `defaultOptions.platform` to `'mac'` in tests (or `detectPlatform(userAgent)` in SSR layouts) so hotkeys, labels, recorders, and app hotkey conflict checks share one platform.

## App hotkeys and devtools

- App hotkeys, cheat sheets, command palettes, and user rebinding in Vue -> load `@tanstack/hotkeys#app-hotkeys` and read [App hotkeys in Vue](references/app-hotkeys.md).
- Devtools -> `HotkeysDevtoolsPanel` from `@tanstack/vue-hotkeys-devtools`.
