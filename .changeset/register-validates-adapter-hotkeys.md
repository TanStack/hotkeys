---
'@tanstack/hotkeys': patch
---

Framework adapters now pass hotkeys to `HotkeyManager.register` unchanged and let it validate them, so every entry point registers a hotkey the same way:

- A string hotkey registers as written. `useHotkey('Control+S')` on Windows or Linux used to list `Mod+S` in registrations, devtools, and `context.hotkey`. It now lists `Control+S`, as `register` always did. Matching and duplicate detection compare parsed hotkeys, so `Control+S` and `Mod+S` still match the same press and still collide there.
- A chord object registers in normalized form everywhere. `register({ key: 'K', mod: true })` on macOS used to list `Meta+K`. It now lists `Mod+K`, as adapters already did. `createHotkeyChordHandler` reports a chord object the same way in its callback context.
- A hotkey with a bracketed key that isn't a code, such as `'Control+[1]'`, no longer throws in adapters. `register` already accepted it.

In development, `HotkeyManager` now warns about each invalid hotkey once, instead of on every `register` call. Adapters register again when a component remounts or its target changes, and before this they kept their own record of warnings.
