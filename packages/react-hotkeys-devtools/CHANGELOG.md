# @tanstack/react-hotkeys-devtools

## 1.0.3

### Patch Changes

- [#391](https://github.com/TanStack/hotkeys/pull/391) [`550da3f`](https://github.com/TanStack/hotkeys/commit/550da3f9845d4deee0fa5ee4c66fe02b73e30f98) - Update `@tanstack/devtools-utils` to 0.9. `@tanstack/hotkeys-devtools` also updates `@tanstack/devtools-ui` to 0.9 and raises its minimum `solid-js`, `@solidjs/web`, and `match-sorter` versions.
- Updated dependencies [[`550da3f`](https://github.com/TanStack/hotkeys/commit/550da3f9845d4deee0fa5ee4c66fe02b73e30f98)]:
  - @tanstack/hotkeys-devtools@1.15.3

## 1.0.2

### Patch Changes

- Updated dependencies []:
  - @tanstack/hotkeys-devtools@1.15.2

## 1.0.1

### Patch Changes

- Updated dependencies [[`4ea4c61`](https://github.com/TanStack/hotkeys/commit/4ea4c6104911452c9a44f544c92d60abda933031)]:
  - @tanstack/hotkeys-devtools@1.15.1

## 1.0.0

### Major Changes

- [#373](https://github.com/TanStack/hotkeys/pull/373) [`5df3a71`](https://github.com/TanStack/hotkeys/commit/5df3a71263cf392e5cf4bed77d7c77ee389e14e8) - Release 1.0. The public API is stable from this version, and breaking changes follow semver from here on.

### Patch Changes

- Updated dependencies [[`c403767`](https://github.com/TanStack/hotkeys/commit/c4037679c4fbdce6c346d981a68dcde78c74a5de)]:
  - @tanstack/hotkeys-devtools@1.15.0

## 0.14.40

### Patch Changes

- Updated dependencies []:
  - @tanstack/hotkeys-devtools@1.14.9

## 0.14.39

### Patch Changes

- Updated dependencies []:
  - @tanstack/hotkeys-devtools@1.14.8

## 0.14.38

### Patch Changes

- Updated dependencies []:
  - @tanstack/hotkeys-devtools@1.14.7

## 0.14.37

### Patch Changes

- Updated dependencies []:
  - @tanstack/hotkeys-devtools@1.14.6

## 0.14.36

### Patch Changes

- Updated dependencies []:
  - @tanstack/hotkeys-devtools@1.14.5

## 0.14.35

### Patch Changes

- Updated dependencies [[`7f04655`](https://github.com/TanStack/hotkeys/commit/7f04655f1ee3bde5ba72e36819ea97f421b58168)]:
  - @tanstack/hotkeys-devtools@1.14.4

## 0.14.34

### Patch Changes

- Updated dependencies []:
  - @tanstack/hotkeys-devtools@1.14.3

## 0.14.33

### Patch Changes

- Updated dependencies []:
  - @tanstack/hotkeys-devtools@1.14.2

## 0.14.32

### Patch Changes

- Updated dependencies []:
  - @tanstack/hotkeys-devtools@1.14.1

## 0.14.31

### Patch Changes

- Updated dependencies [[`2df4f17`](https://github.com/TanStack/hotkeys/commit/2df4f17eb8f6d90184170f1c59ded5f77a4ef7fc)]:
  - @tanstack/hotkeys-devtools@1.14.0

## 0.14.30

### Patch Changes

- Updated dependencies []:
  - @tanstack/hotkeys-devtools@1.13.10

## 0.14.29

### Patch Changes

- Updated dependencies []:
  - @tanstack/hotkeys-devtools@1.13.9

## 0.14.28

### Patch Changes

- Updated dependencies []:
  - @tanstack/hotkeys-devtools@1.13.8

## 0.14.27

### Patch Changes

- Updated dependencies []:
  - @tanstack/hotkeys-devtools@1.13.7

## 0.14.26

### Patch Changes

- Updated dependencies []:
  - @tanstack/hotkeys-devtools@1.13.6

## 0.14.25

### Patch Changes

- Updated dependencies []:
  - @tanstack/hotkeys-devtools@1.13.5

## 0.14.24

### Patch Changes

- Updated dependencies []:
  - @tanstack/hotkeys-devtools@1.13.4

## 0.14.23

### Patch Changes

- Updated dependencies [[`60066c8`](https://github.com/TanStack/hotkeys/commit/60066c890a0f6f316082503c4daad56f891357bf)]:
  - @tanstack/hotkeys-devtools@1.13.3

## 0.14.22

### Patch Changes

- Updated dependencies []:
  - @tanstack/hotkeys-devtools@1.13.2

## 0.14.21

### Patch Changes

- Updated dependencies []:
  - @tanstack/hotkeys-devtools@1.13.1

## 0.14.20

### Patch Changes

- Updated dependencies [[`2bfc5f1`](https://github.com/TanStack/hotkeys/commit/2bfc5f11dae08c4f996cf761db1bfc8db8caf6a8)]:
  - @tanstack/hotkeys-devtools@1.13.0

## 0.14.19

### Patch Changes

- Updated dependencies [[`f9fc17f`](https://github.com/TanStack/hotkeys/commit/f9fc17f0bbb537e70119ec81cec5d3d94294aa8e)]:
  - @tanstack/hotkeys-devtools@1.12.4

## 0.14.18

### Patch Changes

- Updated dependencies []:
  - @tanstack/hotkeys-devtools@1.12.3

## 0.14.17

### Patch Changes

- Updated dependencies []:
  - @tanstack/hotkeys-devtools@1.12.2

## 0.14.16

### Patch Changes

- [#301](https://github.com/TanStack/hotkeys/pull/301) [`00bc764`](https://github.com/TanStack/hotkeys/commit/00bc7643c72d5de35b8f214f9be9cb20e5de421a) - Production builds no longer bundle the devtools panel's JavaScript. The default entry's no-op panel and plugin now live in their own module, so bundlers drop the real panel, the devtools core and the Solid runtime when `NODE_ENV` is not `development`. With the documented React setup, that removes about 2.7 kB gzip under Vite and about 53 kB gzip under esbuild.
- Updated dependencies [[`00bc764`](https://github.com/TanStack/hotkeys/commit/00bc7643c72d5de35b8f214f9be9cb20e5de421a)]:
  - @tanstack/hotkeys-devtools@1.12.1

## 0.14.15

### Patch Changes

- [#213](https://github.com/TanStack/hotkeys/pull/213) [`6d5d0a1`](https://github.com/TanStack/hotkeys/commit/6d5d0a1dc4aad1029e5fb9a26cc25552424f138c) - Move the devtools panel to Solid 2, `@tanstack/devtools-ui` 0.8, and `@tanstack/devtools-utils` 0.8, the same as TanStack Devtools 0.17. The panel looks and works the same in every framework, and it needs Node 22.12 or newer.

  `@tanstack/solid-hotkeys-devtools` now needs `solid-js` 2 and `@tanstack/solid-devtools` 0.9 or newer. Solid 1 apps can stay on `@tanstack/solid-hotkeys-devtools@0.13`.

- Updated dependencies [[`6d5d0a1`](https://github.com/TanStack/hotkeys/commit/6d5d0a1dc4aad1029e5fb9a26cc25552424f138c)]:
  - @tanstack/hotkeys-devtools@1.12.0

## 0.14.14

### Patch Changes

- Updated dependencies []:
  - @tanstack/hotkeys-devtools@1.11.4

## 0.14.13

### Patch Changes

- Updated dependencies []:
  - @tanstack/hotkeys-devtools@1.11.3

## 0.14.12

### Patch Changes

- Updated dependencies []:
  - @tanstack/hotkeys-devtools@1.11.2

## 0.14.11

### Patch Changes

- Updated dependencies []:
  - @tanstack/hotkeys-devtools@1.11.1

## 0.14.10

### Patch Changes

- [#276](https://github.com/TanStack/hotkeys/pull/276) [`5c96d11`](https://github.com/TanStack/hotkeys/commit/5c96d1170d168e19bcbf97073abd1ee49f4cbcdd) - Types that every adapter wrote out for itself now come from one place in `@tanstack/hotkeys`.

  - New types: `MaybeGetter`, `HotkeyEventType`, `KeyIdentity`, `ResolvableModifier`, `HotkeyCommonOptions`, `HotkeyRegistrationsResult`, `RegisteredAppHotkeyListItem`, `CustomHotkeyActions` and `HotkeyRecorderActions`. `HotkeyRecorderState` takes the recorded hotkey type as an optional type argument.
  - Each adapter's types, such as `UseCustomHotkeysResult` and `ReactHotkeyRecorder`, now extend these, and keep their names.
  - `@tanstack/hotkeys/adapter` adds helpers that the adapters shared by copy: hint visibility, the label formatter, keyboard layout following, the app hotkeys store lookup and custom hotkey actions.
  - `@tanstack/hotkeys-devtools` exports `HOTKEYS_DEVTOOLS_PLUGIN_NAME`, `HOTKEYS_DEVTOOLS_DEFAULT_PROPS` and `HotkeysDevtoolsRenderPlugin`, which the framework devtools plugins extend.

  Behavior is unchanged.

- Updated dependencies [[`5c96d11`](https://github.com/TanStack/hotkeys/commit/5c96d1170d168e19bcbf97073abd1ee49f4cbcdd)]:
  - @tanstack/hotkeys-devtools@1.11.0

## 0.14.9

### Patch Changes

- Updated dependencies [[`e2c7f45`](https://github.com/TanStack/hotkeys/commit/e2c7f4535e6ae494c6feb8756cf31f45689ae45f)]:
  - @tanstack/hotkeys-devtools@1.10.0

## 0.14.8

### Patch Changes

- Updated dependencies []:
  - @tanstack/hotkeys-devtools@1.9.6

## 0.14.7

### Patch Changes

- Updated dependencies [[`e70d4d4`](https://github.com/TanStack/hotkeys/commit/e70d4d43c1e29b80c46ffe6fdd93e3233e470ade)]:
  - @tanstack/hotkeys-devtools@1.9.5

## 0.14.6

### Patch Changes

- Updated dependencies []:
  - @tanstack/hotkeys-devtools@1.9.4

## 0.14.5

### Patch Changes

- [#256](https://github.com/TanStack/hotkeys/pull/256) [`6f50749`](https://github.com/TanStack/hotkeys/commit/6f50749299e9732db9701a4204e502b92db4c098) - The devtools panel no longer remounts when the component that renders it re-renders, so it keeps its search text, selected hotkey and list width. It still remounts when `theme` or `devtoolsOpen` changes.
- Updated dependencies [[`6f50749`](https://github.com/TanStack/hotkeys/commit/6f50749299e9732db9701a4204e502b92db4c098)]:
  - @tanstack/hotkeys-devtools@1.9.3

## 0.14.4

### Patch Changes

- [#236](https://github.com/TanStack/hotkeys/pull/236) [`90d000d`](https://github.com/TanStack/hotkeys/commit/90d000d06162dae0787366c830216c810b8d49bc) - The `/production` entry now renders the devtools panel in production builds. Its panel loaded the core from the root `@tanstack/hotkeys-devtools` entry, which switches to a no-op outside development, so the panel rendered nothing. It now loads the core from `@tanstack/hotkeys-devtools/production`, as the Angular and Svelte adapters do. The default entry still returns no-ops outside development.
- Updated dependencies []:
  - @tanstack/hotkeys-devtools@1.9.2

## 0.14.3

### Patch Changes

- Updated dependencies []:
  - @tanstack/hotkeys-devtools@1.9.1

## 0.14.2

### Patch Changes

- Updated dependencies [[`ef29e7b`](https://github.com/TanStack/hotkeys/commit/ef29e7bc99848712d469d7bc0195db99f25f401b), [`779b8a4`](https://github.com/TanStack/hotkeys/commit/779b8a4a51af526b84bf0e1244431e4e45634114)]:
  - @tanstack/hotkeys-devtools@1.9.0

## 0.14.1

### Patch Changes

- Updated dependencies []:
  - @tanstack/hotkeys-devtools@1.8.1

## 0.14.0

### Minor Changes

- [#221](https://github.com/TanStack/hotkeys/pull/221) [`5bf96b6`](https://github.com/TanStack/hotkeys/commit/5bf96b68bba67b0e288bb7886c5f4516417a528f) - Server-rendered hotkey labels can match the user's platform.

  - `detectPlatform(userAgent)` detects the platform from a user agent string, such as a request's `User-Agent` header. `null`, as from a missing header, works like no argument. A new `HotkeyPlatform` type names the result.
  - Without a user agent, `detectPlatform()` returns `'linux'` on Node, Deno, Bun, and Cloudflare Workers instead of the server's own OS.
  - In development, formatting a label on the server without a platform warns once.
  - Providers accept `defaultOptions.platform`, which is also the default platform for their hotkeys and recorders.
  - Adapters that render on the server add a formatter hook that uses the provider's platform: `useFormatForDisplay` (React, Preact, Octane, Vue, Ember), `createFormatForDisplay` (Solid), `getFormatForDisplay` (Svelte), and `injectFormatForDisplay` (Angular).
  - Angular's `provideHotkeys` accepts `defaultOptions` as a getter that runs in the injection context, so it can read the request with `inject(REQUEST)`.

### Patch Changes

- Updated dependencies [[`5bf96b6`](https://github.com/TanStack/hotkeys/commit/5bf96b68bba67b0e288bb7886c5f4516417a528f)]:
  - @tanstack/hotkeys-devtools@1.8.0

## 0.13.3

### Patch Changes

- Updated dependencies []:
  - @tanstack/hotkeys-devtools@1.7.3

## 0.13.2

### Patch Changes

- Updated dependencies []:
  - @tanstack/hotkeys-devtools@1.7.2

## 0.13.1

### Patch Changes

- Updated dependencies []:
  - @tanstack/hotkeys-devtools@1.7.1

## 0.13.0

### Minor Changes

- [#211](https://github.com/TanStack/hotkeys/pull/211) [`8b93ed5`](https://github.com/TanStack/hotkeys/commit/8b93ed5076532efeffce6b37ee56e4ea007a465b) - Each devtools adapter now lists its TanStack Devtools host as an optional peer dependency at the current release, such as `@tanstack/react-devtools` 0.10.14. Older hosts pass the plugin a theme string instead of props, so the panel ignored the theme, and TypeScript rejects the React plugin since `@tanstack/react-hotkeys-devtools` 0.12.0. Package managers now warn about an old host at install time.

  Update `@tanstack/devtools-utils` and `@tanstack/devtools-ui` to 0.7.2. The Preact panel now unmounts its core on Preact 11 (TanStack/devtools#551).

### Patch Changes

- Updated dependencies [[`8b93ed5`](https://github.com/TanStack/hotkeys/commit/8b93ed5076532efeffce6b37ee56e4ea007a465b), [`8b93ed5`](https://github.com/TanStack/hotkeys/commit/8b93ed5076532efeffce6b37ee56e4ea007a465b)]:
  - @tanstack/hotkeys-devtools@1.7.0

## 0.12.0

### Minor Changes

- [#204](https://github.com/TanStack/hotkeys/pull/204) [`5053876`](https://github.com/TanStack/hotkeys/commit/5053876bbd97d6b056cef9eddddcc4e28c249aba) - The hooks and `HotkeysProvider` are now marked `'use client'`, so a React Server Component such as a Next.js `app/layout.tsx` can render `HotkeysProvider` without a wrapper. Before, the Next.js build failed with `createContext is not a function`. Server components can still import helpers such as `formatForDisplay` from the package.

  Both packages now require React 18 or newer. The old `>=16.8` range admitted React 16.8 to 16.13, which can't build the package because `@tanstack/react-store` imports `react/jsx-runtime`.

### Patch Changes

- [#204](https://github.com/TanStack/hotkeys/pull/204) [`5053876`](https://github.com/TanStack/hotkeys/commit/5053876bbd97d6b056cef9eddddcc4e28c249aba) - Fix type errors in the devtools packages with `skipLibCheck: false`. Their declarations used types from `@tanstack/devtools-utils`, which import `@tanstack/devtools` without depending on it, so TypeScript reported `Cannot find module '@tanstack/devtools'`, and with `skipLibCheck: true` the panel props became `any`. The packages now declare their own panel and plugin types. `@tanstack/hotkeys-devtools` exports `HotkeysDevtoolsPanelProps`, `HotkeysDevtoolsTheme` and `HotkeysDevtoolsCoreClass`.

  The React devtools types no longer refer to `JSX` from `react`, which some `@types/react` 18 releases don't export.

- Updated dependencies [[`5053876`](https://github.com/TanStack/hotkeys/commit/5053876bbd97d6b056cef9eddddcc4e28c249aba)]:
  - @tanstack/hotkeys-devtools@1.6.1

## 0.11.1

### Patch Changes

- Updated dependencies [[`431094a`](https://github.com/TanStack/hotkeys/commit/431094a5a5b61a7fd91002fc1cc799373ef54e6e)]:
  - @tanstack/hotkeys-devtools@1.6.0

## 0.11.0

### Minor Changes

- [#194](https://github.com/TanStack/hotkeys/pull/194) [`db47b22`](https://github.com/TanStack/hotkeys/commit/db47b2211884f0b7f5a58f7b2b8234082294a5c5) - Minor release alongside `@tanstack/hotkeys` 0.17.0, which this package now requires. There are no other changes.

### Patch Changes

- Updated dependencies [[`db47b22`](https://github.com/TanStack/hotkeys/commit/db47b2211884f0b7f5a58f7b2b8234082294a5c5)]:
  - @tanstack/hotkeys-devtools@1.5.0

## 0.10.9

### Patch Changes

- Updated dependencies []:
  - @tanstack/hotkeys-devtools@1.4.1

## 0.10.8

### Patch Changes

- Updated dependencies [[`dd1f39d`](https://github.com/TanStack/hotkeys/commit/dd1f39d1f27b7e0aa6d1d85bdc151e3434914a22), [`dd1f39d`](https://github.com/TanStack/hotkeys/commit/dd1f39d1f27b7e0aa6d1d85bdc151e3434914a22)]:
  - @tanstack/hotkeys-devtools@1.4.0

## 0.10.7

### Patch Changes

- Updated dependencies []:
  - @tanstack/hotkeys-devtools@1.3.6

## 0.10.6

### Patch Changes

- Updated dependencies []:
  - @tanstack/hotkeys-devtools@1.3.5

## 0.10.5

### Patch Changes

- Updated dependencies [[`125fde6`](https://github.com/TanStack/hotkeys/commit/125fde6f8ec30f076c40bead0f90ae09b3dc9e1f)]:
  - @tanstack/hotkeys-devtools@1.3.4

## 0.10.4

### Patch Changes

- Updated dependencies []:
  - @tanstack/hotkeys-devtools@1.3.3

## 0.10.3

### Patch Changes

- Updated dependencies []:
  - @tanstack/hotkeys-devtools@1.3.2

## 0.10.2

### Patch Changes

- Updated dependencies []:
  - @tanstack/hotkeys-devtools@1.3.1

## 0.10.1

### Patch Changes

- Updated dependencies [[`a71180e`](https://github.com/TanStack/hotkeys/commit/a71180ec7f66be52f0aa268a2c2cce2f742d1602)]:
  - @tanstack/hotkeys-devtools@1.3.0

## 0.10.0

### Minor Changes

- [#165](https://github.com/TanStack/hotkeys/pull/165) [`2ebcecf`](https://github.com/TanStack/hotkeys/commit/2ebcecfc673fb7b3b4877624fc832d83532a412a) - Add Alpine, Ember, and Octane adapters with framework-native lifecycle management, scoped defaults, and shared registration reconciliation.

  Support reactive option getters and live recorder options. Follow replacement provider defaults in Solid and Vue, track getters in Ember definitions, and refresh Lit registrations and scoped targets after host updates.

  Add Ember `onHotkey` and `onHotkeys` modifiers for element-scoped shortcuts with reactive options and automatic cleanup.

  Add Angular and Svelte Hotkeys devtools integrations with development-only defaults and explicit production exports.

  Update compatible dependencies and release all Hotkeys adapters and devtools packages together as minor versions.

### Patch Changes

- Updated dependencies [[`2ebcecf`](https://github.com/TanStack/hotkeys/commit/2ebcecfc673fb7b3b4877624fc832d83532a412a)]:
  - @tanstack/hotkeys-devtools@1.2.0

## 0.9.1

### Patch Changes

- [#162](https://github.com/TanStack/hotkeys/pull/162) [`4409bd9`](https://github.com/TanStack/hotkeys/commit/4409bd9a15dd788e85165f50e7ea4389cb35dbcf) - Allow standalone HotkeysDevtoolsPanel components without props, supplying dark theme and open defaults while preserving props from the Devtools dock.
- Updated dependencies []:
  - @tanstack/hotkeys-devtools@1.1.1

## 0.9.0

### Minor Changes

- [#157](https://github.com/TanStack/hotkeys/pull/157) [`ce6e271`](https://github.com/TanStack/hotkeys/commit/ce6e271d7fbf8cc3382bde634b93180127cb44b9) - Publish ES2022 ESM-only packages with a Node.js 20 minimum, matching TanStack Table v9. CommonJS builds, package `src` directories, and source maps are no longer published. Use ESM imports and inspect the declarations in `dist` for installed API types.

  Expose the existing Solid devtools production entry with TypeScript declarations.

  Update framework, store, devtools, and build dependencies while retaining TypeScript 6.0.3. Adapt devtools styling to the new `createTheme` API. Upgrade `@tanstack/preact-store` to 0.13.3, which fixes stale hint updates when shortcut bindings change.

### Patch Changes

- Updated dependencies [[`ce6e271`](https://github.com/TanStack/hotkeys/commit/ce6e271d7fbf8cc3382bde634b93180127cb44b9)]:
  - @tanstack/hotkeys-devtools@1.1.0

## 0.8.0

### Minor Changes

- - breaking: `RawHotkey` and `ParsedHotkey` are now unions containing either `key` or `code`. Use type intersections instead of extending them with interfaces. ([#151](https://github.com/TanStack/hotkeys/pull/151))
  - breaking: Recorders default to physical codes. Set `recordBy: 'key'` to record logical keys.
  - breaking: Clearing a recording calls only `onClear`, without calling `onRecord` with an empty value.
  - feat: Support typed physical bindings such as `Mod+[KeyS]` and `{ code: 'KeyS', mod: true }`.
  - feat: Support F1–F24, additional named keys, and more punctuation shortcuts.
  - feat: Add a platform option to `parseKeyboardEvent`.
  - feat: Add recorder `recordBy`, `validate`, `detectConflicts`, and `onReject` options.
  - feat: Add `findHotkeyConflicts`, including sequence-prefix checks.
  - feat: Add `HotkeyMeta.group`.
  - feat: Add `matchesHeldModifiers` and shortcut hint helpers for every framework adapter.
  - feat: Add `formatForDisplay` support for parsed bindings, `parts`, separate modifier/key symbols, `keyLabels`, and a resolved `layoutMap`.
  - fix: Improve shortcut matching across keyboard layouts, macOS Option keys, shifted punctuation, and numpad keys.
  - fix: Prefer exact matches over physical-key fallbacks in hotkeys and sequences.
  - fix: Handle literal plus shortcuts such as `Mod++` and Unicode key names correctly.
  - fix: Avoid triggering shortcuts during IME composition and AltGraph character entry.
  - fix: Clear held-key and `requireReset` state correctly when released keys produce different characters.
  - fix: Prevent recording keystrokes, repeats, and releases from triggering registered shortcuts.
  - fix: Display readable physical-key labels, such as `S` instead of `KeyS`.
  - fix: Recognize equivalent hotkey aliases in registration lookups and conflict checks, including sequences.
  - fix: Avoid unnecessary registration updates and handle target changes correctly in React and Preact.
  - fix: Reject bracketed physical codes in logical `key` fields.
  - fix: Reset shortcuts when keys are released inside inputs or while disabled.
  - fix: Respect recorder `ignoreInputs` inside shadow roots.
  - fix: Preserve Shift when recording logical AltGraph shortcuts.
  - fix: Ignore modifier and composition events in standalone sequence matching.
  - fix: Ignore repeated keydowns when matching sequences.
  - fix: Prevent continuous rerenders when reading Preact hotkey registrations.
  - fix: Allow Svelte recorder controls to be passed directly to event handlers.
  - fix: Update devtools conflict reporting, plus-key formatting, group search, and key/code labels.

### Patch Changes

- Updated dependencies [[`10c2555`](https://github.com/TanStack/hotkeys/commit/10c255560b5a29d94647c0f4497bb4b44b123323)]:
  - @tanstack/hotkeys-devtools@1.0.0

## 0.7.0

### Minor Changes

- feat: upgrade to latest tanstack store version ([`3104ee4`](https://github.com/TanStack/hotkeys/commit/3104ee494edd9877249c46b648af27d31cfd8c9c))

### Patch Changes

- Updated dependencies [[`3104ee4`](https://github.com/TanStack/hotkeys/commit/3104ee494edd9877249c46b648af27d31cfd8c9c)]:
  - @tanstack/hotkeys-devtools@0.9.0

## 0.6.6

### Patch Changes

- Updated dependencies []:
  - @tanstack/hotkeys-devtools@0.8.1

## 0.6.5

### Patch Changes

- Updated dependencies [[`63bfa22`](https://github.com/TanStack/hotkeys/commit/63bfa229b98427fd1f603095fb3435d66ceeda09)]:
  - @tanstack/hotkeys-devtools@0.8.0

## 0.6.4

### Patch Changes

- Updated dependencies []:
  - @tanstack/hotkeys-devtools@0.7.4

## 0.6.3

### Patch Changes

- Updated dependencies []:
  - @tanstack/hotkeys-devtools@0.7.3

## 0.6.2

### Patch Changes

- Updated dependencies []:
  - @tanstack/hotkeys-devtools@0.7.2

## 0.6.1

### Patch Changes

- Updated dependencies []:
  - @tanstack/hotkeys-devtools@0.7.1

## 0.6.0

### Minor Changes

- Refactor hotkey normalization and display formatting APIs in `@tanstack/hotkeys`, align framework packages and devtools, and update display-related constants. ([#85](https://github.com/TanStack/hotkeys/pull/85))

### Patch Changes

- Updated dependencies [[`74b474d`](https://github.com/TanStack/hotkeys/commit/74b474db6e44ad2d0a92f97898f5b145f00b9b93)]:
  - @tanstack/hotkeys-devtools@0.7.0

## 0.5.0

### Patch Changes

- Updated dependencies []:
  - @tanstack/hotkeys-devtools@0.5.0

## 0.4.4

### Patch Changes

- Updated dependencies []:
  - @tanstack/hotkeys-devtools@0.4.4

## 0.4.3

### Patch Changes

- Updated dependencies []:
  - @tanstack/hotkeys-devtools@0.4.3

## 0.4.2

### Patch Changes

- Updated dependencies [[`1f2eae6`](https://github.com/TanStack/hotkeys/commit/1f2eae668f6d20225903e2a818224eb8acb6c878)]:
  - @tanstack/hotkeys-devtools@0.4.2

## 0.4.1

### Patch Changes

- Updated dependencies []:
  - @tanstack/hotkeys-devtools@0.4.1

## 0.4.0

### Minor Changes

- add angular adapter and upgrade packages ([#31](https://github.com/TanStack/hotkeys/pull/31))

### Patch Changes

- Updated dependencies [[`c173ed0`](https://github.com/TanStack/hotkeys/commit/c173ed079c6b0f282c9cf8dcb6d9523408eca5a0)]:
  - @tanstack/hotkeys-devtools@0.5.0

## 0.3.3

### Patch Changes

- Updated dependencies []:
  - @tanstack/hotkeys-devtools@0.3.3

## 0.3.2

### Patch Changes

- Updated dependencies []:
  - @tanstack/hotkeys-devtools@0.3.2

## 0.3.1

### Patch Changes

- Updated dependencies []:
  - @tanstack/hotkeys-devtools@0.3.1

## 0.3.0

### Minor Changes

- feat: overhaul sequence-manager and hooks to be in feature parity with hotkey-manager. ([#21](https://github.com/TanStack/hotkeys/pull/21))

### Patch Changes

- Updated dependencies [[`7328e36`](https://github.com/TanStack/hotkeys/commit/7328e360f0e99b5374fb97c07e0f2a500d8e5b9c)]:
  - @tanstack/hotkeys-devtools@0.3.0

## 0.2.0

### Patch Changes

- Updated dependencies [[`8ae6b64`](https://github.com/TanStack/hotkeys/commit/8ae6b64ef10b53186c367f594f81ecdec15071d7)]:
  - @tanstack/hotkeys-devtools@0.2.0

## 0.1.3

### Patch Changes

- Updated dependencies []:
  - @tanstack/hotkeys-devtools@0.1.3

## 0.1.2

### Patch Changes

- Updated dependencies []:
  - @tanstack/hotkeys-devtools@0.1.2

## 0.1.1

### Patch Changes

- Updated dependencies []:
  - @tanstack/hotkeys-devtools@0.1.1

## 0.1.0

### Patch Changes

- Updated dependencies []:
  - @tanstack/hotkeys-devtools@0.1.0

## 0.0.2

### Patch Changes

- feat: initial release ([`341d167`](https://github.com/TanStack/hotkeys/commit/341d16731f09709a463343852ae4c0e1b6bc6613))

- Updated dependencies [[`341d167`](https://github.com/TanStack/hotkeys/commit/341d16731f09709a463343852ae4c0e1b6bc6613)]:
  - @tanstack/hotkeys-devtools@0.0.2

## 0.0.1

### Patch Changes

- feat: TanStack Hotkeys ([#5](https://github.com/TanStack/hotkeys/pull/5))

- Updated dependencies [[`e16b529`](https://github.com/TanStack/hotkeys/commit/e16b52983d4bf4ba249668591e8fc7133fcf8b85)]:
  - @tanstack/hotkeys-devtools@0.0.1
