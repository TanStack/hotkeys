---
name: octane-hotkeys
description: >-
  For Octane features that respond to key presses or show keyboard shortcuts in the UI or ARIA attributes,
  including command palettes, shortcut hints on buttons, dialog controls,
  held keys, and rebinding. Use this skill when considering adding event listeners for keydown or keyup.
metadata:
  purpose: >-
    Octane bindings for TanStack Hotkeys: hooks in compiler-enabled .tsrx
    components, element targets, providers, and Octane-specific pitfalls to
    avoid.
  type: framework
  framework: octane
  library: '@tanstack/octane-hotkeys'
  library_version: '0.25.0'
sources:
  - src/useHotkey.ts
  - src/useHotkeys.ts
  - src/HotkeysProvider.ts
  - src/useAppHotkeys.ts
  - TanStack/hotkeys:docs/framework/octane/quick-start.md
  - TanStack/hotkeys:docs/framework/octane/guides/hotkeys-provider-and-scopes.md
requires:
  - '@tanstack/hotkeys#hotkeys-core'
---

# TanStack Hotkeys in Octane

Use TanStack Octane Hotkeys for keyboard shortcuts and keydown or keyup handlers. If users can rebind shortcuts, read the active binding from the app catalog for both registration and labels.

## API discovery

Find the public export in `node_modules/@tanstack/octane-hotkeys/dist/index.d.ts`. Read the declaration with its JSDoc. For registration see `useHotkey.d.ts`.

No provider is required for basic registration.

- **Registration:** `useHotkey`, `useHotkeys`, `defineHotkeyEntry` (type-checks standalone items for `useHotkeys`).
- **Providers & context:** `<HotkeysProvider>` (`defaultOptions`, `scope`, `exclusive`, `enabled`, `suspendCharacterKeys`, `hotkeyHintMode`, `appHotkeys`), `useHotkeysContext`, `useDefaultHotkeysOptions`.
- **Labels:** `useFormatForDisplay`, `useFormatForAria`.
- **App catalog & recording:** `useAppHotkeys`, `useAppHotkeyList`, `useCustomHotkeys`, `useHotkeyRecorder`.
- **Live inspection & key state:** `useHotkeyRegistrations`, `useHotkeyScopesState`, `useHotkeyHint`, `useHotkeyHints` (every hint showing now, for a list of next keys), `useKeyHold`, `useKeyLockState` (use for Caps/Num/Scroll Lock instead of `useKeyHold`), `useHeldKeys`, `useHeldKeyCodes`.
- **App-wide preferences:** `useHotkeyHintMode` (`'off'`, `'matching'`, `'active'`, or `'all'`) and `useSuspendCharacterKeys`. Each returns `[value, setValue]`.

Follow `HotkeyOptions` to `@tanstack/hotkeys/dist/hotkey-manager.d.ts` for `ignoreInputs`. With pnpm, resolve core from the adapter. For binding and focus rules load `@tanstack/hotkeys#hotkeys-core`.

## Register and Display keyboard shortcuts

Call hooks inside a compiler-enabled Octane 0.12+ `.tsrx` component.

- String `useHotkey('Mod+S', save)`
- Raw object (`RawHotkeyChord`) `useHotkey({ key: 'S', mod: true }, save)`
- Platform override `useHotkey({ default: 'Mod+Y', mac: 'Mod+Shift+Z' }, redo)`
- One action, two keys `useHotkey({ default: 'Space', alternates: ['K'] }, togglePlay)`
- Multiple actions `useHotkeys(definitions, commonOptions)`

Reuse the registered binding for the visible label and, when appropriate, `aria-keyshortcuts`.

```tsrx
import {
  useFormatForAria,
  useFormatForDisplay,
  useHotkey,
  type HotkeyChord,
} from '@tanstack/octane-hotkeys'

const binding: HotkeyChord = 'Mod+S'

export function SaveButton({ save }: { save: () => void }) @{
  const formatForDisplay = useFormatForDisplay()
  const formatForAria = useFormatForAria()
  useHotkey(binding, () => save())

  <button type="button" onClick={save} aria-keyshortcuts={formatForAria(binding)}>
    Save <kbd>{formatForDisplay(binding)}</kbd>
  </button>
}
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

## Hook call sites, refs and providers

- **Use callback-ref state for elements that mount later.** Ref objects (`useRef`) work for elements always rendered by the component, but `ref.current` is read only after that component renders, missing elements shown later by child state. Use `const [el, setEl] = useState<HTMLElement | null>(null)` with `ref={setEl}` and `target: el`.
- **Register dialog hotkeys in a child of `<HotkeysProvider>`.** Hooks read the nearest provider above their component, so a dialog rendering `<HotkeysProvider scope={...} exclusive>` must register `Escape` in a child component and give each dialog a unique scope such as `` `dialog-${useId()}` ``.
- **Hooks are tracked by call site.** Never call `useHotkey` inside loops or conditions; use `useHotkeys(items.map(...))` for dynamic lists.
- **Wrap external `useHotkeys` items in `defineHotkeyEntry`.** `useHotkeys` checks inline definitions; wrap external items in `defineHotkeyEntry({ hotkey, callback, options })`.
- **Custom hooks in plain `.ts`/`.js` files must opt into the Octane compiler.** Files the compiler skips share one hook slot per component across calls, so only the last `useHotkey` runs. Import a runtime value from `octane` (not type-only) or add `/** @jsxImportSource octane */` at the top of the file (`.tsrx` and `.tsx` files are handled automatically).
- **Tests and SSR platform.** Set `<HotkeysProvider defaultOptions={{ platform: 'mac' }}>` in tests (or `detectPlatform(userAgent)` in SSR layouts) so hotkeys, labels, recorders, and app hotkey conflict checks share one platform.

## App hotkeys

- App hotkeys, cheat sheets, command palettes, and user rebinding in Octane -> load `@tanstack/hotkeys#app-hotkeys` and read [App hotkeys in Octane](references/app-hotkeys.md).
