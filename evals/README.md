# Hotkeys skill playground

Run 21 explicit React tickets, 12 matching neutral tickets and three negative controls. Each round compares no guidance, release skills, API discovery and the current working tree skills. With all eight configurations, three repetitions cost 3,456 model calls. Each CLI uses the signed-in local account. The default model set remains Opus, Sonnet and Haiku 5.5 at low effort.

Use the pinned Node version and installed workspace dependencies. Start with the [playground tests](playground.test.mjs) and a separate calibration round. Historical [four-condition results](revised.md), [full trial 2](full.md) and the [product ticket pilot](tickets.md) use earlier prompts and graders.

```sh
pnpm --filter @tanstack/hotkeys build
pnpm --filter @tanstack/react-hotkeys build
node --test evals/playground.test.mjs
bash evals/round.sh 5 advanced
```

Use a new round number each time. The script rotates which arm runs first on successive rounds. To run one missing cell, use `node evals/playground.mjs console-focus discovery haiku 2`. Existing directories are protected against overwriting. Keep interrupted attempts outside the results directory when retrying. Start a new results directory after changing package builds, prompts, models or guidance.

## What the models see

The default usage mode prepends “Use TanStack Hotkeys for this feature.” to each of the 21 product tickets. The rest of the prompt contains the request, a neutral response format and the starter component. It leaves API selection to the model.

The adoption round removes that sentence on 12 tickets. It includes an editor with existing shortcuts, a changing toolbar, a composer, a mounted cheat sheet and an old listener to replace. Only the no-guidance arm lacks a package hint. The package is installed everywhere. Native submission, native button activation and a color palette test inappropriate adoption separately. A control passes when the implementation works without importing Hotkeys. The form test dispatches submit directly and does not simulate the browser's implicit submission algorithm.

The settings ticket retains the existing storage key `hotkeys`. Every temporary Studio project has the same React and Hotkeys versions in package.json and local package files. There is no installation task. The agent returns a single TSX file without compiler feedback. Read and search tools vary by CLI.

- **none** has no project guidance or skill files. The agent can discover the library in package.json or node_modules.
- **discovery** puts the React API inventory and declaration paths in AGENTS.md. This is an explicit package hint.
- **current** preserves the released Intent descriptions (core 0.49.0 and React 0.37.0), skills and references at `94d3cfed962a2596cc0595d6622f7a5a5194cbd9`. The API inventory also comes from that commit. It must exist in the local Git history.
- **revised** uses the working tree's descriptions, skills and references.

Both skill conditions use the installed Intent CLI to generate AGENTS.md. The historical baseline has three mappings. The adapter layout has two, with catalog and recording guidance inside the adapter. To support agents without shell access, the runner substitutes a Read path for each `intent load` command. The agent chooses whether to open the skill and its references.

## Model configurations

Set `HOTKEYS_EVAL_MODELS` to a space-separated list. Use the same set in each round. For example, to run all configurations after calibration, use a fresh results directory and the following commands.

```sh
export HOTKEYS_EVAL_MODELS="opus sonnet haiku luna luna-high terra neon kimi"
export HOTKEYS_EVAL_RESULTS="$PWD/.cache/new-comparison"
for round in 1 2 3; do
  for suite in usage adoption control; do
    bash evals/round.sh "$round" "$suite" || exit 1
  done
done
```

After inspecting the submissions, grade each round with `node evals/grade.mjs "$HOTKEYS_EVAL_RESULTS"/{usage,adoption,control}/*/*/1/*`, replacing 1 with the round number. Run `node evals/summary.mjs usage 1` for each suite and round with the same environment.

The [provider list](providers.mjs) pins the requested IDs. Claude Code uses restricted Read, Glob and Grep. Codex uses read-only execution with search and user config disabled. Antigravity uses sandboxed Gemini 4 Neon Low. OpenCode requests Kimi K3 through GitHub Copilot at the provider default and limits permissions to project reads and search. Keep the CLI accounts, settings, installed builds and working tree fixed. For a frozen snapshot, point `HOTKEYS_EVAL_SNAPSHOT` to a directory with `hotkeys` and `react-hotkeys` subdirectories containing package.json, dist and skills.

Each submission comes from a new temporary project. Claude and Codex receive the generated Intent mapping as instructions. Antigravity and OpenCode receive it before the ticket with a read-only instruction. This simulates an already loaded AGENTS.md. Neither native project-file discovery nor identical system instructions are guaranteed across CLIs. Check returned traces for unintended tools. Compare guidance within each configuration. Only Claude and Antigravity report the selected model directly in their initialization events. Missing output and provider errors have no grade. Archive interrupted attempts outside the results tree and retry only missing cells.

## Compare the same tickets with and without a library request

