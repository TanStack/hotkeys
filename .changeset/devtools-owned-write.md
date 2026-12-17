---
'@tanstack/hotkeys-devtools': patch
---

With the devtools panel open, a Solid app that registers a hotkey, activates a scope, publishes app hotkeys or sets a custom hotkey directly in a component body or memo no longer throws `REACTIVE_WRITE_IN_OWNED_SCOPE`. The panel mirrors those stores, and its mirror writes now opt in with Solid's `ownedWrite`.
