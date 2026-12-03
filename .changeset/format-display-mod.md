---
'@tanstack/hotkeys': patch
---

`formatForDisplay` and `formatForAria` accept `Mod` on its own again, such as `formatForDisplay('Mod')`. It already formatted as `⌘` on macOS and `Ctrl` elsewhere, but since 0.20 the types rejected it.
