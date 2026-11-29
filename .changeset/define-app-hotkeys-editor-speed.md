---
'@tanstack/hotkeys': patch
---

`defineAppHotkeys` no longer slows editors down. Typing a hotkey in a call with 300 declarations took up to 2 seconds per keystroke and now takes about 0.25 seconds, with the same hotkey and option checks and "Did you mean" suggestions.

- A generic lookup such as `typeof appHotkeys[TId]` over spread-in app hotkeys no longer fails with "Expression produces a union type that is too complex to represent".
- A union of declaration objects no longer type-checks; call `defineAppHotkeys` in each branch instead. A generic function that passes its argument to `defineAppHotkeys` now type-checks.
- Completions list every chord while a hotkey is empty or doesn't yet form a chord. When the text already forms one, such as `'M'` or `'Mod+S'`, they list only that chord.
- `DefinedAppHotkeys` takes declarations of the new `AppHotkeyDeclaration` shape and no longer checks their hotkeys itself; `defineAppHotkeys` does.
