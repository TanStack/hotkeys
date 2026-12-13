---
name: solid-hotkeys
description: >-
  Use when adding or fixing keyboard shortcuts in a SolidJS app with
  @tanstack/solid-hotkeys: createHotkey and createHotkeys, accessor options and
  signal targets, HotkeysProvider defaults and dialog scopes, app hotkey
  primitives, recorders, held-key and hint primitives, or replacing onMount
  keydown listeners.
metadata:
  purpose: >-
    Solid bindings for TanStack Hotkeys: primitives, accessors, providers, and
    Solid-specific reactivity pitfalls to avoid.
  type: framework
  framework: solid
  library: '@tanstack/solid-hotkeys'
  library_version: '0.36.0'
sources:
  - src/createHotkey.ts
  - src/createHotkeys.ts
  - src/HotkeysProvider.tsx
  - src/appHotkeys.ts
  - TanStack/hotkeys:docs/framework/solid/quick-start.md
  - TanStack/hotkeys:docs/framework/solid/guides/hotkeys-provider-and-scopes.md
requires:
  - '@tanstack/hotkeys#hotkeys-core'
---

# TanStack Hotkeys in Solid

## API discovery

Find the public export in `node_modules/@tanstack/solid-hotkeys/dist/index.d.ts`. Read the declaration with its JSDoc. For registration see `createHotkey.d.ts`.

No provider is required for basic registration. Returned state (including recorder fields) is reactive accessors.

- **Registration:** `createHotkey`, `createHotkeys` (accept accessors for changing hotkeys, definitions, and options), `defineHotkey` (type-checks standalone items for `createHotkeys`).
- **Providers & context:** `<HotkeysProvider>` (`defaultOptions`, `scope`, `exclusive`, `enabled`, `suspendCharacterKeys`, `appHotkeys`), `useHotkeysContext`, `useDefaultHotkeysOptions`.
- **Display & layout:** `createFormatForDisplay`, `createFormatForAria`, `createKeyboardLayout` (prefer these primitives over the deprecated plain `formatForDisplay`/`formatForAria` exports in components).
- **App catalog & recording:** `useAppHotkeys`, `createAppHotkeyList`, `useCustomHotkeys`, `createHotkeyRecorder`.
- **Live inspection & key state:** `createHotkeyRegistrations`, `createHotkeyScopesState`, `createHotkeyHint`, `createKeyHold`, `createKeyLockState` (use for Caps/Num/Scroll Lock instead of `createKeyHold`), `createHeldKeys`, `createHeldKeyCodes`.

Follow `HotkeyOptions` to `@tanstack/hotkeys/dist/hotkey-manager.d.ts` for `ignoreInputs`. With pnpm, resolve core from the adapter. For binding and focus rules load `@tanstack/hotkeys#hotkeys-core`.

## Shortcut registration

This adapter targets Solid 2 (`solid-js` 2 with `@solidjs/web`): use two-function `createEffect`, `onSettled` instead of `onMount`, `<Context value>`, and lowercase HTML attributes such as `tabindex`. Solid 1 apps use `@tanstack/solid-hotkeys@0.25`.

Prefer calling the Solid primitives directly in the component that owns each action. Import everything (including core helpers like `defineAppHotkeys` and `matchesKeyboardEvent`) from `@tanstack/solid-hotkeys`.

```tsx
import { createHotkey } from '@tanstack/solid-hotkeys'
import { createSignal } from 'solid-js'

export function Editor() {
  const [isDirty, setIsDirty] = createSignal(false)
  const [panel, setPanel] = createSignal<HTMLDivElement | null>(null)

  createHotkey(
    'Mod+S',
    () => save(),
    () => ({ enabled: isDirty() }),
  )
  createHotkey(
    'Escape',
    () => closePanel(),
    () => ({ target: panel() }),
  )

  return <div ref={setPanel} tabindex={0} onInput={() => setIsDirty(true)} />
}
```

## Reactive options, element targets and providers

- **Pass reactive options as an accessor.** `{ enabled: isDirty() }` is read once during setup and never tracks signal changes. Pass `() => ({ enabled: isDirty() })`. Hotkeys and `createHotkeys` definitions also accept accessors.
- **Keep element targets in a signal.** A plain `let el` variable is `undefined` during setup and never tracked, so the hotkey waits and never registers. Use `const [el, setEl] = createSignal<HTMLElement | null>(null)` with `ref={setEl}` and `() => ({ target: el() })`.
- **Give removable elements their own component.** For an element inside `<Show>` or `<For>`, call `createHotkey` inside a component that renders that element so cleanup runs on removal. Do not call `createHotkey` inside a `ref` callback (Solid 2 runs it outside the component owner and throws).
- **Read props inside the callback.** Callbacks are not tracked; write `() => props.onClose()` rather than passing `props.onClose` directly.
- **Register dialog hotkeys in a child of `<HotkeysProvider>`.** Primitives read the nearest provider above their component, so a dialog rendering `<HotkeysProvider scope={...} exclusive>` must register `Escape` in a child component and give each dialog a unique scope such as `` `dialog-${createUniqueId()}` ``.
- **Wrap external `createHotkeys` items in `defineHotkey`.** `createHotkeys` checks inline definitions; wrap external items in `defineHotkey({ hotkey, callback, options })` so callback context and options stay type-checked.
- **UI libraries that call `preventDefault()`.** If using Ark UI, set `<HotkeysProvider defaultOptions={{ hotkey: { ignoreDefaultPrevented: true } }}>`. (Kobalte and Corvu handle `Escape` via automatic overlay detection.)
- **Tests and SSR platform.** Set `<HotkeysProvider defaultOptions={{ platform: 'mac' }}>` in tests (or `detectPlatform(userAgent)` in SSR layouts, since Solid keeps server-rendered labels after hydration).

## App hotkeys, guides and devtools

- App hotkeys, cheat sheets, command palettes, and user rebinding in Solid -> load `@tanstack/hotkeys#app-hotkeys` and read [App hotkeys in Solid](references/app-hotkeys.md).
- Guides -> `https://tanstack.com/hotkeys/latest/docs/framework/solid/guides/<page>.md` (`hotkeys`, `hotkeys-provider-and-scopes`, `app-hotkeys`, `choosing-valid-hotkeys`).
- Devtools -> `hotkeysDevtoolsPlugin()` from `@tanstack/solid-hotkeys-devtools` in `@tanstack/solid-devtools`.
