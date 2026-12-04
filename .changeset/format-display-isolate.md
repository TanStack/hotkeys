---
'@tanstack/hotkeys': minor
---

Add an `isolate` option to `formatForDisplay` for labels on right-to-left pages. On a page with `dir="rtl"`, the browser displays many labels in reverse order and mirrors brackets, so `Ctrl+[` displays as `]+Ctrl`. `formatForDisplay('Mod+[', { isolate: true })` wraps the label in the invisible Unicode characters U+2066 and U+2069, and each step and separator of a sequence too, so the label keeps its left-to-right order. Use it where the label is part of a longer string, such as a `placeholder` or the text of an `<option>`. Where the label has its own element, set `dir="ltr"` on that element instead. The option is off by default, and every adapter's formatter accepts it.
