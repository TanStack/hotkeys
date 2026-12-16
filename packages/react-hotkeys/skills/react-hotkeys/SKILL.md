---
name: react-hotkeys
description: >-
  For React keyboard shortcuts, keydown or keyup listeners, and shortcut labels
  in the UI or ARIA attributes. Includes command palettes and cheat sheets built
  from mounted registrations, button hints, dialog controls, held keys, and
  shortcut settings, recording, conflicts, saved bindings and rebinding.
metadata:
  purpose: >-
    React bindings for TanStack Hotkeys: hooks, providers, refs, and
    React-specific pitfalls to avoid.
  type: framework
  framework: react
  library: '@tanstack/react-hotkeys'
  library_version: '0.38.0'
sources:
  - src/useHotkey.ts
  - src/useHotkeys.ts
  - src/HotkeysProvider.tsx
  - src/AppHotkeysProvider.tsx
  - src/useAppHotkeys.ts
  - TanStack/hotkeys:packages/hotkeys/src/app-hotkeys.ts
  - TanStack/hotkeys:packages/hotkeys/src/hotkey-manager.ts
  - TanStack/hotkeys:packages/hotkeys/src/hotkey-recorder.ts
  - TanStack/hotkeys:packages/hotkeys/src/conflicts.ts
  - TanStack/hotkeys:packages/hotkeys/src/match.ts
  - TanStack/hotkeys:packages/hotkeys/src/format.ts
  - TanStack/hotkeys:docs/guides/inputs-and-browser-defaults.md
  - TanStack/hotkeys:docs/guides/key-matching-and-layouts.md
  - TanStack/hotkeys:docs/guides/ui-libraries-and-overlays.md
  - TanStack/hotkeys:docs/framework/react/guides/app-hotkeys.md
  - TanStack/hotkeys:docs/framework/react/guides/custom-hotkeys.md
  - TanStack/hotkeys:docs/framework/react/guides/custom-hotkey-recording.md
  - TanStack/hotkeys:docs/framework/react/guides/cheat-sheet-ui-helpers.md
  - TanStack/hotkeys:docs/framework/react/quick-start.md
  - TanStack/hotkeys:docs/framework/react/guides/hotkeys-provider-and-scopes.md
  - 'tests/skills/editor-shortcuts/**'
  - 'tests/skills/shortcut-settings/**'
requires: []
---

# TanStack Hotkeys in React

Use TanStack React Hotkeys for keyboard shortcuts and keydown or keyup handlers. For rebindable shortcuts, use the active binding for both registration and labels.

## API discovery

Find the public export in `node_modules/@tanstack/react-hotkeys/dist/index.d.ts`. Read the declaration with its JSDoc. For registration see `useHotkey.d.ts`.

- **Registration:** `useHotkey`, `useHotkeys`, `defineHotkey` for standalone array items.
- **Context:** `HotkeysProvider`, `AppHotkeysProvider`, `useHotkeysContext`, `useDefaultHotkeysOptions`.
- **Labels:** `useFormatForDisplay`, `useFormatForAria`.
- **Catalog and recording:** `useAppHotkeys`, `useAppHotkeyList`, `useCustomHotkeys`, `useHotkeyRecorder`. Read IDs, metadata and bindings from `item.appHotkey` on each `useAppHotkeyList()` row.
- **Live state:** `useHotkeyRegistrations`, `useHotkeyScopesState`, `useHotkeyHint`, `useHotkeyHints` (every hint showing now, for a list of next keys), `useKeyHold`, `useHeldKeys`, `useHeldKeyCodes`, `useKeyLockState` for lock keys.
- **App-wide preferences:** `useHotkeyHintMode` (`'off'`, `'matching'`, `'active'`, or `'all'`) and `useSuspendCharacterKeys`. Each returns `[value, setValue]`.

Follow `HotkeyOptions` to `@tanstack/hotkeys/dist/hotkey-manager.d.ts` for `ignoreInputs`. With pnpm, resolve core from the adapter.

## Register and display keyboard shortcuts

Import hooks and core helpers from `@tanstack/react-hotkeys`. Use `useHotkey` in the owning component. Basic registration needs no provider, effect or dependency array. Hooks read the latest callback and options.

