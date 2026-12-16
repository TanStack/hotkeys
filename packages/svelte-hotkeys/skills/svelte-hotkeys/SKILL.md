---
name: svelte-hotkeys
description: >-
  For Svelte features that respond to key presses or show keyboard shortcuts in the UI or ARIA attributes,
  including command palettes, shortcut hints on buttons, dialog controls,
  held keys, and rebinding. Use this skill when considering adding event listeners for keydown or keyup.
metadata:
  purpose: >-
    Svelte 5 bindings for TanStack Hotkeys: getters, attachments, providers, and
    Svelte-specific reactivity pitfalls to avoid.
  type: framework
  framework: svelte
  library: '@tanstack/svelte-hotkeys'
  library_version: '0.35.0'
sources:
  - src/createHotkey.svelte.ts
  - src/createHotkeys.svelte.ts
  - src/HotkeysCtx.ts
  - src/HotkeysProvider.svelte
  - src/getAppHotkeys.svelte.ts
  - src/createHotkeyRecorder.svelte.ts
  - TanStack/hotkeys:docs/framework/svelte/quick-start.md
  - TanStack/hotkeys:docs/framework/svelte/guides/hotkeys-provider-and-scopes.md
requires:
  - '@tanstack/hotkeys#hotkeys-core'
---

# TanStack Hotkeys in Svelte

Use TanStack Svelte Hotkeys for keyboard shortcuts and keydown or keyup handlers. If users can rebind shortcuts, read the active binding from the app catalog for both registration and labels.

## API discovery

Find the public export in `node_modules/@tanstack/svelte-hotkeys/dist/index.d.ts`. Read the declaration with its JSDoc. For registration see `createHotkey.svelte.d.ts`.

No provider is required for basic registration. Reactive readers return objects with getters (do not destructure them).

- **Registration & attachments:** `createHotkey`, `createHotkeys` (document/window; accept getters), `createHotkeyAttachment`, `createHotkeysAttachment` (element-scoped `{@attach}` attachments), `defineHotkeyEntry` (type-checks standalone items for `createHotkeys` / `createHotkeysAttachment`).
- **Providers & context:** `<HotkeysProvider>` (`defaultOptions`, `scope`, `exclusive`, `enabled`, `suspendCharacterKeys`, `hotkeyHintMode`, `appHotkeys`), `setHotkeysContext(options)`, `getHotkeysContext`, `getDefaultHotkeysOptions`.
- **Labels:** `getFormatForDisplay`, `getFormatForAria`.
- **App catalog & recording:** `getAppHotkeys` (`.current`), `getAppHotkeyList` (`.current`), `getCustomHotkeys` (`.current` + actions), `createHotkeyRecorder`.
- **Live inspection & key state:** `getHotkeyRegistrations` (`.hotkeys`), `getHotkeyScopesState` (`.state`), `getHotkeyHint` (`.visible`), `getHotkeyHints` (`.hotkeys`: every hint showing now, for a list of next keys), `getIsKeyHeld` (`.held`), `getKeyLockState` (`.value`; use for Caps/Num/Scroll Lock instead of `getIsKeyHeld`), `getHeldKeys` (`.keys`), `getHeldKeyCodesMap` (`.codes`).
- **App-wide preferences:** `getHotkeyHintMode` (`'off'`, `'matching'`, `'active'`, or `'all'`) and `getSuspendCharacterKeys`. Assign `.value` to change one.

Follow `HotkeyOptions` to `@tanstack/hotkeys/dist/hotkey-manager.d.ts` for `ignoreInputs`. With pnpm, resolve core from the adapter. For binding and focus rules load `@tanstack/hotkeys#hotkeys-core`.

## Register and Display keyboard shortcuts

Call these functions at the top level of a Svelte 5 component.

