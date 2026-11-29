---
'@tanstack/hotkeys': patch
---

`matchesKeyboardEvent` and `createHotkeyChordHandler` accept a chord object, such as `{ key: 'S', mod: true }`, as `register` does. Before, a chord object never matched.
