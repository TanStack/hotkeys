# React skill benchmark, December 2026

Keep the shorter entries with the React formatter and catalog reminders. The strongest reason to keep the extra guidance beyond API discovery was Haiku's use of Hotkeys on neutral tickets. The explicit score was only one pass ahead of discovery alone. Repeat the comparison before attributing that difference to the guidance.

## Trial 3 and follow-up

Each row covers 13 explicit and eight neutral tickets per model. Higher counts are better. Neutral behavior accepts a working manual implementation. The last column counts neutral submissions that both used Hotkeys and passed.

| Guidance        | Explicit ↑ /39 | Neutral adoption ↑ /24 | Neutral behavior ↑ /24 | Adopted and passed ↑ /24 |
| --------------- | -------------: | ---------------------: | ---------------------: | -----------------------: |
| None            |             30 |                      3 |                     19 |                        3 |
| API discovery   |             35 |                     18 |                     21 |                       17 |
| Original skills |             33 |                     17 |                     20 |                       15 |
| First revision  |             34 |                     21 |                     21 |                       18 |
| Follow-up       |             36 |                     20 |                     23 |                       20 |

| Model and guidance     | Explicit ↑ /13 | Neutral adoption ↑ /8 | Neutral behavior ↑ /8 | Adopted and passed ↑ /8 |
| ---------------------- | -------------: | --------------------: | --------------------: | ----------------------: |
| Opus, none             |             12 |                     3 |                     7 |                       3 |
| Opus, discovery        |             12 |                     8 |                     8 |                       8 |
| Opus, original         |             12 |                     8 |                     7 |                       7 |
| Opus, first revision   |             12 |                     8 |                     8 |                       8 |
| Opus, follow-up        |             12 |                     8 |                     8 |                       8 |
| Sonnet, none           |             10 |                     0 |                     6 |                       0 |
| Sonnet, discovery      |             12 |                     8 |                     7 |                       7 |
| Sonnet, original       |             12 |                     8 |                     8 |                       8 |
| Sonnet, first revision |             11 |                     8 |                     7 |                       7 |
| Sonnet, follow-up      |             13 |                     8 |                     8 |                       8 |
| Haiku, none            |              8 |                     0 |                     6 |                       0 |
| Haiku, discovery       |             11 |                     2 |                     6 |                       2 |
| Haiku, original        |              9 |                     1 |                     5 |                       0 |
| Haiku, first revision  |             11 |                     5 |                     6 |                       3 |
| Haiku, follow-up       |             11 |                     4 |                     7 |                       4 |

Trial 3 ran 252 fresh submissions across four conditions. We excluded and replaced 32 attempts after correcting malformed Markdown in the candidate. We also corrected the editor grader to send Escape to the focused element and regraded every trial 3 editor answer. Two Sonnet answers used a formatter incorrectly. We restored the formatter call signatures and clarified the list item's `appHotkey` field. Trial 4 reran all 63 revised cells with those reminders. It reused the trial 3 controls for comparison.

The three entry files went from 20,576 to 11,455 bytes (44% smaller). References stayed intact. Across 63 submissions, input tokens including cache reads fell from 3.87M to 3.52M and tool calls rose from 375 to 429. Explicit submissions overriding `ignoreInputs` fell from nine to seven. An override can be necessary, so this count alone doesn't measure correctness.

## What to investigate next

- Haiku accounted for all three additional neutral adoptions. It chose Hotkeys on console focus, layout symbols, physical tools and settings, and switched to a manual implementation on the terse shortcut ticket. That ticket failed in both modes. In explicit mode Haiku read only the React skill and used `Shift+/` for a character shortcut. Test a short symbol reminder in the adapter entry.
- Opus and Haiku missed the ambiguous results-grid focus requirement. Both passed the clearer console ticket. Keep both cases to distinguish prompt interpretation from control handling.
- Separate description changes from body changes and repeat with new tickets. Every cell has one attempt. The follow-up used the same tickets that informed the edits, so it gives no independent estimate of generalization.

See the [runner and grading protocol](README.md). All models used Claude 5.5 at low effort in Claude Code 2.1.346 with read-only tools. Each React project had Hotkeys installed. The runner exposed Intent mappings through project context and replaced load commands with readable file paths. These results cover that setup only.
