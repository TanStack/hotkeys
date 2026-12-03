---
'@tanstack/hotkeys': patch
---

The `hotkeys-core` skill now says how focus leaves an open overlay, and that a global `Escape` hotkey guarded by an exclusive scope also needs `ignoreDefaultPrevented: true` next to libraries such as Radix UI. `hasActiveRegistration` reuses the Escape rule's ancestor check, with no change in behavior.
