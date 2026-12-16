---
name: hotkeys-core
description: >-
  Public TypeScript APIs for framework-independent shortcuts, sequences,
  matching keyboard events, shortcut catalogs and recording in @tanstack/hotkeys.
metadata:
  purpose: Find the installed core declarations and JSDoc for keyboard shortcuts.
  type: core
  library: '@tanstack/hotkeys'
  library_version: '0.50.0'
sources:
  - src/hotkey-manager.ts
  - src/match.ts
  - src/hotkey.ts
  - src/app-hotkeys.ts
  - src/hotkey-recorder.ts
  - src/conflicts.ts
  - TanStack/hotkeys:docs/guides/sensible-defaults.md
  - TanStack/hotkeys:docs/guides/inputs-and-browser-defaults.md
  - TanStack/hotkeys:docs/guides/key-matching-and-layouts.md
  - TanStack/hotkeys:docs/guides/ui-libraries-and-overlays.md
  - TanStack/hotkeys:docs/framework/react/guides/choosing-valid-hotkeys.md
  - 'TanStack/hotkeys:packages/react-hotkeys/tests/skills/editor-shortcuts/**'
---

# TanStack Hotkeys

## API discovery

Find the public export in the installed `@tanstack/hotkeys/dist/index.d.ts`. If pnpm links only the adapter at the project root, follow its symlink and look for `../hotkeys/dist/index.d.ts` from the adapter directory. Read the declaration and its JSDoc before choosing options.

- Bindings and layouts: `hotkey.types.d.ts` (`HotkeyChord`) and `key.types.d.ts` (`ShiftableKey`).
- Focus, defaults and scopes: `hotkey-manager.d.ts` (`HotkeyOptions`).
- Existing keyboard handlers: `match.d.ts`. User-defined strings: `validate.d.ts`.
- Labels and keycaps: `format.d.ts`.
- Typed constants: `hotkey.d.ts` (`hotkey`).
- Catalogs and saved overrides: `app-hotkeys.d.ts`. Live conflicts: `conflicts.d.ts`.
- Capturing shortcuts: `hotkey-recorder.d.ts`.
