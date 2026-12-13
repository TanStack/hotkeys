---
name: svelte-hotkeys
description: >-
  Use when adding or fixing keyboard shortcuts in a Svelte 5 app with
  @tanstack/svelte-hotkeys: createHotkey and createHotkeys, getter options,
  createHotkeyAttachment for element hotkeys, HotkeysProvider and
  setHotkeysContext scopes, app hotkey getters, recorders, held-key and hint
  getters, or replacing svelte:window keydown handlers.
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

## API discovery

Find the public export in `node_modules/@tanstack/svelte-hotkeys/dist/index.d.ts`. Read the declaration with its JSDoc. For registration see `createHotkey.svelte.d.ts`.

No provider is required for basic registration. Reactive readers return objects with getters (do not destructure them).

- **Registration & attachments:** `createHotkey`, `createHotkeys` (document/window; accept getters), `createHotkeyAttachment`, `createHotkeysAttachment` (element-scoped `{@attach}` attachments), `defineHotkey` (type-checks standalone items for `createHotkeys` / `createHotkeysAttachment`).
- **Providers & context:** `<HotkeysProvider>` (`defaultOptions`, `scope`, `exclusive`, `enabled`, `suspendCharacterKeys`, `appHotkeys`), `setHotkeysContext(options)`, `getHotkeysContext`, `getDefaultHotkeysOptions`.
- **Display & layout:** `getFormatForDisplay`, `getFormatForAria`, `getKeyboardLayout` (prefer these over the deprecated plain `formatForDisplay`/`formatForAria` exports in components).
- **App catalog & recording:** `getAppHotkeys` (`.current`), `getAppHotkeyList` (`.current`), `getCustomHotkeys` (`.current` + actions), `createHotkeyRecorder`.
- **Live inspection & key state:** `getHotkeyRegistrations` (`.hotkeys`), `getHotkeyScopesState` (`.state`), `getHotkeyHint` (`.visible`), `getIsKeyHeld` (`.held`), `getKeyLockState` (`.value`; use for Caps/Num/Scroll Lock instead of `getIsKeyHeld`), `getHeldKeys` (`.keys`), `getHeldKeyCodesMap` (`.codes`).

Follow `HotkeyOptions` to `@tanstack/hotkeys/dist/hotkey-manager.d.ts` for `ignoreInputs`. With pnpm, resolve core from the adapter. For binding and focus rules load `@tanstack/hotkeys#hotkeys-core`.

## Shortcut registration

Prefer calling the Svelte 5 functions directly at the top level of the component's `<script>`. Import everything (including core helpers like `defineAppHotkeys` and `matchesKeyboardEvent`) from `@tanstack/svelte-hotkeys`.

```svelte
<script lang="ts">
  import {
    createHotkey,
    createHotkeyAttachment,
  } from '@tanstack/svelte-hotkeys'

  let isDirty = $state(false)

  createHotkey(
    'Mod+S',
    () => save(),
    () => ({ enabled: isDirty }),
  )
  const closeOnEscape = createHotkeyAttachment('Escape', () => closePanel())
</script>

<div tabindex="0" {@attach closeOnEscape} oninput={() => (isDirty = true)}>
  Panel
</div>
```

## Reactive options, attachments and context

- **Pass reactive options as a getter.** `{ enabled: isDirty }` reads once during initialization and never updates. Use `() => ({ enabled: isDirty })`. Hotkeys and `createHotkeys` definitions also accept getters.
- **Do not destructure returned reactive objects.** `const { held } = getIsKeyHeld('Shift')` copies the initial value once. Keep the object and read `shift.held`, `recorder.isRecording`, or `appHotkeys.current` where used.
- **Use attachments for element-scoped hotkeys.** The `target` option on `createHotkey` accepts only `document` or `window`; use `createHotkeyAttachment` / `createHotkeysAttachment` with `{@attach}` for DOM elements.
- **Call `setHotkeysContext` before creating hotkeys in the same component.** `setHotkeysContext` applies to the component itself, so hotkeys created before it land in the outer scope (which an exclusive context suspends). `setHotkeysContext` reads options once; use `<HotkeysProvider>` when `enabled` or `exclusive` change dynamically. Give every open dialog a unique scope name.
- **Wrap external `createHotkeys` items in `defineHotkey`.** `createHotkeys` checks inline array items; wrap external items in `defineHotkey({ hotkey, callback, options })` so callback context and options stay type-checked.
- **Read `$state` and props inside the callback.** Callbacks are not tracked at initialization.
- **UI libraries and overlays.** With Skeleton or Ark UI, set `ignoreDefaultPrevented: true` in `<HotkeysProvider defaultOptions={{ hotkey: { ignoreDefaultPrevented: true } }}>`. For Bits UI `Popover` (which renders without an ARIA role), guard global `Escape` with `enabled` or an `exclusive` scope.
- **Tests and SSR platform.** Pass `defaultOptions.platform` as `'mac'` in tests (or `detectPlatform(userAgent)` in SSR layouts) so hotkeys, labels, recorders, and app hotkey conflict checks share one platform.

## App hotkeys, guides and devtools

- App hotkeys, cheat sheets, command palettes, and user rebinding in Svelte -> load `@tanstack/hotkeys#app-hotkeys` and read [App hotkeys in Svelte](references/app-hotkeys.md).
- Guides -> `https://tanstack.com/hotkeys/latest/docs/framework/svelte/guides/<page>.md` (`hotkeys`, `hotkeys-provider-and-scopes`, `app-hotkeys`, `choosing-valid-hotkeys`).
- Devtools -> `hotkeysDevtoolsPlugin()` from `@tanstack/svelte-hotkeys-devtools` in `@tanstack/svelte-devtools`.