- String `useHotkey('Mod+S', save)`
- Raw object (`RawHotkeyChord`) `useHotkey({ key: 'S', mod: true }, save)`
- Platform override `useHotkey({ default: 'Mod+Y', mac: 'Mod+Shift+Z' }, redo)`
- One action, two keys `useHotkey({ default: 'Space', alternates: ['K'] }, togglePlay)`
- Multiple actions `useHotkeys(definitions, commonOptions)`

Use the React formatters for platform-specific shortcut labels. Reuse the registered binding for the visible label and, when appropriate, `aria-keyshortcuts`.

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

For separate keycaps, map over the strings returned by `formatForDisplay(binding, { parts: true })`. If the app supplies a `layoutMap` for physical keys, pass it in the same options object.

## Keep defaults unless the shortcut needs an override

`Mod+K` works while typing. Keep native text undo and target Enter to the message field.

```ts no-check
useHotkey('Mod+K', openCommands)
useHotkey('Mod+Z', undo, { ignoreInputs: true })
useHotkey('Enter', send, { target: messageRef })
```

<!-- shared-guidance:start -->

Keep native typing and button activation. For focused controls, sequences and browser actions, read [Input handling and browser defaults](references/inputs-and-browser-defaults.md).

## Choosing and displaying shortcuts

Use `hotkey(...)` for reusable typed constants. Register sequences as arrays of steps. Overlapping prefixes can fire both actions. Validate user strings with `validateHotkey`.

- `Mod` means Command on macOS and Control elsewhere. Use `?` for Shift+/ and `Mod+?` for Mod+Shift+/. Both `Shift+/` and `Shift+?` are invalid. `Shift+A` follows the letter (`event.key`). Reserve `Shift+[KeyA]` for a required physical position (`event.code`). For layouts, reserved keys and alternates, read [Choosing valid hotkeys](references/choosing-hotkeys.md).
- For global character shortcuts, check whether users can disable or remap them. Flag missing WCAG 2.1.4 controls and suggest `suspendCharacterKeys` or remapping. Keep new settings UI within scope. For labels, keycaps and ARIA, read [Display and accessibility](references/display-and-accessibility.md).

## Activation and testing

- Keep a shortcut registered only while its action exists. Use `enabled` for temporary changes, `target` for focus and a scope to switch a group together. Named scopes can still handle Escape in unrelated ARIA dialogs. For nested dialogs, unique scopes and focus loss, read [Scopes and overlays](references/scopes-and-overlays.md).
- Chords repeat by default. Use `requireReset: true` for one toggle per press. For release events, platform checks and sequence timers, read [Testing hotkeys](references/testing.md).

## Command palettes, cheat sheets and rebinding

- Build a live palette from mounted registrations. For settings that include closed pages, use `defineAppHotkeys` with stable IDs and register the whole action object. See [Provider setup and examples](references/app-hotkeys.md).
- Replace saved overrides on each change so resets persist. For suspended commands, alternates and persistence, read [Catalogs and mounted commands](references/catalog.md).
- Forward the recorder context when checking and saving bindings. For validation, conflicts and retry, read [Recording a shortcut](references/recording.md).

<!-- shared-guidance:end -->

## Element refs, dialog scopes and event handling

- Pass a typed ref object as `target`. Its `.current` is null on first render. If a child mounts the element later without rerendering the owner, use callback-ref state and pass the element as `target`.
- A hook sees providers above its component. For stacked dialogs, wrap each body in `<HotkeysProvider scope={useId()} exclusive>` and register its shortcuts in the child. Call `useId` unconditionally. Register the toggle inside too if it should close the dialog.
- In React handlers pass `event.nativeEvent` to `matchesKeyboardEvent`. For UI libraries that call `preventDefault()` while bubbling, use `defaultOptions={{ hotkey: { ignoreDefaultPrevented: true } }}` on the provider. `afterDelegatedHandlers` is set by the React adapter.

## Server rendering, migration and devtools

- In Server Components use `AppHotkeysProvider` for a catalog. Hooks and callbacks require a client component. Set `defaultOptions.platform` consistently for SSR, hydration and tests.
- When migrating from `react-hotkeys-hook`, remove the old registration. The hooks have different signatures and TanStack prevents browser defaults on matches.
- For devtools use `hotkeysDevtoolsPlugin()` from `@tanstack/react-hotkeys-devtools`.
