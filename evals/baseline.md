# Current Hotkeys skills versus no skills

12 December 2026, library commit `cdadaa2d2`, Claude Code 2.1.346, low effort. Three React tasks, three attempts per task and condition. The [playground](README.md) supplied the relevant entry files directly. Both groups could inspect the installed builds. Each submission got one shot without compiler feedback.

**The current skills saved work. This pilot found no improvement in the number of working submissions.** Across 18 matched pairs there were 16 ties where both passed, two wins for no skills and zero wins for current skills. Both losses came from Sonnet on the same task. Three distinct prompts give too little evidence to conclude that the skills hurt Sonnet or that Opus no longer needs them.

| Model and condition | Strict types and behavior | Tool calls | Summed session seconds | CLI estimate |
| ------------------- | ------------------------: | ---------: | ---------------------: | -----------: |
| Opus 5.5 without    |                       9/9 |        131 |                  260.3 |        $4.00 |
| Opus 5.5 current    |                       9/9 |         40 |                  141.4 |        $1.46 |
| Sonnet 5.5 without  |                       9/9 |         64 |                  153.4 |        $0.79 |
| Sonnet 5.5 current  |                       7/9 |         14 |                   88.6 |        $0.32 |

Median calls fell from 10 to 2 and median session duration from 19.9 to 10.3 seconds. Total reported input tokens including cache reads and writes fell from 1,492,597 to 688,334. Output tokens fell from 52,426 to 30,378. Repeated context counts each time. Cache reuse and concurrent execution affect cost and timing. These CLI estimates include auxiliary activity and do not represent a bill.

## What changed in the code

- **Editor.** All 12 passed. Five of six with skills used a unique exclusive scope per dialog. Without skills, Opus used a fixed scope name three times and Sonnet used enabled flags three times. The task exercises one dialog. It cannot establish how stacked dialogs behave.
- **Settings.** All six with skills consulted both the React catalog example and the recording reference. All six used findConflicts, compared with four without. Sonnet's second guided attempt declared editor and reports scopes without activating them. The UI looked populated but neither action fired. Removing just those declarations fixed the grader. Its third guided attempt passed behavior but widened the binding to string for formatForDisplay. Removing just the cast fixed TypeScript. These diagnostic reruns are excluded from the scores.
- **Keyboard help.** All 12 opened help, kept search typing intact and preserved the button. None offered a way to disable or remap the global character shortcut. None of the six guided attempts opened the display and accessibility reference. Four guided and five unguided answers included aria-keyshortcuts. That attribute does not address accidental activation. The accessibility finding comes from reviewing the submitted code separately from the functional tests.

## What to test next

Keep the API discovery guidance in the baseline. Add held-out prompts for nested overlays and unmounted conflicts. For the next controlled experiment, test a single inline character-key rule while holding the API list and examples fixed. Separately test a warning that declaring a scope does not activate it. Keep these experiments separate from shortening the skills. Normal Intent discovery, browser and screen reader behavior, other adapters and agent self-correction remain untested.