Run both rounds using a fresh trial number. To run just one neutral case, use `node evals/playground.mjs keyboard-help none haiku 2 adoption`. Omitting the last argument runs the usage version.

```sh
bash evals/round.sh 5 usage
bash evals/round.sh 5 adoption
# Inspect the submissions before executing them.
node evals/grade.mjs .cache/skill-evals/{usage,adoption}/*/*/5/*
node evals/summary.mjs usage 5
node evals/summary.mjs adoption 5
```

The optional trial number on the summary command isolates one round, requires exactly one result per ticket, model and guidance condition, and produces files such as `usage-5-summary.json`. Omitting it pools available trials for that suite, including partial pilots, and rejects mixed sets of conditions. Use a single trial for comparisons. With a trial number, the summary requires all configurations in `HOTKEYS_EVAL_MODELS`. If a provider stops partway through, set that variable to the complete configurations for the comparison and report partial runs separately.

For a follow-up on just the working tree skills, pass the arm to both commands, for example `bash evals/round.sh 6 usage revised` and, after grading, `node evals/summary.mjs usage 6 revised`. Use a separate trial number when skill bodies change. Results from a follow-up are exploratory because the preceding trial informed the changes.

Each mode has its own result directory. In all modes, `functionalPass` requires type checking and behavior. In usage mode, `pass` also requires a Hotkeys import retained after TypeScript removes unused and type-only imports. In adoption mode, manual solutions can pass and `usedHotkeys` measures adoption independently. A retained import alone cannot show whether the library handles the shortcut. Review mixed solutions for incidental use such as formatting only.

## Review and grade

Inspect each generated fixture before grading. The grader executes that code locally with the test runner's permissions. The private traces can contain local paths and session metadata. Keep them out of version control.

```sh
node evals/grade.mjs .cache/skill-evals/usage/{layout-symbols,shortcut-ticket,console-focus,page-lifetime,stacked-sheets}/*/5/*
node evals/summary.mjs advanced 5
```

The grader uses strict TypeScript with public imports and runs each submission separately through the React package's Vitest tests. Each directory includes a trace, source, run metadata, compiler and test logs, and a grade. The summary expects every condition in each generated group to be graded. It checks assistant model IDs and paired prompt hashes before writing `.cache/skill-evals/usage/advanced-5-summary.json`. CLI cost estimates include cache effects and are not invoices.

## Guide-based cases

Each [guide comparison](guides.md) uses four prompts. Read each task's grading section for the documentation links behind its checks. The models see only the request and starter. The local grader checks strict types and observable results. Treat implementation choices that are equivalent for the requested behavior as review observations.

- [Route conflicts](../packages/react-hotkeys/tests/skills/route-conflicts/task.md) tests the physical recorder against a global symbol, a same-scope sequence prefix and a reusable binding on another route. The catalog comes from the host.
- [Command palette](../packages/react-hotkeys/tests/skills/command-palette/task.md) checks suspended commands, deduplication, trigger counts and updates while the palette stays open.
- [Overlay Escape](../packages/react-hotkeys/tests/skills/overlay-escape/task.md) runs in Chromium via the workspace Playwright and esbuild dependencies. Install the matching Chromium build before using the browser grader. The other tasks run in Vitest with happy-dom.
- [Physical tools](../packages/react-hotkeys/tests/skills/physical-tools/task.md) checks key positions, element targets and labels when the supplied layout changes.

Run the calibration command first. It checks a public-import solution and a type-correct broken variant per task without invoking Claude. After generation, review the emitted code before running the last two commands.

```sh
node evals/check-guides.mjs
bash evals/round.sh 5 guides
node evals/grade.mjs .cache/skill-evals/usage/{route-conflicts,command-palette,overlay-escape,physical-tools}/*/5/*
node evals/summary.mjs guides 5
```

The results go to `.cache/skill-evals/usage/guides-5-summary.json`. Higher pass counts are better. Lower tool calls, input tokens and elapsed time are better for comparable results. Label these directions on charts.

## Harder cases

See the [first comparison](advanced.md). The prompts adapt Studio's shared refresh keys, side sheets and shortcut reference, plus input filtering and layout issues from open-source apps.

- [Page lifetime](../packages/react-hotkeys/tests/skills/page-lifetime/task.md) switches between mutually exclusive pages and checks the inspector during loading. Look for unnecessary scope management.
- [Stacked sheets](../packages/react-hotkeys/tests/skills/stacked-sheets/task.md) mounts two siblings with identical names. The grader probes both callbacks and a separate page shortcut through each transition. Check for a second hand-built stack.
- [Console focus](../packages/react-hotkeys/tests/skills/console-focus/task.md) uses the [editing fixture and grader](../packages/react-hotkeys/tests/skills/editing-keys). Inspect the recorded inputOverrides alongside behavior. Undo needs protection. The other keys work with defaults and a textarea target.
- [Layout symbols](../packages/react-hotkeys/tests/skills/layout-symbols/task.md) and the [short ticket](../packages/react-hotkeys/tests/skills/shortcut-ticket/task.md) share a starter. The international request requires the typed question mark. The ambiguous short ticket accepts a consistent character or physical binding with the corresponding label.
- Review note.md and fixture.tsx separately. For global character keys, distinguish an actionable recommendation, an existing setting wired up, a new UI control, and silence. Do not reward unsolicited settings UI or treat advice as proof of conformance.

