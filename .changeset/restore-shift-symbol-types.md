---
'@tanstack/hotkeys': patch
'@tanstack/alpine-hotkeys': patch
'@tanstack/angular-hotkeys': patch
'@tanstack/ember-hotkeys': patch
'@tanstack/lit-hotkeys': patch
'@tanstack/octane-hotkeys': patch
'@tanstack/preact-hotkeys': patch
'@tanstack/react-hotkeys': patch
'@tanstack/solid-hotkeys': patch
'@tanstack/svelte-hotkeys': patch
'@tanstack/vue-hotkeys': patch
---

Hotkey string types accept `Shift` with a symbol again, such as `Shift+/` and `Mod+Shift+/`. The types `PunctuationKey` and `NonPunctuationKey` are back as deprecated names for `SymbolKey` and `NonSymbolKey`.

`@tanstack/hotkeys` 0.41.0 removed all of these as a minor release. The framework adapters re-export those types, and they delivered the same change as a patch release, so code that a patch should not break stopped compiling. See issue #335.

The next minor release of every package removes them again. To get ready for it:

- Write the symbol Shift types: `Shift+/` becomes `?`, `Shift+;` becomes `:`, and `Mod+Shift+/` becomes `Mod+?`.
- To bind a key by position, use its physical code, such as `Shift+[Slash]`.
- Import `SymbolKey` and `NonSymbolKey` in place of `PunctuationKey` and `NonPunctuationKey`.

Two changes from 0.41.0 stay, and neither breaks typed code. The recorder still records the symbol alone, so Shift+/ records `?`. `formatForDisplay` and `formatForAria` still accept `Mod` on its own.
