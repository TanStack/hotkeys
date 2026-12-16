# TanStack Hotkeys — Skill Spec

TanStack Hotkeys is a type-safe keyboard shortcut library with a framework-agnostic core (`@tanstack/hotkeys`) and adapters for React, Preact, Solid, Vue, Svelte, Angular, Lit, Alpine, Ember, and Octane. It owns listeners, platform modifiers, layout matching, input filtering, browser defaults, key repeat, scopes, a shortcut catalog (app hotkeys), recording, and held-key state.

The skills teach agents to use those APIs directly. The core skills hold the framework-neutral rules and the workarounds to replace; each adapter skill holds its bindings, reactivity rules, and framework-specific mistakes.

## Domains

| Domain             | Description                                                                                          | Skills                                                                                                                                                 |
| ------------------ | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Hotkeys            | Registering, matching, scoping, and labeling shortcuts, and the keyboard behavior the library owns   | hotkeys-core                                                                                                                                           |
| App hotkeys        | One catalog of every shortcut for cheat sheets, rebinding, conflict checks, and saved custom hotkeys | app-hotkeys                                                                                                                                            |
| Framework bindings | Adapter APIs, reactivity rules, provider or manager scopes, element targets                          | react-hotkeys, preact-hotkeys, solid-hotkeys, vue-hotkeys, svelte-hotkeys, angular-hotkeys, lit-hotkeys, alpine-hotkeys, ember-hotkeys, octane-hotkeys |

## Skill Inventory

| Skill           | Type      | Domain             | What it covers                                                                                                                                                       | Failure modes |
| --------------- | --------- | ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- |
| hotkeys-core    | core      | hotkeys            | Direct-API guidance, sensible defaults & overrides, enabled/lifetime/scope/target, choosing-hotkeys/scopes-and-overlays/display-and-accessibility/testing references | 12            |
| app-hotkeys     | core      | app-hotkeys        | Declarations, provider, registration, custom hotkeys, persistence, conflicts, recording reference                                                                    | 8             |
| react-hotkeys   | framework | framework-bindings | Hooks, refs, providers, dialog scopes, app hotkey wiring                                                                                                             | 2 + shared    |
| preact-hotkeys  | framework | framework-bindings | Same as React with Preact imports                                                                                                                                    | 2 + shared    |
| solid-hotkeys   | framework | framework-bindings | Primitives, accessor options, signal targets                                                                                                                         | 2 + shared    |
| vue-hotkeys     | framework | framework-bindings | Composables, refs and getters, component-ref targets, provideHotkeysContext, recorder refs                                                                           | 4 + shared    |
| svelte-hotkeys  | framework | framework-bindings | Getter options, attachments, setHotkeysContext, reactive getters                                                                                                     | 3 + shared    |
| angular-hotkeys | framework | framework-bindings | Inject functions, signal options, provideHotkeys scopes, per-instance scope tokens                                                                                   | 4 + shared    |
| lit-hotkeys     | framework | framework-bindings | Decorator, controllers, manager scopes, decorator mode                                                                                                               | 4 + shared    |
| alpine-hotkeys  | framework | framework-bindings | Owners, $hotkeys magic, getter options, manager scopes                                                                                                               | 3 + shared    |
| ember-hotkeys   | framework | framework-bindings | Template helpers, modifiers, owner-bound readers, manager scopes                                                                                                     | 3 + shared    |
| octane-hotkeys  | framework | framework-bindings | Hooks in .tsrx, ref and element-state targets, providers                                                                                                             | 2 + shared    |

"Shared" failure modes are listed under hotkeys-core, app-hotkeys, and lit-hotkeys with a `skills` list in `domain_map.yaml`: hand-written listeners, facades, topmost-dialog tracking, reused exclusive scope names, registering an app hotkey's value, and loading custom hotkeys late.

## Failure Mode Inventory

### hotkeys-core (12 failure modes)

| #   | Mistake                                                                              | Priority | Source                                                 | Cross-skill?                      |
| --- | ------------------------------------------------------------------------------------ | -------- | ------------------------------------------------------ | --------------------------------- |
| 1   | Reading key events instead of registering hotkeys                                    | HIGH     | docs/guides/sensible-defaults.md                       | all framework skills              |
| 2   | Widening hotkeys to `string` in a wrapper facade and casting                         | HIGH     | Maintainer report, 2026-10-18 / 12-07                  | app-hotkeys, all framework skills |
| 3   | Disabling sensible defaults (`preventDefault`, `stopPropagation`, `ignoreInputs`)    | HIGH     | docs/guides/inputs-and-browser-defaults.md; 2026-12-07 | —                                 |
| 4   | Disabling a hotkey without `preventDefault: 'always'` when browser must stay blocked | HIGH     | docs/guides/inputs-and-browser-defaults.md             | —                                 |
| 5   | Tracking the topmost dialog with enabled                                             | HIGH     | issue #42                                              | all framework skills              |
| 6   | Reusing one exclusive scope name                                                     | HIGH     | src/hotkey-manager.ts                                  | all framework skills              |
| 8   | Toggling without requireReset                                                        | MEDIUM   | sensible-defaults.md                                   | —                                 |
| 9   | Letters for position-based controls                                                  | MEDIUM   | sensible-defaults.md                                   | —                                 |
| 10  | Expecting extra modifiers to match                                                   | MEDIUM   | sensible-defaults.md, runtime probe                    | —                                 |
| 11  | Non-focusable element target                                                         | MEDIUM   | sensible-defaults.md                                   | —                                 |
| 12  | A second copy of @tanstack/hotkeys                                                   | MEDIUM   | src/_manager-ref.ts                                    | —                                 |
| 13  | Testing without a fixed platform                                                     | MEDIUM   | src/platform.ts, runtime probe                         | —                                 |

