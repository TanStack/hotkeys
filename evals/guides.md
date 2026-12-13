# Guide-based Hotkeys benchmark

All 36 submissions passed type checking and behavior. The current skills reduced tool calls by a third compared with no skills. The API index used the fewest input tokens. This round gives us evidence about lookup effort, but no way to choose a winner on correctness.

We ran one low-effort trial per task, model and condition using Claude Opus, Sonnet and Haiku 5.5. Each model passed four out of four tasks in each condition. The [playground](README.md) supplies guidance directly, so this measures what happens after loading it. It does not measure whether the agent would find it.

| Guidance       | Passes ↑ | Tool calls ↓ | Input tokens ↓ | Output tokens ↓ | Total seconds ↓ |
| -------------- | -------: | -----------: | -------------: | --------------: | --------------: |
| None           |    12/12 |          126 |      1,219,289 |          47,010 |           317.4 |
| API index      |    12/12 |          102 |      1,015,527 |          45,398 |           293.4 |
| Current skills |    12/12 |           84 |      1,162,024 |          42,233 |           277.0 |

Higher is better for passes. Lower is better for comparable work on the other metrics. Counts are totals across 12 submissions per row. Input includes cache reads and writes. Time sums individual CLI durations and can vary with service load.

## What the guides changed about grading

The task files link to the relevant guides. Agents see the request and starter, while the grader checks observable behavior. A recommendation about implementation alone does not disqualify a working solution.

- [Route conflicts](../packages/react-hotkeys/tests/skills/route-conflicts/task.md). A physical press can conflict with a character shortcut on an unmounted page. The grader also checks a sequence prefix and permits reuse across unrelated scopes. A blanket ban on duplicate keys fails.
- [Command palette](../packages/react-hotkeys/tests/skills/command-palette/task.md). Paused commands can still run from the palette. Disabled ones disappear. Alternates share an entry, while two actions with identical labels stay distinct. Calling the callback directly loses trigger accounting.
- [Overlay Escape](../packages/react-hotkeys/tests/skills/overlay-escape/task.md). Real Chromium must emit native cancel and close events. A consumed Escape must leave both the custom inspector and the page alone. The next Escape closes only the inspector.
- [Physical tools](../packages/react-hotkeys/tests/skills/physical-tools/task.md). A requested physical position must survive a layout change. The label follows the supplied map and focus must stay within the drawing surface for shortcuts to fire.

The [calibration script](check-guides.mjs) accepted all four references and rejected four compiling mistakes. During calibration, the palette and conflict tests loaded separate React contexts for the host and the public package. We made the host and submission share an instance and regraded all 18 saved submissions. Type checks still use the public declarations.

We also regraded the earlier [ambiguous shortcut ticket](../packages/react-hotkeys/tests/skills/shortcut-ticket/task.md). Either a character or a physical position with a consistent label fits the short request. Sonnet's API-index answer now passes, bringing that condition to 14/15 in the [earlier round](advanced.md). Explicit character and position requests still have separate, strict tests.

## What to try next

Four of nine overlay submissions queried the document to detect overlays (two without skills, one with the index, one with current skills). The [overlay guide](../docs/guides/ui-libraries-and-overlays.md) explains when focus already gives the library enough information. These guards were redundant here. A follow-up should leave a non-modal dialog mounted elsewhere and explicitly require page Escape to work outside it. That would distinguish overbroad guards from harmless extra code.

These requests spell out much of the desired behavior. Try a less prescriptive app repair with the same user-visible requirements and repeat trials before cutting guidance. Keep the API index as a separate comparison. Its lower input usage did not translate into the fewest lookups.
