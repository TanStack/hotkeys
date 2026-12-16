---
name: solid-hotkeys
description: >-
  For Solid features that respond to key presses or show keyboard shortcuts in the UI or ARIA attributes,
  including command palettes, shortcut hints on buttons, dialog controls,
  held keys, and rebinding. Use this skill when considering adding event listeners for keydown or keyup.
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

Use TanStack Solid Hotkeys for keyboard shortcuts and keydown or keyup handlers. If users can rebind shortcuts, read the active binding from the app catalog for both registration and labels.

## API discovery

Find the public export in `node_modules/@tanstack/solid-hotkeys/dist/index.d.ts`. Read the declaration with its JSDoc. For registration see `createHotkey.d.ts`.

No provider is required for basic registration. Returned state (including recorder fields) is reactive accessors.

- **Registration:** `createHotkey`, `createHotkeys` (accept accessors for changing hotkeys, definitions, and options), `defineHotkeyEntry` (type-checks standalone items for `createHotkeys`).
- **Providers & context:** `<HotkeysProvider>` (`defaultOptions`, `scope`, `exclusive`, `enabled`, `suspendCharacterKeys`, `hotkeyHintMode`, `appHotkeys`), `useHotkeysContext`, `useDefaultHotkeysOptions`.
- **Labels:** `createFormatForDisplay`, `createFormatForAria`.
- **App catalog & recording:** `useAppHotkeys`, `createAppHotkeyList`, `useCustomHotkeys`, `createHotkeyRecorder`.
- **Live inspection & key state:** `createHotkeyRegistrations`, `createHotkeyScopesState`, `createHotkeyHint`, `createHotkeyHints` (every hint showing now, for a list of next keys), `createKeyHold`, `createKeyLockState` (use for Caps/Num/Scroll Lock instead of `createKeyHold`), `createHeldKeys`, `createHeldKeyCodes`.
- **App-wide preferences:** `createHotkeyHintMode` (`'off'`, `'matching'`, `'active'`, or `'all'`) and `createSuspendCharacterKeys`. Each returns `[accessor, setValue]`.

Follow `HotkeyOptions` to `@tanstack/hotkeys/dist/hotkey-manager.d.ts` for `ignoreInputs`. With pnpm, resolve core from the adapter. For binding and focus rules load `@tanstack/hotkeys#hotkeys-core`.

## Register and Display keyboard shortcuts

This adapter targets Solid 2 (`solid-js` 2 with `@solidjs/web`): use two-function `createEffect`, `onSettled` instead of `onMount`, `<Context value>`, and lowercase HTML attributes such as `tabindex`. Solid 1 apps use `@tanstack/solid-hotkeys@0.25`.

Call the primitives in the component that owns the action.

- String `createHotkey('Mod+S', save)`
- Raw object (`RawHotkeyChord`) `createHotkey({ key: 'S', mod: true }, save)`
- Platform override `createHotkey({ default: 'Mod+Y', mac: 'Mod+Shift+Z' }, redo)`
- One action, two keys `createHotkey({ default: 'Space', alternates: ['K'] }, togglePlay)`
- Multiple actions `createHotkeys(definitions, commonOptions)`

Reuse the registered binding for the visible label and, when appropriate, `aria-keyshortcuts`.

```tsx
import {
  createFormatForAria,
  createFormatForDisplay,
  createHotkey,
  type HotkeyChord,
} from '@tanstack/solid-hotkeys'

const binding: HotkeyChord = 'Mod+S'

export function SaveButton(props: { save: () => void }) {
  const formatForDisplay = createFormatForDisplay()
  const formatForAria = createFormatForAria()
  createHotkey(binding, () => props.save())

  return (
    <button
      type="button"
      onClick={() => props.save()}
      aria-keyshortcuts={formatForAria(binding)}
    >
      Save <kbd>{formatForDisplay(binding)}</kbd>
    </button>
  )
}
```

For separate keycaps, render each part of `formatForDisplay(binding, { parts: true })` in a `<kbd>`. Include `layoutMap` for physical keys if supplied.

## Keep defaults unless the shortcut needs an override

`Mod+K` works while typing. Keep native text undo and target Enter to the message field.

```ts no-check
createHotkey('Mod+K', openCommands)
createHotkey('Mod+Z', undo, { ignoreInputs: true })
createHotkey('Enter', send, () => ({ target: messageRef() }))
```

For focus rules and overrides, read `references/inputs-and-browser-defaults.md` in `@tanstack/hotkeys#hotkeys-core`.

## Reactive options, element targets and providers

- **Pass reactive options as an accessor.** `{ enabled: isDirty() }` is read once during setup and never tracks signal changes. Pass `() => ({ enabled: isDirty() })`. Hotkeys and `createHotkeys` definitions also accept accessors.
- **Keep element targets in a signal.** A plain `let el` variable is `undefined` during setup and never tracked, so the hotkey waits and never registers. Use `const [el, setEl] = createSignal<HTMLElement | null>(null)` with `ref={setEl}` and `() => ({ target: el() })`.
- **Give removable elements their own component.** For an element inside `<Show>` or `<For>`, call `createHotkey` inside a component that renders that element so cleanup runs on removal. Do not call `createHotkey` inside a `ref` callback (Solid 2 runs it outside the component owner and throws).
- **Read props inside the callback.** Callbacks are not tracked; write `() => props.onClose()` rather than passing `props.onClose` directly.
- **Register dialog hotkeys in a child of `<HotkeysProvider>`.** Primitives read the nearest provider above their component, so a dialog rendering `<HotkeysProvider scope={...} exclusive>` must register `Escape` in a child component and give each dialog a unique scope such as `` `dialog-${createUniqueId()}` ``.
- **Wrap external `createHotkeys` items in `defineHotkeyEntry`.** `createHotkeys` checks inline definitions; wrap external items in `defineHotkeyEntry({ hotkey, callback, options })` so callback context and options stay type-checked.
- **UI libraries that call `preventDefault()`.** If using Ark UI, set `<HotkeysProvider defaultOptions={{ hotkey: { ignoreDefaultPrevented: true } }}>`. (Kobalte and Corvu handle `Escape` via automatic overlay detection.)
- **Tests and SSR platform.** Set `<HotkeysProvider defaultOptions={{ platform: 'mac' }}>` in tests (or `detectPlatform(userAgent)` in SSR layouts, since Solid keeps server-rendered labels after hydration).

## App hotkeys and devtools

- App hotkeys, cheat sheets, command palettes, and user rebinding in Solid -> load `@tanstack/hotkeys#app-hotkeys` and read [App hotkeys in Solid](references/app-hotkeys.md).
- Devtools -> `hotkeysDevtoolsPlugin()` from `@tanstack/solid-hotkeys-devtools` in `@tanstack/solid-devtools`.