- String `createHotkey('Mod+S', save)`
- Raw object (`RawHotkeyChord`) `createHotkey({ key: 'S', mod: true }, save)`
- Platform override `createHotkey({ default: 'Mod+Y', mac: 'Mod+Shift+Z' }, redo)`
- One action, two keys `createHotkey({ default: 'Space', alternates: ['K'] }, togglePlay)`
- Multiple actions `createHotkeys(definitions, commonOptions)`

Reuse the registered binding for the visible label and, when appropriate, `aria-keyshortcuts`.

```svelte
<script lang="ts">
  import {
    createHotkey,
    getFormatForAria,
    getFormatForDisplay,
    type HotkeyChord,
  } from '@tanstack/svelte-hotkeys'

  let { save }: { save: () => void } = $props()
  const binding: HotkeyChord = 'Mod+S'
  const formatForDisplay = getFormatForDisplay()
  const formatForAria = getFormatForAria()
  createHotkey(binding, () => save())
</script>

<button type="button" onclick={save} aria-keyshortcuts={formatForAria(binding)}>
  Save <kbd>{formatForDisplay(binding)}</kbd>
</button>
```

For separate keycaps, render each part of `formatForDisplay(binding, { parts: true })` in a `<kbd>`. Include `layoutMap` for physical keys if supplied.

## Keep defaults unless the shortcut needs an override

`Mod+K` works while typing. Keep native text undo and target Enter to the message field. Apply `{@attach sendOnEnter}` to that textarea.

```ts no-check
createHotkey('Mod+K', openCommands)
createHotkey('Mod+Z', undo, { ignoreInputs: true })
const sendOnEnter = createHotkeyAttachment('Enter', send)
```

For focus rules and overrides, read `references/inputs-and-browser-defaults.md` in `@tanstack/hotkeys#hotkeys-core`.

## Reactive options, attachments and context

- **Pass reactive options as a getter.** `{ enabled: isDirty }` reads once during initialization and never updates. Use `() => ({ enabled: isDirty })`. Hotkeys and `createHotkeys` definitions also accept getters.
- **Do not destructure returned reactive objects.** `const { held } = getIsKeyHeld('Shift')` copies the initial value once. Keep the object and read `shift.held`, `recorder.isRecording`, or `appHotkeys.current` where used.
- **Use attachments for element-scoped hotkeys.** The `target` option on `createHotkey` accepts only `document` or `window`; use `createHotkeyAttachment` / `createHotkeysAttachment` with `{@attach}` for DOM elements.
- **Call `setHotkeysContext` before creating hotkeys in the same component.** `setHotkeysContext` applies to the component itself, so hotkeys created before it land in the outer scope (which an exclusive context suspends). `setHotkeysContext` reads options once; use `<HotkeysProvider>` when `enabled` or `exclusive` change dynamically. Give every open dialog a unique scope name.
- **Wrap external `createHotkeys` items in `defineHotkeyEntry`.** `createHotkeys` checks inline array items; wrap external items in `defineHotkeyEntry({ hotkey, callback, options })` so callback context and options stay type-checked.
- **Read `$state` and props inside the callback.** Callbacks are not tracked at initialization.
- **UI libraries and overlays.** With Skeleton or Ark UI, set `ignoreDefaultPrevented: true` in `<HotkeysProvider defaultOptions={{ hotkey: { ignoreDefaultPrevented: true } }}>`. For Bits UI `Popover` (which renders without an ARIA role), guard global `Escape` with `enabled` or an `exclusive` scope.
- **Tests and SSR platform.** Pass `defaultOptions.platform` as `'mac'` in tests (or `detectPlatform(userAgent)` in SSR layouts) so hotkeys, labels, recorders, and app hotkey conflict checks share one platform.

## App hotkeys and devtools

- App hotkeys, cheat sheets, command palettes, and user rebinding in Svelte -> load `@tanstack/hotkeys#app-hotkeys` and read [App hotkeys in Svelte](references/app-hotkeys.md).
- Devtools -> `hotkeysDevtoolsPlugin()` from `@tanstack/svelte-hotkeys-devtools` in `@tanstack/svelte-devtools`.
