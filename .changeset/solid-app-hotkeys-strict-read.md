---
'@tanstack/solid-hotkeys': patch
---

`useAppHotkeys`, `createAppHotkeyList` and `useCustomHotkeys` no longer log `STRICT_READ_UNTRACKED` in Solid's dev build. Their check for a `HotkeysProvider` read the provider's store in the component body without tracking. The accessors they return still update as before.
