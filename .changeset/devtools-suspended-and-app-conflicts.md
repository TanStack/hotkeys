---
'@tanstack/hotkeys-devtools': minor
---

Show suspended hotkeys and app hotkey conflicts in the devtools panel.

- A registration that core reports as `'suspended'` now gets a `suspended` badge instead of `on`. Its details show the status and the reason: an exclusive scope, a scope that nothing has activated, or `suspendCharacterKeys`. Rows that can't fire, suspended or disabled, are dimmed.
- While `suspendCharacterKeys` is on, a notice above the list counts the hotkeys it stops.
- The panel runs `findAppHotkeyConflicts` on the app hotkeys of a provider, custom hotkeys included, and lists each pair that collides with the platforms they collide on. Rows and details of those app hotkeys show the conflict, and each name selects that app hotkey.