The default summary covers the harder round. Use `node evals/summary.mjs editing` for the page-wide grid prompt and `node evals/summary.mjs baseline` for the three baseline tickets. Run them with `bash evals/round.sh 5 baseline` or run the original grid case with `bash evals/round.sh 5 ambiguous`. The [earlier two-condition pilot](baseline.md) used the old prompts. Keep the arms of each task on the same revision and prompt. Do not pool different prompts or revisions as repetitions.

## Earlier cases

- [Editor](../packages/react-hotkeys/tests/skills/editor-shortcuts/task.md) tests Save, focus, Escape and cleanup. Review how the implementation handles multiple dialog instances.
- [Settings](../packages/react-hotkeys/tests/skills/shortcut-settings/task.md) tests inactive pages, rebinding, override storage and module reload. Review conflict handling and feedback separately. The grader accepts compact and spaced Mac keycaps and Command or Cmd text. It checks the saved action ID and tests restoring the binding without prescribing a serialized key format.
- [Keyboard help](../packages/react-hotkeys/tests/skills/keyboard-help/task.md) checks global activation, search typing, a visible label, the original button and cleanup. Review every submission for a user-accessible off switch or remapping control, plus accurate shortcut metadata. The off-switch test validates the reference solution only.

The summary records runtime Hotkeys imports, direct keyboard event listeners and JSX key handlers independently. Review the submitted code to confirm usage. It also records successful Read calls for the root manifest and individual skills. Grep and Glob can expose a dependency without a direct Read. The other API text matches are review hints. Report accessibility separately even if every functional test passes. Real browser focus, assistive technology and international layouts need additional cases.

## Compare declaration comments under API discovery

The [JSDoc experiment](jsdoc.md) uses `HOTKEYS_JSDOC=control` and `HOTKEYS_JSDOC=candidate`. Both require the discovery arm. Use a fresh cache namespace for a new comparison. Keep the existing trial directories intact.

1. Build the original packages. For both `hotkeys` and `react-hotkeys`, copy the package manifest and dist directory into `.cache/jsdoc/control/<package>/`.
2. Copy control to `.cache/jsdoc/candidate/`. Rebuild with the new comments and replace only the changed declaration files in candidate. Verify that stripping JSDoc makes each pair identical and that no other files differ. Keep the same inventory, fixtures and graders throughout.
3. Run each model, mode and ticket twice per trial, once per variant. Alternate which goes first by ticket, model and trial. For example, a single pair uses the following commands after inspecting the generated answers before grading.

```sh
for variant in control candidate; do
  HOTKEYS_JSDOC=$variant node evals/playground.mjs console-focus discovery sonnet 1 usage
done
node evals/grade.mjs .cache/jsdoc/runs/{control,candidate}/usage/console-focus/sonnet/1/discovery
```

After a full suite, run `HOTKEYS_JSDOC=candidate node evals/summary.mjs usage 1 discovery` for each variant, suite and trial. Compare prompt and guidance hashes across pairs. The summary distinguishes successful declaration reads from specific passages returned by Read or Grep. The fragments in `signals.mjs` identify this revision only. Update them for future wording and check that they never match the control. Tool output can show that an agent had access to a sentence. It cannot tell us how much weight the agent gave it.

## Separate implementation quality from API choices

[Observations](observations.mjs) track evidence of using the relevant APIs for the eight feature tickets. These signals cover a platform object, alternates, bulk registration, raw objects, scoped sending and undo, mounted registrations, display and ARIA hooks, and migration away from listeners. Check shared options separately. Alias resolution is limited to direct imports and simple local variables. A different valid design can pass behavior even when this signal is absent.

Grade required control behavior in the tests. Review optional accessibility suggestions in the developer note separately from code that adds persistence or character-key settings. A flag is a review candidate, never an automatic failure. Track redundant input overrides independently of whether the action works. For native controls review manual handlers as well as imports.

Read evidence includes manifests, individual skills, reference names, declaration files and JSDoc snippets. Codex file reads are inferred from successful commands. Antigravity omits file contents, so its JSDoc exposure is unknown. Read evidence does not prove attribution. Token and cost accounting differ by provider. Treat missing costs as unknown. Compare elapsed time only at similar concurrency.
