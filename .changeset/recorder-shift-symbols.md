---
'@tanstack/hotkeys': minor
---

The recorder no longer records `Shift` with a symbol, such as `Shift+?` or `Mod+Shift+/`, which the types now reject. `recordBy: 'auto'` and `recordBy: 'key'` record the symbol alone when it fires on the press: Shift+/ records `?`, and Ctrl+Shift+/ records `Mod+?`. When the symbol alone wouldn't fire, or could also fire without Shift, as with macOS Command off the key's US position or a numpad operator, they record the key's physical code instead: Dvorak Cmd+Shift+/ records `Mod+Shift+[BracketLeft]`, and Cmd+Shift+, records `Mod+Shift+[Comma]`. A symbol that macOS reports with Command only when Shift typed it, such as `?`, is kept: French Cmd+Shift on the `?` key records `Mod+?`. Hotkeys recorded before this change still match as before.
