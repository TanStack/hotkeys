---
'@tanstack/hotkeys': patch
---

`findHotkeyConflicts` and `HotkeyRecorder` `detectConflicts` now exclude a registration's alternate bindings when its handle id is passed in `excludeIds`. Re-recording a shortcut that was registered with `alternates` no longer reports a conflict against its own alternates.
