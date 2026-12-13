---
name: react-hotkeys
description: >-
  Use when a React feature needs keyboard shortcuts, key labels, focused
  controls, dialogs, held keys or shortcut preferences. If
  @tanstack/react-hotkeys is installed, use its hooks before writing a window
  or document keydown listener, even when the ticket omits the library. Also
  covers migration from react-hotkeys-hook.
metadata:
  purpose: >-
    React bindings for TanStack Hotkeys: hooks, providers, refs, and
    React-specific pitfalls to avoid.
  type: framework
  framework: react
  library: '@tanstack/react-hotkeys'
  library_version: '0.37.0'
sources:
  - src/useHotkey.ts
  - src/useHotkeys.ts
  - src/HotkeysProvider.tsx
  - src/AppHotkeysProvider.tsx
  - src/useAppHotkeys.ts
  - TanStack/hotkeys:docs/framework/react/quick-start.md
  - TanStack/hotkeys:docs/framework/react/guides/hotkeys-provider-and-scopes.md
  - 'tests/skills/editor-shortcuts/**'
  - 'tests/skills/shortcut-settings/**'
requires:
  - '@tanstack/hotkeys#hotkeys-core'
---

# TanStack Hotkeys in React

## API discovery

Find the public export in `node_modules/@tanstack/react-hotkeys/dist/index.d.ts`. Read the declaration with its JSDoc. For registration see `useHotkey.d.ts`.

- **Registration:** `useHotkey`, `useHotkeys`, `defineHotkey` for standalone array items.
- **Context:** `HotkeysProvider`, `AppHotkeysProvider`, `useHotkeysContext`, `useDefaultHotkeysOptions`.
- **Labels and layout:** `useFormatForDisplay`, `useFormatForAria`, `useKeyboardLayout`.
- **Catalog and recording:** `useAppHotkeys`, `useAppHotkeyList`, `useCustomHotkeys`, `useHotkeyRecorder`. Read IDs, metadata and bindings from `item.appHotkey` on each `useAppHotkeyList()` row. For settings, palettes and cheat sheets load `@tanstack/hotkeys#app-hotkeys` and read [App hotkeys in React](references/app-hotkeys.md).
- **Live state:** `useHotkeyRegistrations`, `useHotkeyScopesState`, `useHotkeyHint`, `useKeyHold`, `useHeldKeys`, `useHeldKeyCodes`, `useKeyLockState` for lock keys.

Follow `HotkeyOptions` to `@tanstack/hotkeys/dist/hotkey-manager.d.ts` for `ignoreInputs`. With pnpm, resolve core from the adapter. For binding and focus rules load `@tanstack/hotkeys#hotkeys-core`.

## Register and Display keyboard shortcuts

Import hooks and core helpers from `@tanstack/react-hotkeys`. Use `useHotkey` in the owning component. Basic registration needs no provider, effect or dependency array. Hooks read the latest callback and options.

Use the React formatters for shortcut labels so they follow the provider's platform and the user's keyboard layout. Reuse the registered binding for the visible label and, when appropriate, `aria-keyshortcuts`.

```tsx
import {
  useFormatForAria,
  useFormatForDisplay,
  useHotkey,
  type HotkeyChord,
} from '@tanstack/react-hotkeys'

const binding: HotkeyChord = 'Mod+S'

export function SaveButton({ save }: { save: () => void }) {
  const formatForDisplay = useFormatForDisplay()
  const formatForAria = useFormatForAria()
  useHotkey(binding, save)

  return (
    <button
      type="button"
      onClick={save}
      aria-keyshortcuts={formatForAria(binding)}
    >
      Save <kbd>{formatForDisplay(binding)}</kbd>
    </button>
  )
}
```

For separate physical keycaps, map over the strings returned by `formatForDisplay(binding, { layoutMap, parts: true })`. Use the app's `layoutMap` if supplied. `useKeyboardLayout()` exposes the detected layout when available.

## Element refs, dialog scopes and event handling

- Pass a typed ref object as `target`. Its `.current` is null on first render. If a child mounts the element later without rerendering the owner, use callback-ref state and pass the element as `target`.
- A hook sees providers above its component. For stacked dialogs, wrap each body in `<HotkeysProvider scope={useId()} exclusive>` and register its shortcuts in the child. Call `useId` unconditionally. Register the toggle inside too if it should close the dialog.
- In React handlers pass `event.nativeEvent` to `matchesKeyboardEvent`. For UI libraries that call `preventDefault()` while bubbling, use `defaultOptions={{ hotkey: { ignoreDefaultPrevented: true } }}` on the provider. `afterDelegatedHandlers` is set by the React adapter.

## Server rendering, migration and devtools

- In Server Components use `AppHotkeysProvider` for a catalog. Hooks and callbacks require a client component. Set `defaultOptions.platform` consistently for SSR, hydration and tests.
- When migrating from `react-hotkeys-hook`, remove the old registration. The hooks have different signatures and TanStack prevents browser defaults on matches.
- For devtools use `hotkeysDevtoolsPlugin()` from `@tanstack/react-hotkeys-devtools`.
