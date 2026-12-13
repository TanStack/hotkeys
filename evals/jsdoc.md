# Does JSDoc reach coding agents?

We compared two builds of core 0.49.0 and React 0.37.0. Both supplied the same API inventory and declaration paths through project context. Neither included skills or references. We changed only JSDoc in four declaration files. The package manifests, JavaScript and starter code stayed identical. TypeScript quick info on a React `useHotkey` options object showed the new core `ignoreInputs` recommendation.

Each Claude 5.5 model at low effort received 13 explicit and eight neutral tickets three times per condition. The [runner](README.md) used Claude Code 2.1.346, fresh projects, read-only tools and no compiler feedback. We alternated the order of conditions within pairs. Neutral tickets omit the request to use Hotkeys, but the inventory still names it.

An encounter means that a successful Read or Grep returned a distinctive fragment of the changed advice. The trace check excludes model-generated explanations, requests, file listings and errors. A partial result may omit the marked phrase. Reading the entire hook declaration also exposes advice unrelated to the ticket.

The primary measure is the first submission's pass rate on explicit tickets. Neutral behavior can pass with a manual listener. We reviewed direct `ignoreInputs` assignments separately, since leaving native Undo alone can require `true`. A calibration run confirmed the grader accepted that override and rejected a compiling version that intercepted Undo in Search.

## Results

All 189 pairs had identical prompts, manifests and inventory text. All 378 submissions were graded. Higher counts are better for the following outcomes.

| Model  | Explicit pass ↑ /39 | Neutral use ↑ /24 | Neutral pass ↑ /24 | Neutral use and pass ↑ /24 |
| ------ | ------------------: | ----------------: | -----------------: | -------------------------: |
| Opus   |             36 → 36 |           24 → 24 |            24 → 24 |                    24 → 24 |
| Sonnet |             33 → 31 |           24 → 23 |            19 → 22 |                    19 → 21 |
| Haiku  |             29 → 35 |             0 → 2 |            17 → 17 |                      0 → 2 |
| Total  |            98 → 102 |           48 → 49 |            60 → 63 |                    43 → 47 |

Values run from original to revised. Explicit passes by repetition were 33 → 34, 34 → 34 and 31 → 34 out of 39. Eight explicit pairs improved and four regressed. Neutral behavior improved in five pairs and regressed in two. Repeating the same tickets limits generalization. The four additional explicit passes are a small gain with mixed results across models.

## What reached the model

These counts describe exposure in the 189 revised sessions. They have no preferred direction.

| Model  | Opened a declaration | Any revised passage | Advice to omit ignoreInputs |
| ------ | -------------------: | ------------------: | --------------------------: |
| Opus   |                   59 |                  61 |                          42 |
| Sonnet |                   55 |                  52 |                          22 |
| Haiku  |                   39 |                  37 |                          10 |
| Total  |                  153 |                 150 |                          74 |

Read alone exposed the text in 92 sessions, Grep alone in six and both in 52. No control matched the fragments. The React hook's punctuation example appeared in 110 sessions and the core chord example in 26, with some overlap. The default input advice appeared on 20 of 27 console attempts. The scoped provider naming reminder appeared in 31 sessions overall.

- The terse shortcut request improved from 7/18 to 12/18 across both modes. All 11 revised attempts that saw the punctuation advice passed, as did one of seven that missed it. Sonnet missed it on all three explicit attempts and used an invalid binding each time. Across all tickets the compiler flagged shifted slash or question mark in nine original and four revised submissions. Agents chose what to inspect, so these associations cannot establish causality.
- Console behavior stayed at 15/27. The ambiguous version passed 1/9 then 0/9. All nine revised failures involved ArrowDown. The clearer explicit version passed 8/9 then 9/9. Both versions of the page lifetime experiment passed 9/9 without adding scopes. Stacked sheets improved from 8/9 to 9/9.
- We removed direct `ignoreInputs` assignments from copies of passing answers while preserving `true` for Mod+Z. All 32 original and 23 revised answers with these extra registration options still passed. We excluded one recorder-only override per condition because it has a different default. These checks cannot rule out differences outside the tested interactions. Both conditions set the Undo exception in 24 of 27 console attempts.
- Both neutral editor regressions were manual Haiku implementations that missed platform-specific Save behavior. Neither used Hotkeys.

Across 189 sessions per condition, tool calls fell from 1,430 to 1,398 and estimated cost fell from $30.35 to $29.10. Input tokens including cache increased from 13,457,474 to 13,532,960. Output tokens fell from 660,701 to 630,422. Lower is preferable for each resource at equal quality.

Keep the JSDoc for developers and agents. Preserve the brief symbol warning in skill guidance until an independent test establishes that agents reliably find it. The next comparison should hold these declarations fixed and vary only the skill guidance.
