---
'@tanstack/hotkeys': minor
'@tanstack/hotkeys-devtools': patch
---

Add `trigger()` to run a registration's callback without a key press, such as from a command palette. It is on registration views, such as those from `useHotkeyRegistrations()`, on the handle `register` returns, and on the manager as `trigger(id)`. The callback gets the same context as a key press and, unless you pass an event, a `keydown` for the hotkey (a `keyup` for a keyup hotkey) that is never dispatched. Only `enabled` is checked; scopes, focus, `ignoreInputs`, and `requireReset` don't apply, and `preventDefault` and `stopPropagation` aren't applied to the event. Triggering a sequence ends its attempt in progress. The devtools Trigger button now uses it, so it no longer runs disabled hotkeys.
