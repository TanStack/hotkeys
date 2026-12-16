# Recording a shortcut

Use the adapter recorder. Read `hotkey-recorder.d.ts` for options and callback signatures. The recorder pauses registered shortcuts while capturing. Save its output unchanged, including any physical brackets.

- For catalog conflicts call `findConflicts(id, hotkey, context)` inside `validate`. Return a message to reject the binding and allow another attempt. `detectConflicts: true` checks only mounted registrations.
- Escape alone, Tab and Shift+Tab cancel by default. Modified Escape can be recorded outside text fields. If Tab must be recordable, set `recordTab: true` and show "Press Escape to cancel".
- Backspace or Delete removes the last step. When empty, handle `onClear` with `setCustomHotkey(id, null)` to unbind or `resetCustomHotkey(id)` to restore the default.
- For sequences set `maxSteps: Infinity`. Enter or `idleTimeoutMs` commits the sequence.