### app-hotkeys (11 failure modes)

| #   | Mistake                                          | Priority | Source                             | Cross-skill?         |
| --- | ------------------------------------------------ | -------- | ---------------------------------- | -------------------- |
| 1   | Keeping a parallel shortcut registry             | HIGH     | guides/app-hotkeys.md              | —                    |
| 2   | Registering the app hotkey value                 | HIGH     | src/adapter.ts, task check         | all framework skills |
| 3   | Loading custom hotkeys after the provider exists | HIGH     | src/app-hotkeys.ts, every provider | all framework skills |
| 4   | Ignoring setCustomHotkey conflicts               | HIGH     | src/app-hotkeys.ts                 | —                    |
| 5   | Saving the effective list                        | MEDIUM   | guides/app-hotkeys.md, task check  | —                    |
| 6   | Sharing keys without declared scopes             | MEDIUM   | src/app-hotkeys.ts                 | —                    |
| 7   | A recorder built from keydown events             | HIGH     | guides/custom-hotkey-recording.md  | —                    |
| 8   | Rewriting recorded physical bindings             | MEDIUM   | sensible-defaults.md               | —                    |
| 9   | A palette that keeps its own action map          | HIGH     | src/hotkey-manager.ts (trigger)    | hotkeys-core         |
| 10  | Declaring a copy of a shared hotkey per page     | MEDIUM   | src/adapter.ts (call-site meta)    | —                    |
| 11  | Splitting declarations with `satisfies`          | MEDIUM   | src/app-hotkeys.ts (nested define) | —                    |

### Framework skills

| Skill           | Mistakes                                                                                                                                                                                                                      |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| react-hotkeys   | ref.current as target (HIGH, task check); hotkey above its own provider (HIGH, task check)                                                                                                                                    |
| preact-hotkeys  | ref.current as target (HIGH); hotkey above its own provider (HIGH)                                                                                                                                                            |
| solid-hotkeys   | plain options object (HIGH); unassigned element variable as target (HIGH)                                                                                                                                                     |
| vue-hotkeys     | ref.value instead of the ref (HIGH); provider in the same component (HIGH); nested recorder refs in templates (MEDIUM); component ref without a single root (MEDIUM)                                                          |
| svelte-hotkeys  | plain options object (HIGH); destructuring reactive getters (HIGH); hotkeys before setHotkeysContext (HIGH)                                                                                                                   |
| angular-hotkeys | @HostListener (HIGH); plain options object (HIGH); shared exclusive scope across instances (HIGH); outside an injection context (MEDIUM); plain fields in a root-service callback (MEDIUM); scope in Route.providers (MEDIUM) |
| lit-hotkeys     | unreleased manager scope (HIGH, also alpine and ember); instance state in decorator options (MEDIUM); removeController instead of dispose() (MEDIUM) (HotkeyController auto-add and standard `@hotkey` retired)               |
| alpine-hotkeys  | owner never destroyed (HIGH); createHotkeysScope mistaken for a scope (HIGH); plain options object (HIGH)                                                                                                                     |
| ember-hotkeys   | unbound method callback (HIGH); string sequence in a template (MEDIUM); createHotkeysScope mistaken for a scope (HIGH)                                                                                                        |
| octane-hotkeys  | ref object for an element that mounts later (HIGH); hooks in loops (MEDIUM)                                                                                                                                                   |

## Tensions

| Tension                                          | Skills                     | Agent implication                                                                               |
| ------------------------------------------------ | -------------------------- | ----------------------------------------------------------------------------------------------- |
| Component lifetime versus one catalog            | hotkeys-core ↔ app-hotkeys | Agents move callbacks into a central registry, or build cheat sheets from live registrations    |
| Hotkeys written differently that one press fires | app-hotkeys                | Without the recorder's context, a rebinding to Shift+/ passes `findConflicts` and overrides `?` |

## Cross-References

| From                 | To           | Reason                                                             |
| -------------------- | ------------ | ------------------------------------------------------------------ |
| each framework skill | hotkeys-core | Required: hotkey format, defaults, workaround table                |
| each framework skill | app-hotkeys  | Its app hotkeys reference shows wiring; app-hotkeys owns the rules |
| app-hotkeys          | hotkeys-core | Same hotkey format, scopes, and registration rules                 |

## Subsystems & Reference Candidates

