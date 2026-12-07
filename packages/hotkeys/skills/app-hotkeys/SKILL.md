---
name: app-hotkeys
description: >-
  Use when an app built with TanStack Hotkeys needs a keyboard shortcut cheat
  sheet or help dialog, a command palette whose commands may have shortcuts, a
  settings screen where users rebind, unbind, or reset shortcuts, recording the
  shortcut a user presses, conflict checks between shortcuts, or saving custom
  shortcuts to storage.
metadata:
  purpose: >-
    Declare every shortcut once with defineAppHotkeys, then build cheat sheets,
    rebinding, conflict checks, and persistence from those declarations instead
    of a parallel shortcut registry.
  type: core
  library: '@tanstack/hotkeys'
  library_version: '0.46.0'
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

This skill builds on `hotkeys-core`. See your framework adapter skill's `references/app-hotkeys.md` for framework-specific wiring.

Use `defineAppHotkeys` as the single shortcut catalog instead of a parallel config object or hand-written cheat sheet. One module declares all shortcuts (without callbacks); the root provider (or `provideAppHotkeys` for adapters without a provider) holds user customizations; components register the declared app hotkeys alongside their callbacks. Plain hotkeys with `meta` are enough when a list only needs currently mounted shortcuts.

```ts
import { defineAppHotkeys } from '@tanstack/hotkeys'

export const appHotkeys = defineAppHotkeys({
  'doc.save': { hotkey: 'Mod+S', meta: { name: 'Save' }, scope: 'document' },
  'comment.post': {
    hotkey: 'Mod+S',
    meta: { name: 'Post comment' },
    scope: 'comments',
  },
  'theme.toggle': { hotkey: null, meta: { name: 'Toggle theme' } },
})
```

Augment `Register` in the adapter module you import from (`declare module '@tanstack/<adapter>-hotkeys' { interface Register { appHotkeys: typeof appHotkeys } }`) so shortcut IDs are type-checked everywhere.

## Custom hotkeys and persistence

- **Save the snapshot `onCustomHotkeysChange` receives (replace, do not merge).** It passes the complete map of user-modified shortcuts (excluding untouched defaults), so replacing stored overrides keeps resets accurate and lets untouched actions pick up new defaults. Saving every effective hotkey freezes today's defaults into user storage.
- **Treat IDs as a storage contract.** Saved customizations are keyed by ID and unknown IDs are silently ignored, so renaming an ID drops users' bindings.
- **Handle async loading and sign-out via `customHotkeys`.** Passing `undefined` leaves current customizations untouched while data loads; passing `null` clears them (for example, on sign-out). Providers apply updated `customHotkeys` props automatically; with `provideAppHotkeys`, call `store.setOptions({ customHotkeys })` on the returned store.

## Pitfalls

- **Register the app hotkey object, never `.hotkey`.** Pass `appHotkeys['doc.save']` to the register API. Passing `.hotkey` registers the static default, ignores user rebindings, and leaves the shortcut `'inactive'` in app hotkey lists.
- **Check conflicts returned by `setCustomHotkey`.** On conflict it changes nothing and returns the conflicts array; inspect the result before showing success, or reject earlier via `findConflicts` in the recorder's `validate`. Invalid hotkey strings such as `''` are also rejected while returning `[]`. Pass `null` to unbind.
- **Pass the recorder's `context` to conflict checks.** Two differently spelled hotkeys (such as recorded `Shift+[Slash]` and declared `'?'`) can fire on the same press. Pass the `context` argument from `validate` / `onRecord` to `findConflicts(id, hotkey, context)` and `setCustomHotkey(id, hotkey, context)`.
- **Test the declarations with `findAppHotkeyConflicts`, not a loop over `findConflicts`.** `expect(findAppHotkeyConflicts(appHotkeys)).toEqual([])` checks every pair on Mac, Windows, and Linux, including per-platform defaults and alternates. A loop over `findConflicts` checks only the platform the tests run on.
- **Declare `scope` on app hotkeys that share keys.** Unscoped or `'global'` app hotkeys conflict with every other app hotkey using the same keys, blocking rebinding.
- **Run command palette actions via `view.trigger()`, not a parallel action map.** App hotkey declarations hold no callbacks. Read mounted views from the adapter's registrations list and call `view.trigger()` on the chosen item (it checks `enabled` and runs even while the palette's exclusive scope suspends the hotkey).
- **Customize shared shortcuts per page with call-site `meta`.** Register one declared `list.search` with `{ meta: { name: 'Search tables' } }` on one page and `'Search roles'` on another instead of duplicating IDs per page.
- **Split large catalogs with nested `defineAppHotkeys` calls, not `as const satisfies`.** Call `defineAppHotkeys` per feature file and spread the results into the root `defineAppHotkeys` call so kind-specific options type-check at the declaration site. Keep IDs unique across files (a later spread silently overwrites duplicates).
- **Platform defaults and alternates.** A declaration can use `{ default: 'Mod+Y', mac: 'Mod+Shift+Z' }` or `{ default: 'Space', alternates: ['K'] }`. `appHotkey.hotkey` and `defaultHotkey` then hold that object instead of a string; call `resolveHotkeys(appHotkey.hotkey, platform)` to read the resolved keys for a platform. A user's custom hotkey is still a single chord or sequence and replaces the whole declaration, alternates included.
- **Cheat sheet dialogs.** Give the dialog an exclusive scope and register its toggle shortcut inside the dialog too so the same keys close it.

## Further references

- Building a "press a new shortcut" settings control with the hotkey recorder -> [Recording a shortcut](references/recording.md).
