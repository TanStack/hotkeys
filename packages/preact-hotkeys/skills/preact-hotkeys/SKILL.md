---
name: preact-hotkeys
description: >-
  For Preact features that respond to key presses or show keyboard shortcuts in the UI or ARIA attributes,
  including command palettes, shortcut hints on buttons, dialog controls,
  held keys, and rebinding. Use this skill when considering adding event listeners for keydown or keyup.
metadata:
  purpose: >-
    Preact bindings for TanStack Hotkeys: hooks, providers, refs, and
    Preact-specific pitfalls to avoid.
  type: framework
  framework: preact
  library: '@tanstack/preact-hotkeys'
  library_version: '0.34.0'
sources:
  - src/useHotkey.ts
  - src/useHotkeys.ts
  - src/HotkeysProvider.tsx
  - src/useAppHotkeys.ts
  - TanStack/hotkeys:docs/framework/preact/quick-start.md
  - TanStack/hotkeys:docs/framework/preact/guides/hotkeys-provider-and-scopes.md
requires:
  - '@tanstack/hotkeys#hotkeys-core'
---

# TanStack Hotkeys in Preact

Use TanStack Preact Hotkeys for keyboard shortcuts and keydown or keyup handlers. If users can rebind shortcuts, read the active binding from the app catalog for both registration and labels.

## API discovery

Find the public export in `node_modules/@tanstack/preact-hotkeys/dist/index.d.ts`. Read the declaration with its JSDoc. For registration see `useHotkey.d.ts`.

No provider is required for basic registration.

- **Registration:** `useHotkey`, `useHotkeys`, `defineHotkeyEntry` (type-checks standalone items for `useHotkeys`).
- **Providers & context:** `<HotkeysProvider>` (`defaultOptions`, `scope`, `exclusive`, `enabled`, `suspendCharacterKeys`, `hotkeyHintMode`, `appHotkeys`), `useHotkeysContext`, `useDefaultHotkeysOptions`.
- **Labels:** `useFormatForDisplay`, `useFormatForAria`.
- **App catalog & recording:** `useAppHotkeys`, `useAppHotkeyList`, `useCustomHotkeys`, `useHotkeyRecorder`.
- **Live inspection & key state:** `useHotkeyRegistrations`, `useHotkeyScopesState`, `useHotkeyHint`, `useHotkeyHints` (every hint showing now, for a list of next keys), `useKeyHold`, `useKeyLockState` (use for Caps/Num/Scroll Lock instead of `useKeyHold`), `useHeldKeys`, `useHeldKeyCodes`.
- **App-wide preferences:** `useHotkeyHintMode` (`'off'`, `'matching'`, `'active'`, or `'all'`) and `useSuspendCharacterKeys`. Each returns `[value, setValue]`.

Follow `HotkeyOptions` to `@tanstack/hotkeys/dist/hotkey-manager.d.ts` for `ignoreInputs`. With pnpm, resolve core from the adapter. For binding and focus rules load `@tanstack/hotkeys#hotkeys-core`.

## Register and Display keyboard shortcuts

Import hooks and core helpers from `@tanstack/preact-hotkeys`. Use `useHotkey` in the owning component. Basic registration needs no provider, effect or dependency array.

- String `useHotkey('Mod+S', save)`
- Raw object (`RawHotkeyChord`) `useHotkey({ key: 'S', mod: true }, save)`
- Platform override `useHotkey({ default: 'Mod+Y', mac: 'Mod+Shift+Z' }, redo)`
- One action, two keys `useHotkey({ default: 'Space', alternates: ['K'] }, togglePlay)`
- Multiple actions `useHotkeys(definitions, commonOptions)`

Use the Preact formatters for platform-specific shortcut labels. Reuse the registered binding for the visible label and, when appropriate, `aria-keyshortcuts`.

```tsx
import {
  useFormatForAria,
  useFormatForDisplay,
  useHotkey,
  type HotkeyChord,
} from '@tanstack/preact-hotkeys'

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

For separate keycaps, render each part of `formatForDisplay(binding, { parts: true })` in a `<kbd>`. Include `layoutMap` for physical keys if supplied.

## Keep defaults unless the shortcut needs an override

`Mod+K` works while typing. Keep native text undo and target Enter to the message field.

```ts no-check
useHotkey('Mod+K', openCommands)
useHotkey('Mod+Z', undo, { ignoreInputs: true })
useHotkey('Enter', send, { target: messageRef })
```

For focus rules and overrides, read `references/inputs-and-browser-defaults.md` in `@tanstack/hotkeys#hotkeys-core`.

## Dialog scopes in Preact

```tsx no-check
import { HotkeysProvider, useHotkey } from '@tanstack/preact-hotkeys'
import { useId } from 'preact/hooks'
import type { ComponentChildren } from 'preact'

export function Dialog(props: {
  onClose: () => void
  children: ComponentChildren
}) {
  return (
    <HotkeysProvider scope={`dialog-${useId()}`} exclusive>
      <DialogBody {...props} />
    </HotkeysProvider>
  )
}

function DialogBody({
  onClose,
  children,
}: {
  onClose: () => void
  children: ComponentChildren
}) {
  useHotkey('Escape', onClose)
  return <div role="dialog">{children}</div>
}
```

## Provider placement, refs and event handling

- **Register scoped hotkeys in a child of `<HotkeysProvider>`.** Hooks read the nearest provider above their component. Registering `Escape` inside `Dialog` puts it in the outer scope that the exclusive provider suspends, so it cannot close. Use `useId()` (Preact 10.11+) for a unique scope per dialog instance.
- **Pass the ref object, not `ref.current`.** `target: listRef.current` is `null` on initial render and waits without registering until a re-render. Pass `target: listRef` for elements rendered with the component.
- **Use callback-ref state for elements that mount later.** Hooks read `ref.current` only after their own component renders, missing elements shown later by child state. Use `const [el, setEl] = useState<HTMLElement | null>(null)`, `ref={setEl}`, and `target: el`.
- **Wrap external `useHotkeys` items in `defineHotkeyEntry`.** `useHotkeys` type-checks definitions written inline in its array; wrap items defined outside the array in `defineHotkeyEntry({ hotkey, callback, options })` so callback context and kind-specific options stay checked.
- **No `useCallback` or dependency arrays.** Hooks read the latest hotkey, callback, and options on every render.
- **UI libraries via `preact/compat` that call `preventDefault()`.** With Radix UI, shadcn/ui (`cmdk`, `vaul`), Chakra/Ark UI, `react-select`, Tiptap, ProseMirror, CodeMirror, or Lexical, set `<HotkeysProvider defaultOptions={{ hotkey: { ignoreDefaultPrevented: true } }}>`.
- **Tests and SSR platform.** Set `<HotkeysProvider defaultOptions={{ platform: 'mac' }}>` in tests (or `detectPlatform(userAgent)` in SSR layouts) so hotkeys, labels, recorders, and app hotkey conflict checks share one platform.

## App hotkeys and devtools

- App hotkeys, cheat sheets, command palettes, and user rebinding in Preact -> load `@tanstack/hotkeys#app-hotkeys` and read [App hotkeys in Preact](references/app-hotkeys.md).
- Devtools -> `hotkeysDevtoolsPlugin()` from `@tanstack/preact-hotkeys-devtools` in `@tanstack/preact-devtools`.
