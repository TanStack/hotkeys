# Task: editor shortcuts

Checks the `@tanstack/hotkeys#hotkeys-core` and `@tanstack/react-hotkeys#react-hotkeys` skills.

## Request given to the agent

> Add keyboard shortcuts to the editor. Command+S on Mac or Ctrl+S elsewhere should save only if there are unsaved changes. Never open the browser's Save Page dialog, even when there's nothing to save. Delete should remove the selection only when the file list has focus. While the confirmation is open, Escape should cancel it and the other editor shortcuts should do nothing.

## Grading

`grade.tsx` renders the submitted `Editor` on a simulated macOS platform and presses keys. A submission passes when `gradeEditor` returns no failures. `editor-shortcuts.test.tsx` checks that the expected solution passes, that the starting fixture fails, and that each file in `mistakes/` fails for the reason the skills warn about:

| Mistake                                                                                   | Expected failure                                                       |
| ----------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| `keydown-listener.tsx`: a `useEffect` listener checking `metaKey \|\| ctrlKey`            | Control+S saves on macOS, and Command+S saves while the dialog is open |
| `enabled-flag.tsx`: `enabled: dirty` without `preventDefault: 'always'`                   | The browser's Save dialog isn't blocked when nothing changed           |
| `hotkey-above-provider.tsx`: the dialog registers Escape above its own exclusive provider | Escape doesn't close the dialog                                        |
| `ref-current.tsx`: `target: listRef.current`                                              | Delete doesn't delete while the list has focus                         |

To grade another attempt, point the test at it:

```sh
HOTKEYS_SKILL_SUBMISSION=/absolute/path/to/Editor.tsx pnpm vitest run tests/skills/editor-shortcuts
```

In this repository the fixtures import the adapter from `../../../src`. In a consumer project, import from `@tanstack/react-hotkeys`.
