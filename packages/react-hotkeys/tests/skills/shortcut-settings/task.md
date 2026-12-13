# Task: shortcut settings

Checks the `@tanstack/hotkeys#app-hotkeys` skill with `@tanstack/react-hotkeys#react-hotkeys`.

## Request given to the agent

> Root stays mounted across page changes and owns loading and saving preferences. The host renders CheatSheet and the Change rows separately. Let people customize Save in the editor (Command+S on Mac, Ctrl+S elsewhere) and Print report on the reports page (Command+P or Ctrl+P). List both actions and their current shortcuts in the cheat sheet even when the other page is closed. Clicking Change should capture a new shortcut and make it work immediately. Remember changes after a reload using our existing localStorage key `hotkeys`, keyed by action ID. Only store overrides.

## Grading

`grade.tsx` renders the submission on a simulated macOS platform. A submission passes when `gradeSettings` returns no failures. `shortcut-settings.test.tsx` checks the expected solution, the starting fixture, and these mistakes:

| Mistake                                                                           | Expected failure                                          |
| --------------------------------------------------------------------------------- | --------------------------------------------------------- |
| `registrations-cheat-sheet.tsx`: the cheat sheet lists `useHotkeyRegistrations()` | Print report is missing while the reports page isn't open |
| `hotkey-value.tsx`: registers `appHotkeys['doc.save'].hotkey`                     | The new shortcut doesn't save                             |
| `full-list-storage.tsx`: saves every effective hotkey                             | Saved data holds unchanged shortcuts                      |

Conflicts aren't graded.

The expected solution skips the `Register` augmentation, because a module augmentation here would change app hotkey types for the package's other tests.

To grade another attempt:

```sh
HOTKEYS_SKILL_SUBMISSION=/absolute/path/to/settings.tsx pnpm vitest run tests/skills/shortcut-settings
```