| Skill                | Subsystems | Reference files                                                           |
| -------------------- | ---------- | ------------------------------------------------------------------------- |
| hotkeys-core         | —          | choosing-hotkeys, scopes-and-overlays, display-and-accessibility, testing |
| app-hotkeys          | —          | recording                                                                 |
| each framework skill | —          | app-hotkeys (framework wiring)                                            |

## Remaining Gaps

| Skill                                 | Question                                                                                                                                        | Status   |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| app-hotkeys                           | Should conflict checks treat `Mod+[KeyP]` as overlapping `Mod+P`? Today a recorded physical binding never conflicts with a logical declaration. | open     |
| lit-hotkeys                           | Document that `@hotkey` needs `experimentalDecorators`, or support standard decorators                                                          | open     |
| octane-hotkeys                        | `docs/installation.md` says Octane 0.1.36 within 0.1; the peer range is `>=0.12.0`                                                              | resolved |
| framework skills except react-hotkeys | No executable task checks yet                                                                                                                   | open     |
| all                                   | Fresh-consumer and discovery evaluations not run                                                                                                | open     |

## Recommended Skill File Structure

- **Core skills:** `packages/hotkeys/skills/hotkeys-core` and `packages/hotkeys/skills/app-hotkeys`. Every adapter depends on `@tanstack/hotkeys`, and Intent discovers skills in transitive dependencies, so consumers of any adapter get them.
- **Framework skills:** one per adapter package, named `<framework>-hotkeys` so names stay unique when skills from several libraries are installed side by side.
- **Lifecycle and composition skills:** none in this batch.
- **Reference files:** conditional detail only, each linked from its skill with a reading condition.

## Composition Opportunities

| Library           | Integration points                     | Composition skill needed?                            |
| ----------------- | -------------------------------------- | ---------------------------------------------------- |
| TanStack Router   | Navigation hotkeys, route-level scopes | No; the core and framework skills cover registration |
| TanStack Devtools | Hotkeys devtools panel                 | No; one line per framework skill                     |

## Coverage and batch history

### Batch 1 — 2026-10-18 — initial skills

- **Scope:** the basics and pitfalls of registering hotkeys, scopes, display, app hotkeys, recording, and testing, for the core package and all ten adapters. Devtools packages, the `@tanstack/hotkeys/adapter` entry point for adapter authors, and the formatter's layout-map options are out of scope.
- **Source:** commit `ad56a4b0` (`@tanstack/hotkeys` 0.16.0; React, Preact, Solid, Vue, Svelte, Angular 0.15.0; Lit 0.16.0; Alpine and Ember 0.4.0; Octane 0.5.0). Intent 0.5.5.
- **Maintainer decisions:**
  - Skills teach basic patterns, then the mistakes and workarounds agents produce. Agents tend to build facades and wrappers around the library; the skills point to the native API for each workaround.
  - Keep volume low. Exact signatures come from the installed `.d.ts` files, not from the skills. Conditional detail lives in references.
  - Package-only distribution (`distribution: none`). Repository distribution can be added later with `maintainer setup --distribution repo`.
- **Authoring decisions:**
  - Framework-neutral rules have one home in the core skills; framework skills require `@tanstack/hotkeys#hotkeys-core` and keep only their own bindings and mistakes.
  - Skill names carry the package name (`react-hotkeys`, not `react`) so flattened installs don't collide with other libraries' skills.
  - Link only to installed skills and their bundled references. Keep guide paths in source metadata for maintainer review.
- **Checks:**
  - `intent validate` passes for all 12 skills.
  - Intent's example checker resolves bare imports from the repository root, where no framework is installed, and compiles with `jsx: preserve` and standard decorators. Fences it can't check are marked `no-check`: Preact and Solid JSX with provider children, Lit classes that extend `LitElement`, and Alpine components that use magics. Every `ts` and `tsx` fence, including those, also type-checks inside a matching project in `examples/` (only names omitted on purpose were tolerated).
  - Executable task checks: `packages/react-hotkeys/tests/skills/editor-shortcuts` and `packages/react-hotkeys/tests/skills/shortcut-settings`. Each grader accepts the expected solution and rejects the starting fixture and every listed mistake for the documented reason.
  - Runtime probes on 2026-10-18 confirmed: aliases such as `ctrl+k` parse; comma lists keep only the first chord; string sequences never match; extra modifiers never match; disabled hotkeys don't call `preventDefault`; the recorder records `Mod+[KeyS]`-style physical bindings; happy-dom on macOS detects `windows`; app hotkey and live conflict checks don't match `Mod+[KeyP]` against `Mod+P`, and both registrations fire on Command+P.
  - Not run: fresh-consumer sessions and discovery evaluations.
- **Remaining work:** the gaps above, task checks for the other adapters, and a fresh-consumer run of both React tasks.

### Batch 1 revision — 2026-10-18 — maintainer review

- **Maintainer decisions:**
  - Cut content an agent already knows or the tooling reports. Invalid hotkey strings are TypeScript errors, so the syntax pitfall and the other-library syntax reference were removed.
  - Don't mention the hotkey manager where the adapter has a provider: use the adapter's hooks and functions. Lit, Alpine, and Ember keep `activateScope`, because they have no provider for scopes.
