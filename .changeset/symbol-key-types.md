---
'@tanstack/hotkeys': minor
---

Rename the `PunctuationKey` type to `SymbolKey`, and `NonPunctuationKey` to `NonSymbolKey`. The set includes symbols such as `+`, `=`, and `$` that aren't punctuation, and the docs call them symbols. Update any imports of the old names.
