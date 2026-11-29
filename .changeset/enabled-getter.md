---
'@tanstack/hotkeys': minor
---

`enabled` accepts a function, such as `enabled: () => dialog.open`. It is read on each key press, on `trigger()`, and when registration views report `status`. A `keydown` hotkey whose getter turns true during a key press doesn't fire on that press, the same as `setOptions({ enabled: true })`; a `keyup` chord still fires on that press's release. A getter that throws counts as `false` and is reported. The result changing doesn't notify registration subscribers, so lists show `status` as of their last update. In Vue, a getter is a reactive source, as for other Vue options.
