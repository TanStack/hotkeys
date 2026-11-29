---
'@tanstack/hotkeys': patch
---

A modifier with no key after it, such as `Mod+` or `Control+Shift+`, is no longer read as the plus key. `validateHotkey` reports it as an `empty-part` error, and registering it registers nothing. Write the plus key as `Mod++`.
