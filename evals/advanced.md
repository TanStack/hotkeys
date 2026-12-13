# Which guidance helped on harder tasks?

Local pilot on library revision `cdadaa2d2`, Claude Code 2.1.346. One low-effort attempt per model, prompt and condition. The [runner](README.md) supplies the relevant files directly. The discovery condition groups exported API names and points to declarations. This tests how useful that index is once supplied. Automatic Intent activation remains unmeasured.

| Guidance                                 | Haiku 5.5 | Sonnet 5.5 | Opus 5.5 | Read and search calls | Reported input tokens |
| ---------------------------------------- | --------: | ---------: | -------: | --------------------: | --------------------: |
| None                                     |       4/5 |        5/5 |      5/5 |                   132 |             1,080,964 |
| API names and declaration paths          |       4/5 |        5/5 |      5/5 |                   103 |             1,011,515 |
| Current entries with optional references |       5/5 |        5/5 |      5/5 |                    26 |               424,194 |

Each pass requires strict TypeScript and the hidden behavior checks. Input includes cache reads and writes across turns. These are 45 submissions for five prompts, two of which use the same starter. Both failures came from one short ticket. This sample cannot establish a reliable ranking or predict a safe percentage to cut.

## Where the guidance mattered

**Symbols.** All nine attempts handled the international request. When the ticket simply asked for Shift+/, Haiku used that invalid literal without guidance and with the API index. Both failed TypeScript and event tests. Sonnet with the index explicitly chose the valid physical Shift+[Slash] binding. The original grader incorrectly counted it as a failure. The [guide](../docs/framework/react/guides/choosing-valid-hotkeys.md) allows physical intent. Regrading the same nine short-ticket submissions changed only that result, bringing the API index to 14/15. The current condition produced the portable character in all three attempts.

**Input defaults.** For each condition we reviewed six submissions across the console and stacked sheets. Four without skills, five with the API index and one with current skills added unnecessary ignoreInputs options. In separate copies we removed the extra options while keeping the Mod+Z exception. All ten copies passed unchanged checks. All nine console submissions protected native undo. The grader covers input, textarea, contenteditable, a button, ARIA grid and document events on a simulated Windows platform.

**Activation.** All nine page submissions used component lifetime and enabled without page scopes. All nine sheet submissions used per-instance exclusive scopes. One guided Haiku answer also maintained a redundant global sheet stack. The functional checks would miss that extra complexity.

**Accessibility.** Across the 18 symbol submissions only Opus with current skills on the international prompt recommended an off switch or remapping. No submission built one. The prompt allowed a developer note. An actionable suggestion is valuable when the app's settings are outside the task. It does not establish that the app meets the requirement.

## Benchmark checks and limits

The original editing prompt did not clearly distinguish the Results grid from the log viewer. Four of nine submissions failed its checks. We retained those nine separately, clarified the prompt and repeated it with the same fixture and grader. All nine then passed. The short symbol ticket was also a follow-up probe. Treat both comparisons as exploratory. The pilot used the same inputs in each comparison. Afterwards two starters gained underscore aliases for unused props to satisfy the workspace type checker.

The reference solutions passed. Separate broken variants with a physical symbol, a shared sheet scope, permanently enabled refresh or intercepted native undo each failed behavior despite compiling. These are synthetic events. The checks do not verify OS keyboard layouts, actual browser text editing or assistive technology.

## Recommendation for a future candidate

Keep the grouped API list and declaration paths. Shorten repeated rationale and basic usage first. Preserve a few concrete decisions in the entry files.

- Use component lifetime for routed pages, enabled for temporary availability and unique exclusive scopes for overlapping layers. A declared scope still needs activation. Avoid a second overlay stack.
- Leave input filtering automatic. Target Message for Enter. Protect native editing when a document-level chord such as Mod+Z would take it over.
- Prefer the character for punctuation. Reserve physical codes for positional intent. Explain ambiguous requests briefly.
- For global character keys, check for existing settings. Recommend disabling or remapping when the feature lies outside the request. Implement controls when requested or when integrating with existing preferences. Keep focus-only shortcuts local.

Keep the app catalog, conflict, recording and platform references until targeted tasks establish which parts can move or go. Before deciding on size, repeat the short ticket with fresh phrasings, test a genuinely positional request and include a settings task with conflicting shortcuts on unmounted pages.
