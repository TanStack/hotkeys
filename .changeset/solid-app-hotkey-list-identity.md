---
'@tanstack/hotkeys': patch
'@tanstack/solid-hotkeys': patch
---

Rebinding one app hotkey no longer rebuilds the rows of the others. `createAppHotkeyList` in Solid keeps each unchanged row's object, so a `<For>` list of shortcuts keeps its DOM and the focused button stays focused. The store also keeps the object of a custom hotkey whose binding did not change.
