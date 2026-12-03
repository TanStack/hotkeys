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

Breaking: hotkey string types no longer accept `Shift` with a symbol, such as `Shift+/` or `Mod+Shift+/`. Which symbol Shift types depends on the keyboard layout: on a German keyboard, Shift+7 types `/` and fires a `Shift+/` binding meant for `?`. Write the symbol Shift types instead:

- `Shift+/` becomes `?`, and `Shift+;` becomes `:`.
- `Shift+?` becomes `?`, since Shift is already part of typing it.
- Other modifiers stay: `Control+Shift+/` becomes `Control+?`, and `Mod+Shift+/` becomes `Mod+?`.
- To bind a key by position, use its physical code, such as `Shift+[Slash]`.

`Shift` still goes with letters, digits, named keys, and physical codes, which the `ShiftableKey` type lists, so `Shift+K`, `Shift+1`, `Shift+Tab`, and `Mod+Shift+[Slash]` are unchanged. Letters from registered key sets, such as `Shift+Ä`, and keys of custom key sets that no built-in set has, such as Arabic `ا`, also go with Shift.

Only the types changed. A saved or untyped string such as `'Shift+/'` still matches at runtime as before. The [Choosing Valid Hotkeys guide](https://tanstack.com/hotkeys/latest/docs/framework/react/guides/choosing-valid-hotkeys) explains the rule.

This change first shipped in `@tanstack/hotkeys` 0.41.0. The framework adapters delivered it as a patch release, so `@tanstack/hotkeys` 0.41.2 and a patch release of each adapter restored the old types. It now ships as a minor release of every package that exports the hotkey types.
