---
name: react-hotkeys
description: >-
  Use when adding or fixing keyboard shortcuts in a React app with
  @tanstack/react-hotkeys: useHotkey and useHotkeys, refs and callback-ref state
  as targets, HotkeysProvider and AppHotkeysProvider, dialog scopes, app hotkey
  hooks, recorders, held-key and hint hooks, or replacing useEffect keydown
  listeners and react-hotkeys-hook.
metadata:
  purpose: >-
    React bindings for TanStack Hotkeys: hooks, providers, refs, and
    React-specific pitfalls to avoid.
  type: framework
  framework: react
  library: '@tanstack/react-hotkeys'
  library_version: '0.34.0'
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

Before starting, load `@tanstack/hotkeys#hotkeys-core` (`npx @tanstack/intent@latest load @tanstack/hotkeys#hotkeys-core`) for direct-usage rules, defaults (`preventDefault`, `stopPropagation`, `ignoreInputs`), valid hotkey rules, scopes, and testing.

Prefer calling the React hooks directly in the component that owns each action for the best TypeScript inference and type safety. Import everything (including core helpers like `defineAppHotkeys` and `matchesKeyboardEvent`) from `@tanstack/react-hotkeys`.

```tsx
import { useFormatForDisplay, useHotkey } from '@tanstack/react-hotkeys'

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

## React API

No provider is required for basic registration.

- **Registration:** `useHotkey`, `useHotkeys`, `defineHotkey` (type-checks standalone items for `useHotkeys`).
- **Providers & context:** `<HotkeysProvider>` (`defaultOptions`, `scope`, `exclusive`, `enabled`, `suspendCharacterKeys`, `appHotkeys`), `<AppHotkeysProvider>` (for React Server Components), `useHotkeysContext`, `useDefaultHotkeysOptions`.
- **Display & layout:** `useFormatForDisplay`, `useFormatForAria`, `useKeyboardLayout` (prefer these hooks over the deprecated plain `formatForDisplay`/`formatForAria` exports in components).
- **App catalog & recording:** `useAppHotkeys`, `useAppHotkeyList`, `useCustomHotkeys`, `useHotkeyRecorder`.
- **Live inspection & key state:** `useHotkeyRegistrations`, `useHotkeyScopesState`, `useHotkeyHint`, `useKeyHold`, `useKeyLockState` (use for Caps/Num/Scroll Lock instead of `useKeyHold`), `useHeldKeys`, `useHeldKeyCodes`.

## Dialog scopes in React

```tsx
import { HotkeysProvider, useHotkey } from '@tanstack/react-hotkeys'
import { useId } from 'react'
import type { ReactNode } from 'react'

export function Dialog(props: { onClose: () => void; children: ReactNode }) {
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
  children: ReactNode
}) {
  useHotkey('Escape', onClose)
  return <div role="dialog">{children}</div>
}
```

## React-specific pitfalls

- **Register scoped hotkeys in a child of `<HotkeysProvider>`.** Hooks read the nearest provider above their component. Registering `Escape` inside `Dialog` puts it in the outer scope that the exclusive provider suspends, so it cannot close. Use `useId()` for a unique scope per dialog instance.
- **Pass the ref object, not `ref.current`.** `target: listRef.current` is `null` on initial render and waits without registering until a re-render. Pass `target: listRef` for elements rendered with the component.
- **Use callback-ref state for elements that mount later.** Hooks read `ref.current` only after their own component renders, missing elements shown later by child state. Use `const [el, setEl] = useState<HTMLElement | null>(null)`, `ref={setEl}`, and `target: el`.
- **Wrap external `useHotkeys` items in `defineHotkey`.** `useHotkeys` type-checks definitions written inline in its array; wrap items defined outside the array in `defineHotkey({ hotkey, callback, options })` so callback context and kind-specific options stay checked.
- **No `useCallback` or dependency arrays.** Hooks read the latest hotkey, callback, and options on every render.
- **Pass `event.nativeEvent` to `matchesKeyboardEvent`.** Inside React's `onKeyDown`, pass `event.nativeEvent`, not the synthetic event.
- **UI libraries and rich-text editors that call `preventDefault()`.** With Radix UI, shadcn/ui (`cmdk`, `vaul`), Chakra/Ark UI, `react-select`, Tiptap, ProseMirror, CodeMirror, or Lexical, set `<HotkeysProvider defaultOptions={{ hotkey: { ignoreDefaultPrevented: true } }}>`.
- **React Server Components.** Call hooks in `'use client'` components. `<HotkeysProvider>` is a client component and renders directly in server layouts, except when passing `appHotkeys`: use `<AppHotkeysProvider>` from a server component (`HotkeysProvider` throws there). Callback props like `onCustomHotkeysChange` still need a client component.
- **Migrating from `react-hotkeys-hook`.** `useHotkeys` and `HotkeysProvider` share names, not signatures (no dependency array, `preventDefault` defaults to `true`, sequences are arrays). Remove `react-hotkeys-hook` so both libraries do not handle the same keys.
- **Tests and SSR platform.** Set `<HotkeysProvider defaultOptions={{ platform: 'mac' }}>` in tests (or `detectPlatform(userAgent)` in SSR layouts) so hotkeys, labels, recorders, and app hotkey conflict checks share one platform.

## Further references and API discovery

- App hotkeys, cheat sheets, command palettes, and user rebinding in React -> load `@tanstack/hotkeys#app-hotkeys` and read [App hotkeys in React](references/app-hotkeys.md).
- Exact signatures and option types -> `node_modules/@tanstack/react-hotkeys/dist/*.d.ts`.
- Guides -> `https://tanstack.com/hotkeys/latest/docs/framework/react/guides/<page>.md` (`hotkeys`, `hotkeys-provider-and-scopes`, `app-hotkeys`, `choosing-valid-hotkeys`).
- Devtools -> `hotkeysDevtoolsPlugin()` from `@tanstack/react-hotkeys-devtools` in `@tanstack/react-devtools`.
