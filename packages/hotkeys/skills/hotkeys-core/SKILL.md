---
name: hotkeys-core
description: >-
  For adding or debugging keyboard shortcuts, key sequences, or keydown
  handlers in web apps. Includes shortcuts that fire while typing, Escape
  in dialogs, conflicting bindings, and keys that differ across platforms
  or keyboard layouts. Use this skill when considering adding event listeners for keydown or keyup.
metadata:
  purpose: >-
    Framework-neutral rules for TanStack Hotkeys: direct API usage, keeping
    sensible defaults unless an override is warranted, how hotkeys turn on and
    off, and progressive references for valid hotkeys, scopes, display, and
    testing.
  type: core
  library: '@tanstack/hotkeys'
  library_version: '0.49.0'
sources:
  - src/hotkey-manager.ts
  - src/match.ts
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

For help lists, palettes, recording or rebinding load `@tanstack/hotkeys#app-hotkeys`.

## Shortcut registration

Register shortcuts where the action lives. Import core helpers from the installed framework adapter. Outside components use `getHotkeyManager().register(...)` and clean up the registration. Inside an existing widget handler, `matchesKeyboardEvent` can check a chord without another listener.

Chords repeat by default. Use `requireReset: true` for a toggle that should fire once per press.

## Hotkey syntax and keyboard layouts

- `Mod` means Command on macOS and Control elsewhere. Modifiers match exactly. Register a sequence as an array of steps. Overlapping prefixes can fire both actions.
- **Bind the intended character.** For help described as Shift+/, use `'?'`. For Mod+Shift+/, use `'Mod+?'`. Layouts differ in how users type `?`. Both `'Shift+/'` and `'Shift+?'` are invalid.
- Physical codes are a last resort for shortcuts that must stay in the same key position across layouts. Never use them just to bypass a type error.
- Keep binding literals narrow and check untrusted strings with `validateHotkey`.
- `Shift+A` matches the letter A (`event.key`), while `Shift+[KeyA]` matches the physical US A position (`event.code`). For keyboard layouts, reserved shortcuts, AltGr, platform-specific defaults, alternates or custom key names, read [Choosing valid hotkeys](references/choosing-hotkeys.md).

## Enable/Disable Hotkeys with Component lifetime, focus targets, or scopes

- Component lifetime handles mutually exclusive pages. Use `enabled` for temporary unavailability while mounted, so lists and hints show the disabled state. Returning early from a callback leaves the shortcut active.
- Use `target` for focus within an element. Use a scope to switch a group together. Give each stacked exclusive dialog a unique scope.
- Global `Escape` yields to native modals and focused ARIA dialogs. Bindings in **any named scope** still handle `Escape` in an ARIA dialog, even from an unrelated page section. Target the dialog or use its own scope to close it. For nested menus, focus loss and exceptions read [Scopes and overlays](references/scopes-and-overlays.md).

## Input handling and browser defaults

Usually omit `ignoreInputs`. Its default is `'auto'`. Text fields and editable content keep typing keys. Controls keep their reserved keys, such as Enter and Space on a button. Other shortcuts can still run there. Avoid blanket checks for interactive elements.

- Mod chords, Escape and function keys already work while typing. Set `ignoreInputs: true` on individual editing chords such as `Mod+Z` to preserve native undo. Target a specific input to handle its own keys. Reserve `false` for intentionally overriding controls everywhere.
- A match normally prevents the browser action and stops propagation. Use `preventDefault: 'always'` only when a disabled or suspended chord must still block the browser. Use `ignoreDefaultPrevented: true` when a widget consumes an event before it bubbles to the hotkey.

## Shortcut labels and accessibility

For physical keys, pass the current `layoutMap` to the formatter when the app supplies one. Recompute labels when it changes.

For global character shortcuts, check for an off switch or remapping with a non-printable modifier. If missing, flag the WCAG 2.1.4 requirement and suggest `suspendCharacterKeys` or remapping. Keep new settings UI within the requested scope.

For labels, ARIA, SSR and RTL read [Display and accessibility](references/display-and-accessibility.md).

## Testing keyboard events

For focus, platform, key release and timer checks read [Testing hotkeys](references/testing.md).
