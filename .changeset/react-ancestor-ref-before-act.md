---
'@tanstack/react-hotkeys': patch
---

A hotkey whose `target` is a ref on an ancestor element now registers before Testing Library's `render()` returns. Since 0.27.4 it registered a microtask later, so a test that pressed a key right after `render()` saw nothing happen.
