# Full trial 2

One low-effort attempt per ticket, model and condition with Claude Code 2.1.346. All 189 attempts completed. Each of the 72 neutral attempts has a matching explicit attempt with the same project, guidance and starter. The prompts differ only by the sentence requesting TanStack Hotkeys. See the [runner](README.md) for setup and grading.

| Guidance        | Explicit passes ↑ | Neutral adoption ↑ | Neutral passes ↑ | Neutral Hotkeys passes ↑ | Tool calls ↓ | Input tokens ↓ | Output tokens ↓ |
| --------------- | ----------------: | -----------------: | ---------------: | -----------------------: | -----------: | -------------: | --------------: |
| None            |             31/39 |               4/24 |            19/24 |                     4/24 |          448 |      3,833,613 |         209,661 |
| API inventory   |             31/39 |              17/24 |            20/24 |                    15/24 |          478 |      4,386,226 |         221,997 |
| Intent mappings |             33/39 |              17/24 |            20/24 |                    15/24 |          375 |      4,166,668 |         208,702 |

Higher is better for passes and adoption. Fewer calls and tokens are better at equal quality. Resource totals cover 63 sessions per condition and include cached input. Neutral Hotkeys passes count solutions that both used the library and passed. All 117 explicit submissions used Hotkeys.

| Claude 5.5 | Guidance        | Explicit passes ↑ | Neutral adoption ↑ | Neutral passes ↑ | Neutral manifest reads | Neutral skill reads |
| ---------- | --------------- | ----------------: | -----------------: | ---------------: | ---------------------: | ------------------: |
| Opus       | None            |             12/13 |                4/8 |              7/8 |                      4 |                   — |
| Opus       | API inventory   |             12/13 |                8/8 |              8/8 |                      0 |                   — |
| Opus       | Intent mappings |             12/13 |                8/8 |              7/8 |                      1 |                   8 |
| Sonnet     | None            |             10/13 |                0/8 |              6/8 |                      0 |                   — |
| Sonnet     | API inventory   |             10/13 |                8/8 |              7/8 |                      0 |                   — |
| Sonnet     | Intent mappings |             11/13 |                8/8 |              7/8 |                      0 |                   8 |
| Haiku      | None            |              9/13 |                0/8 |              6/8 |                      0 |                   — |
| Haiku      | API inventory   |              9/13 |                1/8 |              5/8 |                      0 |                   — |
| Haiku      | Intent mappings |             10/13 |                1/8 |              6/8 |                      0 |                   3 |

Reads count submissions with a successful direct file read. They describe agent behavior and have no preferred direction. Only the Intent condition exposed skill files. The host supplied project instructions, so this measures how agents use a loaded map. Only the no-guidance condition tests unprompted package discovery.

## Findings

- Without guidance, Opus used Hotkeys on console focus, international symbols, physical tools and shortcut settings. Those four attempts also read package.json. The other 20 neutral attempts without guidance used 17 direct listeners and three JSX-only handlers. No causal claim follows from the manifest reads.
- Haiku read a skill on three neutral tickets with Intent mappings. It used Hotkeys for keyboard help and chose manual listeners for international symbols and settings. The API inventory led it to use Hotkeys on physical tools instead.
- The underspecified console ticket failed all nine times. Several submissions treated the Results grid as the log viewer. The clarified version passed six of nine explicit attempts. Excluding the ambiguous ticket yields 31/36, 31/36 and 33/36 explicit passes. Keep this prompt as a diagnostic when comparing future skill revisions.
- Five explicit solutions used invalid Shift+/ syntax on the terse ticket. All nine explicit international character requests passed. On physical tools, four submissions across both modes ignored a changed layout map. Two overlay answers tried to use an unsupported afterDelegatedHandlers option.
- A grader regression test reproduced adjacent button text merging with key labels. The settings grader now separates those labels and reloads the submission module so module-level storage initialization runs again. The physical grader reads all keycaps, including separate Shift and symbol badges. We rescored the affected cases from saved code.

The single trial shows stronger evidence for discovery than for a difference in correctness. Repeat the neutral tickets before estimating activation rates. Compare the same Intent descriptions with and without readable bodies to isolate the value of the skill text.
