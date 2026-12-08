---
'@tanstack/hotkeys': minor
'@tanstack/alpine-hotkeys': minor
'@tanstack/angular-hotkeys': minor
'@tanstack/ember-hotkeys': minor
'@tanstack/lit-hotkeys': minor
'@tanstack/octane-hotkeys': minor
'@tanstack/preact-hotkeys': minor
'@tanstack/react-hotkeys': minor
'@tanstack/solid-hotkeys': minor
'@tanstack/svelte-hotkeys': minor
'@tanstack/vue-hotkeys': minor
---

Breaking: chord objects type-check `key` and `code` like chord strings. A `RawHotkeyChord` now takes a `key` of type `LogicalKey` instead of any string, and a `code` of type `PhysicalKeyCode`. So `{ key: 'Esc' }`, `{ key: 'escape' }`, and `{ code: 'KeyFoo' }` are type errors, as `'Esc'` and `'[KeyFoo]'` already were. Keys from layouts in `Register['keys']` are accepted. Modifier rules aren't checked for objects: `{ key: '/', shift: true }` still compiles, though `'Shift+/'` doesn't.

A key typed only as `string`, such as one read from storage, is now a type error wherever a `RawHotkeyChord` is expected: registering, sequence steps, platform entries, alternates, `matchesKeyboardEvent`, and `findHotkeyConflicts`. Type binding state as `LogicalKey`, or check the value at runtime before you cast it. An object literal kept in a variable widens `key` to `string`, so write it with `satisfies RawHotkeyChord` or `as const`.

Only the types changed, and the bundle is unchanged. `parseHotkey`, `normalizeHotkey`, `formatForDisplay`, and `formatForAria` still accept a chord object with any key, so `formatForDisplay({ key: heldKey })` works as before.
