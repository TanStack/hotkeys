---
name: octane-hotkeys
description: >-
  Use when adding or fixing keyboard shortcuts in an Octane app with
  @tanstack/octane-hotkeys: useHotkey and useHotkeys in .tsrx components,
  element state as targets, HotkeysProvider defaults and dialog scopes, app
  hotkey hooks, recorders, held-key and hint hooks, or replacing keydown
  listeners.
metadata:
  purpose: >-
    Octane bindings for TanStack Hotkeys: hooks in compiler-enabled .tsrx
    components, element targets, providers, and Octane-specific pitfalls to
    avoid.
  type: framework
  framework: octane
  library: '@tanstack/octane-hotkeys'
  library_version: '0.22.0'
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

Before starting, load `@tanstack/hotkeys#hotkeys-core` (`npx @tanstack/intent@latest load @tanstack/hotkeys#hotkeys-core`) for direct-usage guidance, defaults (`preventDefault`, `stopPropagation`, `ignoreInputs`), valid hotkey rules, scopes, and testing.

Requires Octane 0.12+ with hooks called inside compiler-enabled `.tsrx` components. Prefer calling the hooks directly in the component that owns each action for the best TypeScript inference and type safety. Import everything (including core helpers like `defineAppHotkeys` and `matchesKeyboardEvent`) from `@tanstack/octane-hotkeys`.

```tsrx
import { useState } from 'octane'
import { useFormatForDisplay, useHotkey } from '@tanstack/octane-hotkeys'

export function Panel({ onSave }: { onSave: () => void }) @{
  const [panel, setPanel] = useState<HTMLDivElement | null>(null)

  useHotkey('Mod+S', () => onSave(), { meta: { name: 'Save' } })
  useHotkey('Escape', () => closePanel(), { target: panel })
  const formatForDisplay = useFormatForDisplay()

  <div ref={setPanel} tabIndex={0}>
    Save <kbd>{formatForDisplay('Mod+S')}</kbd>
  </div>
}
```

## Octane API

No provider is required for basic registration.

- **Registration:** `useHotkey`, `useHotkeys`, `defineHotkey` (type-checks standalone items for `useHotkeys`).
- **Providers & context:** `<HotkeysProvider>` (`defaultOptions`, `scope`, `exclusive`, `enabled`, `suspendCharacterKeys`, `appHotkeys`), `useHotkeysContext`, `useDefaultHotkeysOptions`.
- **Display & layout:** `useFormatForDisplay`, `useFormatForAria`, `useKeyboardLayout` (prefer these hooks over the deprecated plain `formatForDisplay`/`formatForAria` exports in components).
- **App catalog & recording:** `useAppHotkeys`, `useAppHotkeyList`, `useCustomHotkeys`, `useHotkeyRecorder`.
- **Live inspection & key state:** `useHotkeyRegistrations`, `useHotkeyScopesState`, `useHotkeyHint`, `useKeyHold`, `useKeyLockState` (use for Caps/Num/Scroll Lock instead of `useKeyHold`), `useHeldKeys`, `useHeldKeyCodes`.

## Octane-specific pitfalls

- **Use callback-ref state for elements that mount later.** Ref objects (`useRef`) work for elements always rendered by the component, but `ref.current` is read only after that component renders, missing elements shown later by child state. Use `const [el, setEl] = useState<HTMLElement | null>(null)` with `ref={setEl}` and `target: el`.
- **Register dialog hotkeys in a child of `<HotkeysProvider>`.** Hooks read the nearest provider above their component, so a dialog rendering `<HotkeysProvider scope={...} exclusive>` must register `Escape` in a child component and give each dialog a unique scope such as `` `dialog-${useId()}` ``.
- **Hooks are tracked by call site.** Never call `useHotkey` inside loops or conditions; use `useHotkeys(items.map(...))` for dynamic lists.
- **Wrap external `useHotkeys` items in `defineHotkey`.** `useHotkeys` checks inline definitions; wrap external items in `defineHotkey({ hotkey, callback, options })`.
- **Custom hooks in plain `.ts`/`.js` files must opt into the Octane compiler.** Files the compiler skips share one hook slot per component across calls, so only the last `useHotkey` runs. Import a runtime value from `octane` (not type-only) or add `/** @jsxImportSource octane */` at the top of the file (`.tsrx` and `.tsx` files are handled automatically).
- **Tests and SSR platform.** Set `<HotkeysProvider defaultOptions={{ platform: 'mac' }}>` in tests (or `detectPlatform(userAgent)` in SSR layouts) so hotkeys, labels, recorders, and app hotkey conflict checks share one platform.

## Further references and API discovery

- App hotkeys, cheat sheets, command palettes, and user rebinding in Octane -> load `@tanstack/hotkeys#app-hotkeys` and read [App hotkeys in Octane](references/app-hotkeys.md).
- Exact signatures and option types -> `node_modules/@tanstack/octane-hotkeys/dist/*.d.ts`.
- Guides -> `https://tanstack.com/hotkeys/latest/docs/framework/octane/guides/<page>.md` (`hotkeys`, `hotkeys-provider-and-scopes`, `app-hotkeys`, `choosing-valid-hotkeys`).
