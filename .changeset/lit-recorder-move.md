---
'@tanstack/lit-hotkeys': patch
---

Keep `recordedHotkey` on `HotkeyRecorderController` when its host element moves in the DOM, such as in a reordered list. A recording in progress still stops, and `dispose()` still clears the recorded hotkey.
