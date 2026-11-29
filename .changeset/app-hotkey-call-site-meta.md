---
'@tanstack/hotkeys': minor
---

App hotkey registrations accept `meta`, which merges over the declared meta, and over `useHotkeys` common meta, for that registration only. A shared hotkey such as `list.focus-search` can register with `{ meta: { name: 'Search tables' } }` on one page. Registration lists, such as `useHotkeyRegistrations()`, show the merged meta; app hotkey lists and settings keep the declared one.
