---
'@tanstack/hotkeys': minor
---

Hotkey string types no longer accept `Shift` with a symbol, such as `Shift+/` or `Mod+Shift+/`. Which symbol Shift types depends on the keyboard layout: on a German keyboard, Shift+7 types `/` and fires a `Shift+/` binding meant for `?`. Write the symbol Shift types instead:

- `Shift+/` becomes `?`, and `Shift+;` becomes `:`.
- `Shift+?` becomes `?`, since Shift is already part of typing it.
- Other modifiers stay: `Control+Shift+/` becomes `Control+?`, and `Mod+Shift+/` becomes `Mod+?`.
- To bind a key by position, use its physical code, such as `Shift+[Slash]`.

`Shift` still goes with letters, digits, named keys, and physical codes, which the new `ShiftableKey` type lists, so `Shift+K`, `Shift+1`, `Shift+Tab`, and `Mod+Shift+[Slash]` are unchanged. Letters from registered key sets, such as `Shift+Ä`, and keys of custom key sets that no built-in set has, such as Arabic `ا`, also go with Shift. Only the types changed. A saved or untyped string such as `'Shift+/'` still matches at runtime as before.
