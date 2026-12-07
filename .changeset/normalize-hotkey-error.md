---
'@tanstack/hotkeys': patch
---

`normalizeHotkey`'s signatures changed, and its return types didn't: a chord gives `HotkeyChord`, and a sequence or a `Hotkey` gives `Hotkey`. An unknown key in a chord object, such as `shfit`, is still a type error. A call it can't take, such as one passing a per-platform hotkey object typed as `RegisterableHotkey`, now reports which argument is wrong. Before, TypeScript failed with "Expression produces a union type that is too complex to represent" (TS2590). To normalize a hotkey object, read its hotkeys for a platform with `resolveHotkeys` and normalize each one.
