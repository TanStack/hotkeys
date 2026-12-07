# Recording a shortcut

Use the adapter's hotkey recorder instead of a `keydown` listener that builds a string. The recorder handles the edge cases automatically:

- **Pauses registered hotkeys while recording.** Leave your app's hotkeys enabled; pressing `Mod+S` to record it will not trigger Save.
- **Outputs portable hotkey strings.** Records `Mod` for the primary modifier (Command on macOS, Control on Windows/Linux), writes characters by name (`Mod+S`, `?`, `Mod+1`), never emits `Shift` with a symbol, and falls back to physical brackets (`Alt+[Slash]`, `Mod+Shift+[BracketLeft]`) only when a platform/layout changes the character. Save the recorded string unchanged; display formatters strip the brackets.
- **Safe cancellation and clearing.** Alone, `Escape`, `Tab`, and `Shift+Tab` cancel recording (so keyboard users are never trapped). Set `recordTab: true` only when Tab must be recordable, and show "Press Escape to cancel". Modified Escape (like `Mod+Escape`) records normally outside text fields. `Backspace`/`Delete` removes the last step, or calls `onClear` when empty; handle `onClear` explicitly to unbind (`setCustomHotkey(id, null)`) or reset (`resetCustomHotkey(id)`).
- **Recording sequences.** Set `maxSteps: Infinity` to allow multi-step sequences; they commit on `Enter` or after `idleTimeoutMs`.
- **Conflict validation.** `detectConflicts: true` checks only currently mounted registrations. For app hotkeys, call `findConflicts(id, hotkey, context)` inside `validate(hotkey, context)` and return an error message string to reject while keeping the recorder active.
