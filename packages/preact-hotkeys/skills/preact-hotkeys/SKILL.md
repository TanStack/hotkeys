---
name: preact-hotkeys
description: >-
  Use when adding or fixing keyboard shortcuts in a Preact app with
  @tanstack/preact-hotkeys: useHotkey and useHotkeys, refs and callback-ref
  state as targets, HotkeysProvider defaults and dialog scopes, app hotkey
  hooks, recorders, held-key and hint hooks, or replacing useEffect keydown
  listeners.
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

## API discovery

Find the public export in `node_modules/@tanstack/preact-hotkeys/dist/index.d.ts`. Read the declaration with its JSDoc. For registration see `useHotkey.d.ts`.

No provider is required for basic registration.

- **Registration:** `useHotkey`, `useHotkeys`, `defineHotkey` (type-checks standalone items for `useHotkeys`).
- **Providers & context:** `<HotkeysProvider>` (`defaultOptions`, `scope`, `exclusive`, `enabled`, `suspendCharacterKeys`, `appHotkeys`), `useHotkeysContext`, `useDefaultHotkeysOptions`.
- **Display & layout:** `useFormatForDisplay`, `useFormatForAria`, `useKeyboardLayout` (prefer these hooks over the deprecated plain `formatForDisplay`/`formatForAria` exports in components).
- **App catalog & recording:** `useAppHotkeys`, `useAppHotkeyList`, `useCustomHotkeys`, `useHotkeyRecorder`.
- **Live inspection & key state:** `useHotkeyRegistrations`, `useHotkeyScopesState`, `useHotkeyHint`, `useKeyHold`, `useKeyLockState` (use for Caps/Num/Scroll Lock instead of `useKeyHold`), `useHeldKeys`, `useHeldKeyCodes`.

Follow `HotkeyOptions` to `@tanstack/hotkeys/dist/hotkey-manager.d.ts` for `ignoreInputs`. With pnpm, resolve core from the adapter. For binding and focus rules load `@tanstack/hotkeys#hotkeys-core`.

## Shortcut registration

Prefer calling the Preact hooks directly in the component that owns each action. Import everything (including core helpers like `defineAppHotkeys` and `matchesKeyboardEvent`) from `@tanstack/preact-hotkeys`.

```tsx
import { useFormatForDisplay, useHotkey } from '@tanstack/preact-hotkeys'

export function SaveButton({ onSave }: { onSave: () => void }) {
  useHotkey('Mod+S', () => onSave(), { meta: { name: 'Save' } })
  const formatForDisplay = useFormatForDisplay()

  return (
    <button onClick={onSave}>
      Save <kbd>{formatForDisplay('Mod+S')}</kbd>
    </button>
  )
}
```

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
- **Wrap external `useHotkeys` items in `defineHotkey`.** `useHotkeys` type-checks definitions written inline in its array; wrap items defined outside the array in `defineHotkey({ hotkey, callback, options })` so callback context and kind-specific options stay checked.
- **No `useCallback` or dependency arrays.** Hooks read the latest hotkey, callback, and options on every render.
- **UI libraries via `preact/compat` that call `preventDefault()`.** With Radix UI, shadcn/ui (`cmdk`, `vaul`), Chakra/Ark UI, `react-select`, Tiptap, ProseMirror, CodeMirror, or Lexical, set `<HotkeysProvider defaultOptions={{ hotkey: { ignoreDefaultPrevented: true } }}>`.
- **Tests and SSR platform.** Set `<HotkeysProvider defaultOptions={{ platform: 'mac' }}>` in tests (or `detectPlatform(userAgent)` in SSR layouts) so hotkeys, labels, recorders, and app hotkey conflict checks share one platform.

## App hotkeys, guides and devtools

- App hotkeys, cheat sheets, command palettes, and user rebinding in Preact -> load `@tanstack/hotkeys#app-hotkeys` and read [App hotkeys in Preact](references/app-hotkeys.md).
- Guides -> `https://tanstack.com/hotkeys/latest/docs/framework/preact/guides/<page>.md` (`hotkeys`, `hotkeys-provider-and-scopes`, `app-hotkeys`, `choosing-valid-hotkeys`).
- Devtools -> `hotkeysDevtoolsPlugin()` from `@tanstack/preact-hotkeys-devtools` in `@tanstack/preact-devtools`.
