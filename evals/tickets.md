# Product ticket pilot

With Hotkeys installed and no project guidance, eight of nine solutions used manual keyboard listeners. The only exception was Opus on shortcut settings. It searched installed packages, inspected Hotkeys declarations and read the project manifest. It had already found the package before opening package.json. The other eight submissions made no tool calls.

The API inventory and the Intent mappings each led to six Hotkeys implementations. Opus and Sonnet chose Hotkeys for every guided ticket. Haiku wrote manual listeners all nine times. All 27 submissions passed strict TypeScript and the functional tests.

| Guidance        | Used Hotkeys ↑ | Manual listeners ↓ | Passed ↑ | Tool calls ↓ |
| --------------- | -------------: | -----------------: | -------: | -----------: |
| None            |            1/9 |                8/9 |      9/9 |           27 |
| API inventory   |            6/9 |                3/9 |      9/9 |           67 |
| Intent mappings |            6/9 |                3/9 |      9/9 |           40 |

Higher adoption and fewer manual listeners are goals for this experiment. Neither affects correctness. Higher pass counts are better. Fewer calls are preferable for comparable results. A component's JSX key handler is reported separately from direct DOM listeners.

## What the traces show

- With Intent mappings, Opus and Sonnet read skills in all six sessions. Haiku opened none. It also skipped the root manifest in all conditions.
- Haiku did inspect Hotkeys declarations on the API inventory settings ticket. Its note says it chose plain React because it was unsure about storage compatibility and provider setup. This is a case where the agent found the package and chose to implement the behavior itself.
- Opus with Intent mappings suggested an accessibility follow-up for the global question mark shortcut without building a new settings UI. The behavior tests do not establish accessibility conformance.

## Design and limits

All 13 requests now use product language. This pilot ran [keyboard help](../packages/react-hotkeys/tests/skills/keyboard-help/task.md), [editor shortcuts](../packages/react-hotkeys/tests/skills/editor-shortcuts/task.md) and [shortcut settings](../packages/react-hotkeys/tests/skills/shortcut-settings/task.md) once per condition and model, at low effort on Claude 5.5. The settings ticket names an existing localStorage key, `hotkeys`. None names a package. The [runner](README.md) supplies the starter inline, so the agent can answer without exploring the project. A larger app may encourage more exploration.

The host supplies AGENTS.md content directly. The current condition uses Intent's generated descriptions and substitutes skill file paths for shell commands in the read-only runner. Only the agent decides which files to read. These results cannot establish whether a host discovers AGENTS.md by itself or whether the skill bodies caused adoption. A descriptions-only comparison would help isolate that effect.

We kept nine initial editor attempts separate because the wording was ambiguous about saving a clean file. Four submissions saved unchanged files. We clarified that product requirement and reran all nine. Opus used Hotkeys without guidance on the first wording and switched to a manual listener on the second. One attempt per cell is too little to estimate reliable adoption rates.

We corrected the macOS simulation to run before module imports. The settings grader now targets the intended Change button even when the cheat sheet includes additional buttons. It accepts equivalent Mac key labels and checks that only the changed action is stored and the binding works after remounting. We used the corrected graders for the reported submissions.

## Follow-up with paired prompts

The [playground](README.md) now keeps three neutral adoption tickets alongside the 13 explicit usage cases. We verified that the neutral prompts, project manifests and applicable guidance match the 27 pilot inputs. A fresh check ran only keyboard help, with one low-effort attempt per model and condition in each mode. The usage prompt added “Use TanStack Hotkeys for this feature.”

| Project guidance | Used Hotkeys when requested ↑ | Used Hotkeys on neutral ticket ↑ |
| ---------------- | ----------------------------: | -------------------------------: |
| None             |                           3/3 |                              0/3 |
| API inventory    |                           3/3 |                              2/3 |
| Intent mappings  |                           3/3 |                              3/3 |

Higher is better for the adoption goal. All 18 submissions passed the functional checks. We confirmed that all 14 Hotkeys submissions called useHotkey. The remaining four used manual listeners. Haiku read a skill on the neutral ticket with Intent mappings this time, despite skipping it in the pilot. Repeat these cases before drawing conclusions about activation rates. Keep the three-ticket pilot separate from this one-ticket check.
