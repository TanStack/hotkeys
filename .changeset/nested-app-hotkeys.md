---
'@tanstack/hotkeys': patch
---

App hotkeys spread from one `defineAppHotkeys` call into another keep the kind of their default hotkey, so adapters accept `timeout` or `requireReset` for them, and an entry that replaces a spread-in `hotkey` or `options` is checked like any other declaration. A large app can declare its hotkeys in several files and combine them with full types.
