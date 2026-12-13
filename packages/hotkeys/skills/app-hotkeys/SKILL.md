---
name: app-hotkeys
description: >-
  Use for keyboard shortcut settings, “press a key” recording, conflicts,
  saved preferences, cheat sheets and command palettes in projects with
  TanStack Hotkeys. Covers actions on closed pages and changes that must work
  immediately.
metadata:
  purpose: >-
    Declare every shortcut once with defineAppHotkeys, then build cheat sheets,
    rebinding, conflict checks, and persistence from those declarations instead
    of a parallel shortcut registry.
  type: core
  library: '@tanstack/hotkeys'
  library_version: '0.49.0'
sources:
  - src/app-hotkeys.ts
  - src/hotkey-recorder.ts
  - src/conflicts.ts
  - TanStack/hotkeys:docs/framework/react/guides/app-hotkeys.md
  - TanStack/hotkeys:docs/framework/react/guides/custom-hotkeys.md
  - TanStack/hotkeys:docs/framework/react/guides/cheat-sheet-ui-helpers.md
  - TanStack/hotkeys:docs/framework/react/guides/custom-hotkey-recording.md
  - 'TanStack/hotkeys:packages/react-hotkeys/tests/skills/shortcut-settings/**'
requires:
  - hotkeys-core
---

# App hotkeys

## API discovery

Find the public export in the installed `@tanstack/hotkeys/dist/index.d.ts`. If pnpm links only the adapter at the project root, follow its symlink and look for `../hotkeys/dist/index.d.ts` from the adapter directory. Read the declaration and its JSDoc for the task.

- Catalog, saved overrides and conflicts across pages: `app-hotkeys.d.ts`.
- Recording: `hotkey-recorder.d.ts`. Conflicts with live registrations only: `conflicts.d.ts`.
- Mounted commands and registration status: `hotkey-manager.d.ts`.

Load `hotkeys-core` for matching and focus rules. See your adapter's `references/app-hotkeys.md` for provider wiring.

## Mounted commands and the app hotkey catalog

- **Mounted commands.** Give registrations a `meta.name`. A palette can offer suspended commands while its exclusive scope is open. Filter out disabled entries, then group alternates by `alternateOf ?? id`. Names can repeat. Call the registration view's `trigger()` to check availability and update trigger counts.
- **App-wide lists and rebinding.** Declare one `defineAppHotkeys` catalog with stable IDs, defaults and labels. Include unmounted pages. The catalog has no callbacks. Register each app hotkey object where its action lives. Passing just `.hotkey` loses rebinding and app list status.

Augment `Register.appHotkeys` with `typeof appHotkeys` in the adapter module for typed IDs. For large catalogs, spread feature-level `defineAppHotkeys` results into the root declaration. Duplicate IDs overwrite earlier entries.

## Saving and restoring custom shortcuts

Persist the complete `onCustomHotkeysChange` snapshot by replacing the saved overrides. Merging resurrects resets. Storing effective defaults freezes them. Renaming IDs loses saved preferences.

Restore overrides through `customHotkeys`. During loading, `undefined` leaves existing values alone. Pass `null` to clear them on sign-out. With `provideAppHotkeys` update the returned store via `setOptions`.

A custom chord or sequence replaces all platform defaults and alternates for that action. Use `resolveHotkeys` to inspect platform-specific bindings.

## Shortcut recording and conflict detection

Read [Recording a shortcut](references/recording.md) for capture, validation and retry.

- Forward the recorder's `context` to both `findConflicts(id, hotkey, context)` and `setCustomHotkey(id, hotkey, context)`. A physical binding and a character can match the same press.
- Inspect returned conflicts before showing success. Invalid strings may return an empty array without changing anything. Use `null` to unbind.
- Declare scopes for actions that reuse keys in independent contexts. Global or unscoped bindings conflict across scopes. Test the whole catalog with `findAppHotkeyConflicts` to cover all platforms.
