---
'@tanstack/hotkeys-devtools': patch
---

The devtools panel no longer throws `REACTIVE_WRITE_IN_OWNED_SCOPE` when an app unregisters a hotkey, releases a scope or unpublishes its app hotkeys inside a Solid cleanup, such as when a component that called `createHotkey` unmounts. The error stopped the rest of that cleanup from running.