- **Changes:** `hotkeys-core` went from 293 to 73 lines: the vanilla setup, defaults table, hotkey format, display section, and code-pair mistakes were replaced by the workaround table, the on/off order, and one-line pitfalls. The `sequences` and `from-other-libraries` references were folded into two pitfalls and deleted. `scopes` and `testing` dropped manager code. `app-hotkeys`, the recording reference, every framework skill, and every framework app hotkeys reference were trimmed the same way. Total skill content fell from 4,529 to 1,767 lines.
- **Failure modes retired:** other-library hotkey syntax (TypeScript reports it) and React's manager-in-`useEffect` (dropped so the skills don't introduce the manager). Unreleased manager scopes moved from hotkeys-core to the Lit, Alpine, and Ember skills.
- **Checks:** `intent validate` passes; every fence type-checks in its example project; the React task checks still pass.

### Batch 1 revision 2 — 2026-10-19 — full API lists

- **Maintainer decision:** each framework skill lists every hook and function its adapter defines, with one sentence on what each is for, so agents see the whole surface before reaching for a workaround. The `.d.ts` files stay the source for signatures and options.
- **Changes:** the short task-to-API table in each of the 10 framework skills became an `## API` table with one row per export, 127 in all. Lit, Alpine, and Ember also list the two core calls they need, `provideAppHotkeys` and `getHotkeyManager().activateScope`; Alpine lists its 12 owner methods separately. Each table ends with a note that the adapter re-exports `@tanstack/hotkeys`. Core functions aren't repeated in each skill.
- **Source sync:** the AltGr fix (#193) changed `hotkey-recorder.ts` and the AltGr notes in `docs/guides/sensible-defaults.md`. No skill covers AltGr, so `hotkeys-core` and `app-hotkeys` are unchanged.
- **Checks:** a TypeScript export listing confirmed every adapter export appears in its skill; `intent validate` passes.

### Batch 1 revision 3 — 2026-11-08 — Lit controller cleanup

- **Source change:** every Lit controller gained `dispose()`, which runs `hostDisconnected()` and removes the controller from its host. `@hotkey` on a subclass override now replaces the parent's hotkeys for that method instead of registering a second time.
- **Changes:** `lit-hotkeys` gained two pitfalls: remove a controller with `dispose()`, not `removeController`; and decorating an override replaces the parent's hotkeys. `domain_map.yaml` records the `removeController` failure mode.
- **Checks:** both pitfalls are covered by `packages/lit-hotkeys/tests/lifecycle.test.ts` and `decorators.test.ts`.

### Batch 1 revision 4 — 2026-11-08 — Angular change detection

- **Source sync:** `injectHotkeys` and `injectHotkeyRecorder` now mark the registering component for check after each callback (`src/_zone.ts`), so plain field changes render in OnPush components and zoneless apps. Keys that fire no hotkey still don't run change detection.
- **Changes:** `angular-hotkeys` gained one pitfall: a service outside any component, such as a root service, has no component to mark, so its hotkeys should change signals. The Angular failure modes in `domain_map.yaml` and the table above list it. `skill_tree.yaml` is unchanged.
- **Checks:** `packages/angular-hotkeys/tests/change-detection.test.ts` and `tests/zone.test.ts` cover zone and zoneless, Default and OnPush, field and signal callbacks, the recorder, and a root service. `intent validate` passes. Not run: fresh-consumer sessions.

### Source sync — 2026-11-08 — element targets that aren't ready yet

- **Source:** branch `fix/unset-element-targets` from `06ce5e34`. `prepareHotkeyDefinitions` now treats a `target` that is set to `undefined`, or a `resolveTarget` result of `undefined`, like `null`: the hotkey waits. Only an omitted `target` listens on `document`. Vue unwraps a component ref to its root element when the ref is set (a fragment or text root waits; a root added later is not followed). Octane accepts ref objects as `target`, like React.
- **Changes:** the Angular, Solid, and Octane skills no longer say an undefined target means `document`; Octane drops "targets are elements, not ref objects" for a mounts-later pitfall; Vue gains a component-ref pitfall. `domain_map.yaml` mechanisms for React, Preact, Solid, Angular, and Octane follow the new rule, and Vue gains one failure mode. React, Preact, Lit, and core skills were reviewed with no change: their target guidance still holds.
- **Checks:** `intent validate` passes; adapter tests cover each case (core, React, Preact, Vue, Solid, Angular, Octane). Not run: fresh-consumer sessions.

### Batch 1 revision 5 — 2026-11-08 — Angular recorder defaults and route scopes

- **Source sync:** `injectHotkeyRecorder` now reads the provider's `hotkeyRecorder` defaults on each options sync instead of copying them at injection, so signal-driven defaults reach the recorder. `injectDefaultHotkeysOptions()` still returns the defaults at injection time; its JSDoc now says so and points to `injectHotkeysContext().defaultOptions` for tracked reads. Changing its return type to a signal was left as an API decision.
- **Changes:** `angular-hotkeys` gained one pitfall: a scoped `provideHotkeys` in `Route.providers` outlives navigation, because by default the router keeps route injectors. The pitfall and the guide name `withAutoCleanupInjectors()` as an alternative, with its Angular 22.2 floor and its `shouldDestroyInjector` requirement. The Angular failure modes in `domain_map.yaml` and the table above list it. `skill_tree.yaml` is unchanged.
- **Checks:** `packages/angular-hotkeys/tests/reactive-options.test.ts` covers a signal-driven provider recorder default. A scratch router test on `@angular/router` 22.2.5 (not committed, because the package has no router dependency) showed the route scope suspending another page's hotkey after navigation, and `withAutoCleanupInjectors()` ending it. `intent validate` passes. Not run: fresh-consumer sessions.

### Source sync — 2026-11-11 — recorded hotkeys and conflict checks

- **Source:** branch `fix/recorder-logical-conflicts` from `94358d54`. The recorder's default is now `recordBy: 'auto'`: it writes a press by name where it has one (`Mod+S`) and by position otherwise (Shift with a symbol, macOS Option with a digit or symbol, dead keys, the numpad). `AppHotkeysStore.findConflicts` and `setCustomHotkey`, and every adapter's wrappers, take the recorder's `context` and then also check with the key press that made the recording. `onRecord` receives that context as its second argument.
- **Changes:** `app-hotkeys` replaces the pitfall "conflict checks treat physical and logical bindings as different" with "conflict checks need the recorder's `context`", and its recording reference describes the new default. Every framework skill's settings row passes `context` to `findConflicts`. The tension above and its `domain_map.yaml` entry now describe hotkeys written differently that one key press fires. The React `shortcut-settings` task no longer says conflicts can't be compared, and its solution passes `context`. `skill_tree.yaml` is unchanged. The runtime probes listed under batch 1 predate this change: the recorder no longer records `Mod+[KeyS]` for Control+S, and app hotkey checks match `Mod+[KeyP]` against `Mod+P` when they get the key press.
- **Checks:** `packages/hotkeys/tests/recorder-auto.test.ts` covers the default, the context, and the conflict checks; each adapter's app hotkey test covers the pass-through. `intent validate` passes. Not run: fresh-consumer sessions.

### Source sync — 2026-11-12 — keyboard layout labels

- **Source:** branch `feat/keyboard-layout-labels` from `fix/recorder-logical-conflicts`. Each adapter's label primitive, such as `useFormatForDisplay`, now loads the browser's keyboard layout after the first label mounts and labels physical bindings with it, so `[KeyQ]` reads `A` on a French AZERTY keyboard in Chromium browsers. Every adapter has a layout primitive, such as `useKeyboardLayout`. Core adds `loadKeyboardLayout()` and `getKeyboardLayoutStore()`. `keyboardLayout: false` in a provider's default options, or in an Alpine or Ember scope's options, turns loading off. `formatForDisplay` called directly is unchanged.
- **Changes:** the label primitive's row in each of the eight framework skills that have one now says it also labels physical keys for the user's layout, which plain `formatForDisplay` does not. Core skills, `domain_map.yaml` and `skill_tree.yaml` are unchanged: no failure mode or scope decision moved.
- **Checks:** each adapter has a layout test file; `e2e/ssr/cheat-sheet.spec.ts` checks every server-rendered example hydrates with the US label and then follows a stubbed layout. `intent validate` passes. Not run: fresh-consumer sessions.

### Source sync — 2026-11-12 — label primitive for every label

- **Source:** branch `feat/keyboard-layout-labels`. Each adapter's label primitive is now the documented way to format every label in component code, not only in server-rendered apps, because it fills in both the provider's platform and the user's keyboard layout. Each adapter exports a deprecated `formatForDisplay`, the core function, that points to the primitive. Lit gains `FormatForDisplayController` and Alpine gains a scope's `createFormatForDisplay()` and a scope `platform` option. Examples name the primitive's result `formatForDisplay`.
- **Changes:** every framework skill's opening snippet and app hotkeys reference use the label primitive, its API table row says to use it for every label and that layout labels work only in Chromium browsers, the re-export sentence says the plain export is deprecated and is still the function to call outside a component, and the server rendering pitfall no longer recommends the plain function. `hotkeys-core` points label maps to the adapter's label primitive. The Angular skill's scope pitfall now says a label also activates a lazily created provider. `domain_map.yaml` and `skill_tree.yaml` are unchanged.
- **Checks:** each adapter tests that its deprecated export is the core function; Lit and Alpine have a label primitive test file. `intent validate` passes. Not run: fresh-consumer sessions.

### Source sync — 2026-11-27 — accessible shortcuts

- **Source:** branch `feat/format-for-aria` from `d7e198df`. Core adds `formatForAria`, which formats a hotkey as an `aria-keyshortcuts` value, and each adapter has an ARIA formatter beside its label primitive, such as `useFormatForAria`, plus a deprecated plain `formatForAria` export like `formatForDisplay`. `HotkeyManager.suspendCharacterKeys()` and a `suspendCharacterKeys` provider option suspend character key shortcuts for WCAG 2.1.4, and suspended hotkeys report `'suspended'`. Each framework has a new Accessibility guide.
- **Changes:** every framework skill gains an API table row for its ARIA formatter, which returns `undefined` while the hotkey can't fire, and says its plain `formatForAria` export is deprecated. The seven adapters with a provider list `suspendCharacterKeys` in the provider row and say it applies app-wide. `hotkeys-core` replaces the advice to pass `enabled` for WCAG 2.1.4 with `suspendCharacterKeys`, and gains rows for a hand-written `aria-keyshortcuts` value and a hand-written single-key off switch. `domain_map.yaml` and `skill_tree.yaml` are unchanged: no failure mode or scope decision moved.
- **Checks:** `packages/hotkeys/tests/format-aria.test.ts` and `character-keys.test.ts` cover the formatter and the suspension; the shared conformance suite covers each adapter's ARIA formatter and provider option; each adapter tests that its deprecated export is the core function. `intent validate` passes. Not run: fresh-consumer sessions.

### Source sync — 2026-11-29 — command palettes and enabled getters

- **Source:** branch `feat/hotkey-trigger` from `7cf53a0c`. Registration views, registration handles, and `HotkeyManager` gain `trigger()`, which runs the registered callback without a key press with the key press's context, a synthetic event for the hotkey when none is passed, and only `enabled` checked. The devtools Trigger button uses it. App hotkey registrations accept call-site `meta`, merged over the declared meta for that registration only. `enabled` accepts a getter, read on each key press, on `trigger()`, and when views report `status`.
- **Changes:** `app-hotkeys` gains two pitfalls: a command palette runs registrations with `view.trigger()` instead of keeping its own action map, and a shared hotkey gets a page-specific name with call-site `meta` instead of a copy per page. `hotkeys-core` gains a table row for a palette that copies each shortcut's action. `references/scopes.md` describes `'disabled'` for getters. `domain_map.yaml` records both failure modes. Framework skills are unchanged: none claims `meta` comes only from the declaration, and Vue already resolves a getter `enabled` as a reactive source. `skill_tree.yaml` is unchanged.
- **Checks:** `packages/hotkeys/tests/trigger.test.ts` covers `trigger()`, getters, and the meta merge; React and Preact app hotkey tests cover call-site meta through an adapter. `intent validate` passes. Not run: fresh-consumer sessions.

### Source sync — 2026-11-29 — app hotkeys split across files

- **Source:** branch `feat/nested-app-hotkeys` from `00217cf3`. `defineAppHotkeys` accepts the app hotkeys of another `defineAppHotkeys` call. Spread-in entries keep their id and the kind of their default, and skip the option check that their own call already ran. An entry that replaces a spread-in `hotkey` or `options` is checked like any other declaration. Types only; no runtime change.
- **Changes:** `app-hotkeys` gains a pitfall: split a large catalog with nested `defineAppHotkeys` calls instead of `as const satisfies Record<string, AppHotkeyInput>`, which defers the kind-specific option check to the final call. Every framework's `app-hotkeys.md` guide gains a "Split declarations across files" section. `domain_map.yaml` records the failure mode. Framework skills and `skill_tree.yaml` are unchanged: no framework skill shows split declarations.
- **Checks:** `packages/hotkeys/tests/app-hotkeys.test.ts` covers spread-in types, a renamed entry, and option errors beside spread-in entries; `app-hotkeys-type-performance.test.ts` spreads 100 entries. `intent validate` passes. Not run: fresh-consumer sessions.

### Source sync — 2026-11-29 — defineAppHotkeys editor speed

- **Source:** branch `perf/define-app-hotkeys-editor` from `33e0b46f`. `defineAppHotkeys` infers declarations against `AppHotkeyDeclaration`, which names no hotkey union, and checks each hotkey once the declarations are inferred. Typing in a 300-entry call drops from about 2 seconds per keystroke to about 0.25 seconds, with the same errors and suggestions. Completions list only the current text once it forms a chord, such as `'M'`. A generic lookup such as `typeof appHotkeys[TId]` over spread-in app hotkeys no longer fails with TS2590. A union of declaration objects no longer type-checks.
- **Changes:** none to skills or `domain_map.yaml`. No skill shows a union of declaration objects, and the `app-hotkeys` pitfall about nested `defineAppHotkeys` calls stays accurate. `skill_tree.yaml` is unchanged.
- **Checks:** `packages/hotkeys/tests/app-hotkeys-editor-latency.test.ts` compares editor latency with `as const satisfies`; `app-hotkeys-type-performance.test.ts` covers the generic lookup. `intent validate` passes. Not run: fresh-consumer sessions.

### Source sync — 2026-12-03 — labels on right-to-left pages

- **Source:** branch `feat-format-isolate-rtl` from `4a4ed455`. `formatForDisplay` gains an `isolate` option that wraps the label, and each step of a sequence, in U+2066 and U+2069. On a page with `dir="rtl"`, the browser displays a label that starts or ends with a symbol or punctuation in reverse order and mirrors brackets, so `Ctrl+[` displays as `]+Ctrl`. The option is off by default, so existing labels are unchanged.
- **Changes:** `hotkeys-core` gains a pitfall: set `dir="ltr"` on a label's element, pass `isolate: true` where the label is part of a longer string, and don't use `<bdi>`. Every framework's `formatting-display.md` and `accessibility.md` guide gains a "Keep labels in order on right-to-left pages" section. `domain_map.yaml` records the failure mode. Framework skills and `skill_tree.yaml` are unchanged: the pitfall is the same in every framework, and the adapters pass the option through to the core function.
- **Checks:** `packages/hotkeys/tests/format.test.ts` covers the option for chords, sequences, an empty sequence, and `parts: true`. Painted order of 28 labels read in Chromium, Firefox, and WebKit on a `dir="rtl"` page: 8 in written order as returned, 27 with `dir="ltr"` on the `<kbd>`, 28 with `isolate: true`, and 28 as `inline-block` keycaps in a `dir="ltr"` wrapper. `intent validate` passes. Not run: fresh-consumer sessions.

### Batch 2 — 2026-12-07 — lean rewrite across core and all ten adapters

- **Scope:** structural rewrite of `hotkeys-core`, `app-hotkeys`, and all ten framework adapter skills (`react`, `preact`, `solid`, `vue`, `svelte`, `angular`, `lit`, `alpine`, `ember`, `octane`).
- **Maintainer decisions:**
  - Keep framework-agnostic rules and hotkey-option consequences in `hotkeys-core`; keep adapter skills strictly focused on framework syntax, bindings, and framework-specific pitfalls (including adapter-specific `defineHotkey` and UI library `ignoreDefaultPrevented` notes).
  - Encourage calling library APIs directly for the best TypeScript inference and type safety (noting built-in APIs like `defineAppHotkeys` replace older custom registries without banning small typed helpers), and keep sensible defaults (`preventDefault`, `stopPropagation`, `ignoreInputs`) unless a documented override condition applies.
  - Replace all markdown tables with linear bulleted lists to eliminate whitespace padding and improve linear scanning.
  - Disclose conditional detail into focused references: `choosing-hotkeys.md`, `inputs-and-browser-defaults.md`, `scopes-and-overlays.md`, `display-and-accessibility.md`, and `testing.md`.
- **Changes:**
  - `hotkeys-core/SKILL.md`: cut from 16.4 KB (~4,100 tokens) to 7.7 KB (~1,928 tokens); removed the workaround table, adapter-specific method references, and review sediment; added constructive direct-API guidance plus explicit defaults and override triggers; split conditional topics into 4 references (`choosing-hotkeys.md`, `scopes-and-overlays.md`, `display-and-accessibility.md`, `testing.md`, replacing `scopes.md`).
  - `app-hotkeys/SKILL.md` and `references/recording.md`: tightened prose (6.5 KB to 5.5 KB), removed adapter-specific module name, updated `library_version` to `0.46.0`.
  - All 10 framework adapter `SKILL.md` files: cut combined size from 159.7 KB to 59.1 KB (-63%), replacing padded API tables with grouped bullets, keeping strictly framework-specific pitfalls and UI-library `ignoreDefaultPrevented` notes, removing duplicated core rules, and updating `library_version` to each package's current version. Total across all 12 `SKILL.md` files dropped from 182.6 KB (~45,650 tokens) to 72.3 KB (~18,073 tokens, -60%) with zero markdown tables.
  - `packages/react-hotkeys/tests/skills/editor-shortcuts/solution.tsx`: updated to use `{ enabled: props.dirty, preventDefault: 'always' }` so the task check matches the skill.
  - Deliberately delegated to `.d.ts` JSDoc: shallow-equality `meta` array/object re-render nuance (documented in `hotkey-manager.d.ts`).
- **Checks:** `intent maintainer sync`, `intent maintainer check`, `pnpm format:check`, and `pnpm run test:pr` (397 affected targets) pass across all 11 packages (12 skills); `@tanstack/react-hotkeys` task checks (`editor-shortcuts`, `shortcut-settings`) pass. Fresh-consumer sessions and description discovery evaluations not yet run (marked unverified).
- **Remaining work:** task checks for the non-React adapters, description discovery checks for rewritten descriptions, and fresh-consumer evaluations.

## React consumer benchmark revision, December 2026

The maintainer approved revising descriptions and bodies together after the [product ticket benchmark](../evals/full.md). The trial covers core and app hotkeys at 0.49.0 and the React adapter at 0.37.0. Existing names, purposes, dependencies and reference files remain in place. That trial left the nine other adapter entries unchanged.

- Core owns character versus position, native control defaults, overlay ownership and when to recommend a character shortcut setting.
- App hotkeys distinguishes mounted commands from catalog entries, including alternate grouping, conflict context and snapshot replacement.
- React keeps the API inventory, ref and provider rules, formatter options and the boundary between public options and adapter internals. The initial revision omitted basic component examples.
- Trial 3 compares the original and revised Intent mappings, a fixed API inventory and no guidance. The original inputs come from cdadaa2d21d43d85573b20234ae630d77f4a81e2. See [results and limitations](../evals/revised.md). Separate description and body experiments and non-React consumer runs remain open.
- The 63 follow-up submissions passed 36/39 explicit cases and 23/24 neutral behavior checks. All 20 neutral Hotkeys implementations passed. Keep the formatter and list-item reminders. Recheck symbol handling and ambiguous focus requirements on new tickets.

## Type-first API discovery

All 12 entries start with a dedicated API discovery section. Find the public export in the installed package, follow it to the relevant declaration and read its JSDoc. Keep the adapter API inventory near that pointer and keep accessibility separate. The [JSDoc trial](../evals/jsdoc.md) found that agents often encountered the hook documentation without reaching the core binding types. Keep the concise symbol warning and default input guidance in core. Preserve adapter wiring examples, overlay edge cases and conflict workflows in references.

The trial measured declaration exposure with an API inventory. The reordered skills still need a fresh comparison using the same declarations. Preserve the historical discovery control.

Use topic names for section headings. Keep hotkey syntax and keyboard layouts separate from label formatting and accessibility. Name the relevant framework APIs or concepts in adapter headings.

When choosing shortcuts, recommend the intended character first. A Shift+/ request for Help means `?`. Reserve physical codes for fixed-position requirements as a last resort. Preserve the recorder's output when saving user bindings.

## Shortcut registration and labels in all ten adapters

Match requests for keyboard interactions, button hints, dialog controls, rebinding and keydown or keyup listeners even when the ticket omits the package name. Keep API discovery first. Show one typed `HotkeyChord` shared by the keyboard action, visible label and optional `aria-keyshortcuts`. Use each adapter's display and ARIA formatters without requiring keyboard layout detection. Keep framework-specific setup and cleanup rules.

The consumer benchmark evaluates React. Check the other adapters' examples against their own framework types and track discovery separately from working implementations.

Show string and raw chords, platform overrides, alternate keys for one action and bulk registration before the label example. Lit uses separate controllers. Demonstrate default input handling with a command shortcut, native text undo and Enter on one field. Keep input exceptions and propagation rules in the core `references/inputs-and-browser-defaults.md` and point every adapter there. React discovery includes command palettes and cheat sheets built from mounted registrations.

## Hotkey hints for sequences and app-wide preferences

- **Source:** branch `feat/hotkey-hint-modes` from `e3e821a3`. Hints show for a started sequence and wait 250 ms before they appear. Core adds the hint mode (`off`, `matching`, `active`, `all`) and replaces the counted `manager.suspendCharacterKeys()` with `setSuspendCharacterKeys(suspended)`. Every adapter adds a plural hints API, a hint mode API and a suspend-character-keys API.
- **Maintainer decisions:** one hint API covers chords and sequences with no sequence option. `useHotkeyHint` keeps returning a boolean. Both app-wide settings have a provider prop, a setter and a hook, and the last write wins. There is no toggle.
- **Changes:** `display-and-accessibility.md` gains "Shortcut hints on controls" and uses the new setter. Each adapter skill lists its plural hints API and an "App-wide preferences" line. Hint timing and modes live in the core reference, so adapter skills name only the APIs and their return shape.
- **Checks:** the shared adapter conformance suite covers delay, sequence hints, all four modes, provider props and callbacks in every adapter. Example e2e tests cover the hint mode select, the sequence hint and the list of next keys. Fresh-consumer sessions are unverified.

## Hotkey constants and the entry helper rename

- **Source:** branch `feat/define-hotkey-value` from `5df3a712`. Core adds `defineHotkey(hotkey)`. It checks a hotkey as `useHotkey` checks its first argument and returns it with its literal type, so a constant needs no `as const satisfies PlatformHotkeys`. The adapters' entry helper, previously `defineHotkey({ hotkey, callback, options })`, is now `defineHotkeyEntry`.
- **Maintainer decisions:** the helper lives in core and every adapter re-exports it. It rejects `null`, `undefined`, and app hotkeys, which `defineAppHotkeys` declares. The rename is breaking and ships before 1.0. The Batch 2 decision above keeps its original wording, which names the entry helper by its old name.
- **Changes:** `hotkeys-core` "Shortcut registration" gains one paragraph naming `defineHotkey` for a hotkey reused in a registration, a label, and a test, and `defineHotkeyEntry` for a whole entry. The nine adapter skills that had the entry helper rename `defineHotkey` to `defineHotkeyEntry`. `domain_map.yaml` adds the task to `hotkeys-core`. `skill_tree.yaml` is unchanged because no skill, source, or reference moved.
- **Checks:** `packages/hotkeys/tests/define-hotkey.test.ts` covers literal return types and the errors `useHotkey` reports. `packages/hotkeys/tests/define-hotkey-type-performance.test.ts` guards the type-check cost of a hotkey typed as the whole `Hotkey` union: 2.5 s for 20 calls, against 48.5 s with an inline union in the wrapper branch. `packages/react-hotkeys/tests/defineHotkeyEntry.test.tsx` registers a `defineHotkey` constant through `useHotkey` and `defineHotkeyEntry`. Fresh-consumer sessions are unverified.
