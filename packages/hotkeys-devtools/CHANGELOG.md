# @tanstack/hotkeys-devtools

## 1.15.3

### Patch Changes

- [#391](https://github.com/TanStack/hotkeys/pull/391) [`550da3f`](https://github.com/TanStack/hotkeys/commit/550da3f9845d4deee0fa5ee4c66fe02b73e30f98) - Update `@tanstack/devtools-utils` to 0.9. `@tanstack/hotkeys-devtools` also updates `@tanstack/devtools-ui` to 0.9 and raises its minimum `solid-js`, `@solidjs/web`, and `match-sorter` versions.

## 1.15.2

### Patch Changes

- Updated dependencies [[`5e061f3`](https://github.com/TanStack/hotkeys/commit/5e061f3badb568cbf273d9aa7906b47636d78722), [`084e758`](https://github.com/TanStack/hotkeys/commit/084e758a2df1a39f7b3b6bff8cfae30ffddcde1a)]:
  - @tanstack/hotkeys@1.1.0

## 1.15.1

### Patch Changes

- [#380](https://github.com/TanStack/hotkeys/pull/380) [`4ea4c61`](https://github.com/TanStack/hotkeys/commit/4ea4c6104911452c9a44f544c92d60abda933031) - With the devtools panel open, a Solid app that registers a hotkey, activates a scope, publishes app hotkeys or sets a custom hotkey directly in a component body or memo no longer throws `REACTIVE_WRITE_IN_OWNED_SCOPE`. The panel mirrors those stores, and its mirror writes now opt in with Solid's `ownedWrite`.
- Updated dependencies [[`5189365`](https://github.com/TanStack/hotkeys/commit/5189365206d20d83261ff48da7a3a0a9b5912b02)]:
  - @tanstack/hotkeys@1.0.1

## 1.15.0

### Minor Changes

- [#375](https://github.com/TanStack/hotkeys/pull/375) [`c403767`](https://github.com/TanStack/hotkeys/commit/c4037679c4fbdce6c346d981a68dcde78c74a5de) - Show suspended hotkeys and app hotkey conflicts in the devtools panel.

  - A registration that core reports as `'suspended'` now gets a `suspended` badge instead of `on`. Its details show the status and the reason: an exclusive scope, a scope that nothing has activated, or `suspendCharacterKeys`. Rows that can't fire, suspended or disabled, are dimmed.
  - While `suspendCharacterKeys` is on, a notice above the list counts the hotkeys it stops.
  - The panel runs `findAppHotkeyConflicts` on the app hotkeys of a provider, custom hotkeys included, and lists each pair that collides with the platforms they collide on. Rows and details of those app hotkeys show the conflict, and each name selects that app hotkey.

### Patch Changes

- Updated dependencies [[`662b9e5`](https://github.com/TanStack/hotkeys/commit/662b9e592bc101c9abfa95a8b66e3e5e8b5fb85a), [`5df3a71`](https://github.com/TanStack/hotkeys/commit/5df3a71263cf392e5cf4bed77d7c77ee389e14e8)]:
  - @tanstack/hotkeys@1.0.0

## 1.14.9

### Patch Changes

- Updated dependencies [[`4fa3fee`](https://github.com/TanStack/hotkeys/commit/4fa3fee817a566e6cd346dba5f7faea6609ece11), [`4fa3fee`](https://github.com/TanStack/hotkeys/commit/4fa3fee817a566e6cd346dba5f7faea6609ece11)]:
  - @tanstack/hotkeys@0.50.0

## 1.14.8

### Patch Changes

- Updated dependencies [[`7343a5b`](https://github.com/TanStack/hotkeys/commit/7343a5ba6887a27bc966af2884c26c2d7eb83cbb), [`7343a5b`](https://github.com/TanStack/hotkeys/commit/7343a5ba6887a27bc966af2884c26c2d7eb83cbb), [`cdadaa2`](https://github.com/TanStack/hotkeys/commit/cdadaa2d21d43d85573b20234ae630d77f4a81e2), [`cdadaa2`](https://github.com/TanStack/hotkeys/commit/cdadaa2d21d43d85573b20234ae630d77f4a81e2)]:
  - @tanstack/hotkeys@0.49.1

## 1.14.7

### Patch Changes

- Updated dependencies [[`fb57f93`](https://github.com/TanStack/hotkeys/commit/fb57f9381f4a4ebd40d43ecd039a39594f1a882d)]:
  - @tanstack/hotkeys@0.49.0

## 1.14.6

### Patch Changes

- Updated dependencies [[`78116a8`](https://github.com/TanStack/hotkeys/commit/78116a8d5ff82c17a803986f4feb8f96fbe95094)]:
  - @tanstack/hotkeys@0.48.0

## 1.14.5

### Patch Changes

- Updated dependencies [[`89c5e1a`](https://github.com/TanStack/hotkeys/commit/89c5e1a42c15a61071baa3dfd639d57a1a9f2670), [`89c5e1a`](https://github.com/TanStack/hotkeys/commit/89c5e1a42c15a61071baa3dfd639d57a1a9f2670)]:
  - @tanstack/hotkeys@0.47.0

## 1.14.4

### Patch Changes

- [#355](https://github.com/TanStack/hotkeys/pull/355) [`7f04655`](https://github.com/TanStack/hotkeys/commit/7f04655f1ee3bde5ba72e36819ea97f421b58168) - Require `solid-js` and `@solidjs/web` 2.0.4, `goober` 2.2.0, and `match-sorter` 8.3.2 or newer.
- Updated dependencies [[`2bff06b`](https://github.com/TanStack/hotkeys/commit/2bff06b253aecdac3918cbdff157b53ea6636d27)]:
  - @tanstack/hotkeys@0.46.1

## 1.14.3

### Patch Changes

- Updated dependencies [[`fe995a7`](https://github.com/TanStack/hotkeys/commit/fe995a7984dc5d26582b392318c97ffe3b58defe)]:
  - @tanstack/hotkeys@0.46.0

## 1.14.2

### Patch Changes

- Updated dependencies [[`a770f16`](https://github.com/TanStack/hotkeys/commit/a770f167cb9b86e76e4611afdf607197f76bb635)]:
  - @tanstack/hotkeys@0.45.0

## 1.14.1

### Patch Changes

- Updated dependencies [[`d7cad53`](https://github.com/TanStack/hotkeys/commit/d7cad53aa5433a637d6266890d63c827bb0b6238)]:
  - @tanstack/hotkeys@0.44.0

## 1.14.0

### Minor Changes

- [#344](https://github.com/TanStack/hotkeys/pull/344) [`2df4f17`](https://github.com/TanStack/hotkeys/commit/2df4f17eb8f6d90184170f1c59ded5f77a4ef7fc) - Register one hotkey with different keys per platform. Anywhere a hotkey is registered or formatted, pass an object keyed by platform in place of the chord or sequence, such as `useHotkey({ default: 'Mod+Y', mac: 'Mod+Shift+Z' }, redo)`. Give a `default` and name only the platforms that differ: `mac`, `windows`, or `linux`. `null` leaves a platform without a hotkey, as in `{ default: null, mac: 'Mod+,' }`. An object without a `default` is a type error, so a platform is never left out by accident. The entry is chosen by the same platform that resolves `Mod`, so a provider's `platform` applies. Every adapter's hotkey API, `HotkeyManager.register`, `formatForDisplay`, `formatForAria`, `matchesHeldModifiers`, and `defineAppHotkeys` accept the object. `resolvePlatformHotkey(hotkey, platform)` returns the entry for one platform.

  The same object lists more hotkeys for one action in `alternates`, such as `useHotkey({ default: 'Space', alternates: ['K', 'MediaPlayPause'] }, togglePlay)`. Every alternate is active together with the first hotkey, and the options apply to all of them. An alternate is a chord, a sequence, or an object with a `default` and platforms, such as `{ default: 'Mod+Shift+Z', mac: null }`, which resolves the same way as the first hotkey. An array in the list is a sequence, so `['G', 'P']` is two alternates and `[['G', 'P']]` is one. When the hotkeys mix chords and sequences, the callback context is either kind and both kinds' options are accepted. An alternate equal to the first hotkey on a platform registers once. `formatForDisplay` shows the first hotkey, or every hotkey for the platform with the new `alternatesSeparator` option, such as `' or '`. Where a platform has only alternates, the label is the first alternate. `formatForAria` lists every chord, separated by spaces, as `aria-keyshortcuts` allows. The new `resolveHotkeys(hotkey, platform)` returns every hotkey for the platform, with the one labels show first, and `resolveHotkeyAlternates(hotkey, platform)` returns the ones after it. `matchesHeldModifiers` and the hotkey hints follow the hotkey the label shows. Each hotkey that registers is its own registration behind one handle, and every registration after the first has `alternateOf`, the `id` of the first, in registration views. In `useHotkeys` and the other plural APIs, a hotkey object accepts the options of both kinds. A custom app hotkey replaces the alternates too. `HotkeyAlternate` is the type of one alternate.

  An app hotkey declared this way keeps the object in `hotkey` and `defaultHotkey`, so `AppHotkey['hotkey']` is now `Hotkey | PlatformHotkeys<Hotkey> | null`. Code that passes it to a function that takes a chord or a sequence, such as `areHotkeysEqual`, resolves it first with `resolvePlatformHotkey`. A custom hotkey is still one chord or sequence. It replaces the whole object, and the saved format is unchanged.

  `RegisterableHotkey` now includes the object. The new `RegisterableChordOrSequence` names a chord or a sequence alone, which is what `parseHotkey`, `normalizeHotkey`, `areHotkeysEqual`, and `findHotkeyConflicts` take. A chord object such as `{ key: 'S', mod: true }` can no longer carry a `default`, `mac`, `windows`, `linux`, or `alternates` property. An object keyed by platform can't carry `key`, `code`, or a modifier.

  A hotkey object with a key that no hotkey object has is now a type error in every adapter's hotkey function and in `HotkeyManager.register`, such as a misspelled platform in `{ default: 'Mod+Y', macos: 'Mod+J' }` or a misspelled modifier in `{ key: 'S', shfit: true }`. Both compiled before, and the extra key was ignored. The check covers an object written inline or held in a variable, the chord object of a platform entry or an alternate, and a chord object in a sequence, such as `['G', { key: 'H', shfit: true }]`. Each adapter's hotkey hint function and the Lit `HotkeyController` and `HotkeyHintController` check the same way. `HotkeyController` now types its options and its callback context by the kind of its hotkey, as the `@hotkey` decorator does, so `timeout` on a chord is a type error there too. The plural APIs, such as `useHotkeys`, check a hotkey object written inline but not one held in a variable or returned from a getter. Adapter authors get the same check with the new `KnownHotkey` type.

  The devtools show a hotkey per platform. A row whose hotkey differs by platform has a `per platform` badge, and its details list the macOS, Windows, and Linux entries, each followed by its alternates. The row of an alternate has an `alternate` badge. App hotkeys resolve on the platform of their provider, not on the detected platform, and an app hotkey with no entry for that platform reads `No hotkey on Windows` in place of `Unassigned`. To support this, a registration view has `platformHotkeys`, the object it was registered with, and `AppHotkeysStore` has a `platform` getter.

  Every adapter's hotkey function now has one signature for hotkeys and app hotkeys, in place of an overload for each. A type error is reported on the hotkey that caused it, such as the misspelled key or the object with an invalid chord, not on the call. A wrapper whose hotkey is generic still compiles: a type parameter, as in `function useShortcut<T extends Hotkey>(hotkey: T) { useHotkey(hotkey, run) }`, or a type built from one, such as `shortcuts[name]` or `` `Mod+${key}` ``. Inside such a wrapper the hotkey is not checked and the function takes the options every kind shares. A wrapper that forwards a callback or options typed by the hotkey's kind, such as `options?: UseHotkeyOptionsFor<T>`, no longer compiles. Type its parameters with `IfTypeParameter` as the hotkey function does, or cast inside the wrapper. `IfTypeParameter` is the type behind that, and `AdapterHotkeyInput` and `AdapterCallbackContextFor` in `@tanstack/hotkeys/adapter` are the types behind the signature. Each adapter's `OptionsFor` type no longer constrains its parameter.

  The types need TypeScript 5.4 or later, and `defineAppHotkeys` needs TypeScript 6.0 or later for a declaration with more than a `hotkey`, or with `alternates` written inline. An earlier version now names that in its error.

### Patch Changes

- Updated dependencies [[`807eebb`](https://github.com/TanStack/hotkeys/commit/807eebb466a3cdc6bf0458e93441a7514039da1e), [`2df4f17`](https://github.com/TanStack/hotkeys/commit/2df4f17eb8f6d90184170f1c59ded5f77a4ef7fc)]:
  - @tanstack/hotkeys@0.43.0

## 1.13.10

### Patch Changes

- Updated dependencies [[`e3c5fde`](https://github.com/TanStack/hotkeys/commit/e3c5fdec4fd5a539a93a1d7b1b979ff06a470501)]:
  - @tanstack/hotkeys@0.42.1

## 1.13.9

### Patch Changes

- Updated dependencies [[`a577e1e`](https://github.com/TanStack/hotkeys/commit/a577e1ef4fbdd31ba25bd83fc0b5cca2ef42f2a2), [`a577e1e`](https://github.com/TanStack/hotkeys/commit/a577e1ef4fbdd31ba25bd83fc0b5cca2ef42f2a2)]:
  - @tanstack/hotkeys@0.42.0

## 1.13.8

### Patch Changes

- Updated dependencies [[`edee89e`](https://github.com/TanStack/hotkeys/commit/edee89e076740813a1b144eabfe67bdf38097236)]:
  - @tanstack/hotkeys@0.41.2

## 1.13.7

### Patch Changes

- Updated dependencies [[`3bd9117`](https://github.com/TanStack/hotkeys/commit/3bd9117c48542fa15d8950ee2dd0477d9641e8b2)]:
  - @tanstack/hotkeys@0.41.1

## 1.13.6

### Patch Changes

- Updated dependencies [[`986a952`](https://github.com/TanStack/hotkeys/commit/986a952f636556e48fcd939ca70668ff93699805), [`986a952`](https://github.com/TanStack/hotkeys/commit/986a952f636556e48fcd939ca70668ff93699805), [`986a952`](https://github.com/TanStack/hotkeys/commit/986a952f636556e48fcd939ca70668ff93699805), [`986a952`](https://github.com/TanStack/hotkeys/commit/986a952f636556e48fcd939ca70668ff93699805)]:
  - @tanstack/hotkeys@0.41.0

## 1.13.5

### Patch Changes

- Updated dependencies [[`0b0e4fa`](https://github.com/TanStack/hotkeys/commit/0b0e4faa9e6ec21f6d238c029a8815a4c420af68)]:
  - @tanstack/hotkeys@0.40.2

## 1.13.4

### Patch Changes

- Updated dependencies [[`d68f11c`](https://github.com/TanStack/hotkeys/commit/d68f11c0262f224c73af9076cbd48e5db4c312b3)]:
  - @tanstack/hotkeys@0.40.1

## 1.13.3

### Patch Changes

- [#323](https://github.com/TanStack/hotkeys/pull/323) [`60066c8`](https://github.com/TanStack/hotkeys/commit/60066c890a0f6f316082503c4daad56f891357bf) - Add `trigger()` to run a registration's callback without a key press, such as from a command palette. It is on registration views, such as those from `useHotkeyRegistrations()`, on the handle `register` returns, and on the manager as `trigger(id)`. The callback gets the same context as a key press and, unless you pass an event, a `keydown` for the hotkey (a `keyup` for a keyup hotkey) that is never dispatched. Only `enabled` is checked; scopes, focus, `ignoreInputs`, and `requireReset` don't apply, and `preventDefault` and `stopPropagation` aren't applied to the event. Triggering a sequence ends its attempt in progress. The devtools Trigger button now uses it, so it no longer runs disabled hotkeys.
- Updated dependencies [[`60066c8`](https://github.com/TanStack/hotkeys/commit/60066c890a0f6f316082503c4daad56f891357bf), [`60066c8`](https://github.com/TanStack/hotkeys/commit/60066c890a0f6f316082503c4daad56f891357bf), [`60066c8`](https://github.com/TanStack/hotkeys/commit/60066c890a0f6f316082503c4daad56f891357bf)]:
  - @tanstack/hotkeys@0.40.0

## 1.13.2

### Patch Changes

- Updated dependencies [[`54a14dd`](https://github.com/TanStack/hotkeys/commit/54a14ddc4520bff0edd7a3c55b4c0db068d1bf1b), [`54a14dd`](https://github.com/TanStack/hotkeys/commit/54a14ddc4520bff0edd7a3c55b4c0db068d1bf1b), [`3471fbe`](https://github.com/TanStack/hotkeys/commit/3471fbe9f4eaeb3ff53f33d30a1187e4a9ffdeee), [`54a14dd`](https://github.com/TanStack/hotkeys/commit/54a14ddc4520bff0edd7a3c55b4c0db068d1bf1b)]:
  - @tanstack/hotkeys@0.39.1

## 1.13.1

### Patch Changes

- Updated dependencies [[`729cf66`](https://github.com/TanStack/hotkeys/commit/729cf66c27202dab33babb3744acc4f738d3cd8f), [`729cf66`](https://github.com/TanStack/hotkeys/commit/729cf66c27202dab33babb3744acc4f738d3cd8f)]:
  - @tanstack/hotkeys@0.39.0

## 1.13.0

### Minor Changes

- [#316](https://github.com/TanStack/hotkeys/pull/316) [`2bfc5f1`](https://github.com/TanStack/hotkeys/commit/2bfc5f11dae08c4f996cf761db1bfc8db8caf6a8) - Track whether Caps Lock, Num Lock, and Scroll Lock are on. `KeyStateTracker` adds `locks` to its store state and a `getKeyLockState(key)` method. Each value is `true`, `false`, or `null`. It stays `null` until the user presses a key, clicks, or moves the mouse, because browsers can't report lock state on page load. It goes back to `null` when the window loses focus or the page is hidden. Num Lock and Scroll Lock are always `null` on macOS and iOS, where browsers don't report them. The tracker reads lock state only from real user input.

  Each framework adapter provides a reactive helper for reading lock state:

  - `useKeyLockState` (React, Preact, Octane, Vue, Ember)
  - `createKeyLockState` (Solid, and on Alpine scopes)
  - `getKeyLockState` (Svelte)
  - `injectKeyLockState` (Angular)
  - `KeyLockStateController` (Lit)

  The devtools panel shows each lock as on, off, unknown, or unavailable next to the held keys.

### Patch Changes

- Updated dependencies [[`2bfc5f1`](https://github.com/TanStack/hotkeys/commit/2bfc5f11dae08c4f996cf761db1bfc8db8caf6a8)]:
  - @tanstack/hotkeys@0.38.0

## 1.12.4

### Patch Changes

- [#315](https://github.com/TanStack/hotkeys/pull/315) [`f9fc17f`](https://github.com/TanStack/hotkeys/commit/f9fc17f0bbb537e70119ec81cec5d3d94294aa8e) - Add `HotkeyManager.suspendCharacterKeys()` and the `suspendCharacterKeys` provider option so apps can let users turn off character key shortcuts for WCAG 2.1.4.

  A character key shortcut is a document-level hotkey whose every step types a character, alone or with `Shift`, such as `'K'`, `'?'`, `'Shift+K'`, `'Space'`, or `['G', 'H']`. While suspended, those hotkeys do not fire and report the status `'suspended'`. Hotkeys with `Control`, `Alt`, or `Meta`, non-character keys such as `Escape` or `F1`, and hotkeys targeted at an element keep working.

  Suspensions are counted like scope activations, and `HotkeyScopesState` now includes `characterKeysSuspended`. Bind the provider option to a user setting with `<HotkeysProvider suspendCharacterKeys={!settings.characterKeyShortcuts}>` (or `provideHotkeys({ suspendCharacterKeys })` in Angular).

- Updated dependencies [[`f9fc17f`](https://github.com/TanStack/hotkeys/commit/f9fc17f0bbb537e70119ec81cec5d3d94294aa8e), [`f9fc17f`](https://github.com/TanStack/hotkeys/commit/f9fc17f0bbb537e70119ec81cec5d3d94294aa8e)]:
  - @tanstack/hotkeys@0.37.0

## 1.12.3

### Patch Changes

- Updated dependencies [[`05be129`](https://github.com/TanStack/hotkeys/commit/05be1291a103f39c2570697d44e8df5e039f4497), [`05be129`](https://github.com/TanStack/hotkeys/commit/05be1291a103f39c2570697d44e8df5e039f4497), [`05be129`](https://github.com/TanStack/hotkeys/commit/05be1291a103f39c2570697d44e8df5e039f4497), [`05be129`](https://github.com/TanStack/hotkeys/commit/05be1291a103f39c2570697d44e8df5e039f4497), [`05be129`](https://github.com/TanStack/hotkeys/commit/05be1291a103f39c2570697d44e8df5e039f4497), [`05be129`](https://github.com/TanStack/hotkeys/commit/05be1291a103f39c2570697d44e8df5e039f4497), [`b6ecd58`](https://github.com/TanStack/hotkeys/commit/b6ecd587ecbefe5e0ed667ec6dbbf843cf36577b), [`05be129`](https://github.com/TanStack/hotkeys/commit/05be1291a103f39c2570697d44e8df5e039f4497), [`05be129`](https://github.com/TanStack/hotkeys/commit/05be1291a103f39c2570697d44e8df5e039f4497), [`05be129`](https://github.com/TanStack/hotkeys/commit/05be1291a103f39c2570697d44e8df5e039f4497)]:
  - @tanstack/hotkeys@0.36.0

## 1.12.2

### Patch Changes

- Updated dependencies [[`15d225f`](https://github.com/TanStack/hotkeys/commit/15d225f5a0883143b484985215675251f6d2cbb6), [`15d225f`](https://github.com/TanStack/hotkeys/commit/15d225f5a0883143b484985215675251f6d2cbb6), [`15d225f`](https://github.com/TanStack/hotkeys/commit/15d225f5a0883143b484985215675251f6d2cbb6), [`15d225f`](https://github.com/TanStack/hotkeys/commit/15d225f5a0883143b484985215675251f6d2cbb6)]:
  - @tanstack/hotkeys@0.35.0

## 1.12.1

### Patch Changes

- [#301](https://github.com/TanStack/hotkeys/pull/301) [`00bc764`](https://github.com/TanStack/hotkeys/commit/00bc7643c72d5de35b8f214f9be9cb20e5de421a) - Production builds no longer bundle the devtools panel's JavaScript. The default entry's no-op panel and plugin now live in their own module, so bundlers drop the real panel, the devtools core and the Solid runtime when `NODE_ENV` is not `development`. With the documented React setup, that removes about 2.7 kB gzip under Vite and about 53 kB gzip under esbuild.
- Updated dependencies [[`980d86f`](https://github.com/TanStack/hotkeys/commit/980d86fc955c25e396d35b914dc49aa480a51a33), [`26983f5`](https://github.com/TanStack/hotkeys/commit/26983f5ef5c3fb0c158c02f5442937f8669c412c), [`26983f5`](https://github.com/TanStack/hotkeys/commit/26983f5ef5c3fb0c158c02f5442937f8669c412c), [`26983f5`](https://github.com/TanStack/hotkeys/commit/26983f5ef5c3fb0c158c02f5442937f8669c412c), [`26983f5`](https://github.com/TanStack/hotkeys/commit/26983f5ef5c3fb0c158c02f5442937f8669c412c), [`26983f5`](https://github.com/TanStack/hotkeys/commit/26983f5ef5c3fb0c158c02f5442937f8669c412c), [`5cbaccf`](https://github.com/TanStack/hotkeys/commit/5cbaccf4a920b153838c066e7193d7c9d1f068e2), [`5cbaccf`](https://github.com/TanStack/hotkeys/commit/5cbaccf4a920b153838c066e7193d7c9d1f068e2), [`5cbaccf`](https://github.com/TanStack/hotkeys/commit/5cbaccf4a920b153838c066e7193d7c9d1f068e2), [`5cbaccf`](https://github.com/TanStack/hotkeys/commit/5cbaccf4a920b153838c066e7193d7c9d1f068e2), [`5cbaccf`](https://github.com/TanStack/hotkeys/commit/5cbaccf4a920b153838c066e7193d7c9d1f068e2), [`5cbaccf`](https://github.com/TanStack/hotkeys/commit/5cbaccf4a920b153838c066e7193d7c9d1f068e2), [`5cbaccf`](https://github.com/TanStack/hotkeys/commit/5cbaccf4a920b153838c066e7193d7c9d1f068e2), [`26983f5`](https://github.com/TanStack/hotkeys/commit/26983f5ef5c3fb0c158c02f5442937f8669c412c), [`be758b3`](https://github.com/TanStack/hotkeys/commit/be758b328cb33041d3602197b93f61e7ed9666a6), [`5cbaccf`](https://github.com/TanStack/hotkeys/commit/5cbaccf4a920b153838c066e7193d7c9d1f068e2), [`26983f5`](https://github.com/TanStack/hotkeys/commit/26983f5ef5c3fb0c158c02f5442937f8669c412c)]:
  - @tanstack/hotkeys@0.34.0

## 1.12.0

### Minor Changes

- [#213](https://github.com/TanStack/hotkeys/pull/213) [`6d5d0a1`](https://github.com/TanStack/hotkeys/commit/6d5d0a1dc4aad1029e5fb9a26cc25552424f138c) - Move the devtools panel to Solid 2, `@tanstack/devtools-ui` 0.8, and `@tanstack/devtools-utils` 0.8, the same as TanStack Devtools 0.17. The panel looks and works the same in every framework, and it needs Node 22.12 or newer.

  `@tanstack/solid-hotkeys-devtools` now needs `solid-js` 2 and `@tanstack/solid-devtools` 0.9 or newer. Solid 1 apps can stay on `@tanstack/solid-hotkeys-devtools@0.13`.

## 1.11.4

### Patch Changes

- Updated dependencies [[`0840d8f`](https://github.com/TanStack/hotkeys/commit/0840d8fe7630b3b76ee4d19618224c3ef2c1d27b), [`c517173`](https://github.com/TanStack/hotkeys/commit/c517173ba8287791c178c39c82dec75bc2d4cc0f), [`0840d8f`](https://github.com/TanStack/hotkeys/commit/0840d8fe7630b3b76ee4d19618224c3ef2c1d27b), [`0840d8f`](https://github.com/TanStack/hotkeys/commit/0840d8fe7630b3b76ee4d19618224c3ef2c1d27b), [`0840d8f`](https://github.com/TanStack/hotkeys/commit/0840d8fe7630b3b76ee4d19618224c3ef2c1d27b), [`571d921`](https://github.com/TanStack/hotkeys/commit/571d921d5302d58829ecbf13f2ba9674f97a391c), [`0840d8f`](https://github.com/TanStack/hotkeys/commit/0840d8fe7630b3b76ee4d19618224c3ef2c1d27b), [`90db9ab`](https://github.com/TanStack/hotkeys/commit/90db9aba332faaca79d25c532e9b3809776588fc), [`c517173`](https://github.com/TanStack/hotkeys/commit/c517173ba8287791c178c39c82dec75bc2d4cc0f)]:
  - @tanstack/hotkeys@0.33.1

## 1.11.3

### Patch Changes

- Updated dependencies [[`8e01130`](https://github.com/TanStack/hotkeys/commit/8e011301ac9a22e53b2b885b4cd5ed6f2737d889)]:
  - @tanstack/hotkeys@0.33.0

## 1.11.2

### Patch Changes

- Updated dependencies [[`5a4a1c6`](https://github.com/TanStack/hotkeys/commit/5a4a1c678cf7f9fd46ca50b4a9e76e997efd078a), [`24d4182`](https://github.com/TanStack/hotkeys/commit/24d41826ef464f6298810d4352429936327f6b8d)]:
  - @tanstack/hotkeys@0.32.0

## 1.11.1

### Patch Changes

- Updated dependencies [[`82727f5`](https://github.com/TanStack/hotkeys/commit/82727f52cd4ac44af999bd664a66586760fdd959)]:
  - @tanstack/hotkeys@0.31.0

## 1.11.0

### Minor Changes

- [#276](https://github.com/TanStack/hotkeys/pull/276) [`5c96d11`](https://github.com/TanStack/hotkeys/commit/5c96d1170d168e19bcbf97073abd1ee49f4cbcdd) - Types that every adapter wrote out for itself now come from one place in `@tanstack/hotkeys`.

  - New types: `MaybeGetter`, `HotkeyEventType`, `KeyIdentity`, `ResolvableModifier`, `HotkeyCommonOptions`, `HotkeyRegistrationsResult`, `RegisteredAppHotkeyListItem`, `CustomHotkeyActions` and `HotkeyRecorderActions`. `HotkeyRecorderState` takes the recorded hotkey type as an optional type argument.
  - Each adapter's types, such as `UseCustomHotkeysResult` and `ReactHotkeyRecorder`, now extend these, and keep their names.
  - `@tanstack/hotkeys/adapter` adds helpers that the adapters shared by copy: hint visibility, the label formatter, keyboard layout following, the app hotkeys store lookup and custom hotkey actions.
  - `@tanstack/hotkeys-devtools` exports `HOTKEYS_DEVTOOLS_PLUGIN_NAME`, `HOTKEYS_DEVTOOLS_DEFAULT_PROPS` and `HotkeysDevtoolsRenderPlugin`, which the framework devtools plugins extend.

  Behavior is unchanged.

### Patch Changes

- Updated dependencies [[`5c96d11`](https://github.com/TanStack/hotkeys/commit/5c96d1170d168e19bcbf97073abd1ee49f4cbcdd)]:
  - @tanstack/hotkeys@0.30.0

## 1.10.0

### Minor Changes

- [#274](https://github.com/TanStack/hotkeys/pull/274) [`e2c7f45`](https://github.com/TanStack/hotkeys/commit/e2c7f4535e6ae494c6feb8756cf31f45689ae45f) - Labels of physical bindings now follow the user's keyboard layout where the browser reports it. `[KeyQ]` displayed as `Q`, the key's US character. It now displays as `A` on a French AZERTY keyboard in Chromium browsers. Firefox and Safari report no layout, so labels keep their US form there.

  - Each adapter's label primitive, such as `useFormatForDisplay`, loads the layout after the first label mounts and uses it. Server-rendered labels hydrate with the US form and update when the layout arrives. `formatForDisplay` called directly is unchanged: it uses only a `layoutMap` you pass.
  - A new layout primitive in every adapter, such as `useKeyboardLayout`, returns the layout for labels you draw yourself.
  - `loadKeyboardLayout()` loads the layout with `navigator.keyboard.getLayoutMap()` and reads it again when the window regains focus. `getKeyboardLayoutStore()` holds the result. Use them without an adapter.
  - To never ask the browser for the layout, set `keyboardLayout: false` in the provider's default options, or in the scope's options in Alpine and Ember.
  - Devtools show the loaded layout, and mark the keys it relabels.

  Matching and recording never use the layout. Providers don't import the loader, so an app that registers hotkeys and never formats a label or reads the layout doesn't bundle it. Alpine scopes carry every primitive, the layout one included.

### Patch Changes

- Updated dependencies [[`7d9cccc`](https://github.com/TanStack/hotkeys/commit/7d9cccc3815434c817412c7a3c167613f599a044), [`94358d5`](https://github.com/TanStack/hotkeys/commit/94358d54fd72a38952b6fb68560b48043a3f8277), [`e2c7f45`](https://github.com/TanStack/hotkeys/commit/e2c7f4535e6ae494c6feb8756cf31f45689ae45f), [`7d9cccc`](https://github.com/TanStack/hotkeys/commit/7d9cccc3815434c817412c7a3c167613f599a044)]:
  - @tanstack/hotkeys@0.29.0

## 1.9.6

### Patch Changes

- Updated dependencies [[`c2ae220`](https://github.com/TanStack/hotkeys/commit/c2ae220c44c49e5b59a7bfb52248de320a795327), [`e7b1af6`](https://github.com/TanStack/hotkeys/commit/e7b1af6c1210dd93623200378d2aaf8e357dd9a6), [`c2ae220`](https://github.com/TanStack/hotkeys/commit/c2ae220c44c49e5b59a7bfb52248de320a795327), [`c2ae220`](https://github.com/TanStack/hotkeys/commit/c2ae220c44c49e5b59a7bfb52248de320a795327), [`f8a1f08`](https://github.com/TanStack/hotkeys/commit/f8a1f08596e7712addb6d514c7771fa61b78ca7e)]:
  - @tanstack/hotkeys@0.28.0

## 1.9.5

### Patch Changes

- [#264](https://github.com/TanStack/hotkeys/pull/264) [`e70d4d4`](https://github.com/TanStack/hotkeys/commit/e70d4d43c1e29b80c46ffe6fdd93e3233e470ade) - Raise the `match-sorter` dependency floor to ^8.3.1

## 1.9.4

### Patch Changes

- Updated dependencies [[`0dddcf4`](https://github.com/TanStack/hotkeys/commit/0dddcf4c2866df98068165bbf9977b0c755a138a), [`0dddcf4`](https://github.com/TanStack/hotkeys/commit/0dddcf4c2866df98068165bbf9977b0c755a138a)]:
  - @tanstack/hotkeys@0.27.1

## 1.9.3

### Patch Changes

- [#256](https://github.com/TanStack/hotkeys/pull/256) [`6f50749`](https://github.com/TanStack/hotkeys/commit/6f50749299e9732db9701a4204e502b92db4c098) - Rows in the devtools hotkey list now keep their place when registrations change, so a row flashes when its hotkey fires.
- Updated dependencies [[`6f50749`](https://github.com/TanStack/hotkeys/commit/6f50749299e9732db9701a4204e502b92db4c098), [`6f50749`](https://github.com/TanStack/hotkeys/commit/6f50749299e9732db9701a4204e502b92db4c098), [`6f50749`](https://github.com/TanStack/hotkeys/commit/6f50749299e9732db9701a4204e502b92db4c098), [`6f50749`](https://github.com/TanStack/hotkeys/commit/6f50749299e9732db9701a4204e502b92db4c098), [`6f50749`](https://github.com/TanStack/hotkeys/commit/6f50749299e9732db9701a4204e502b92db4c098), [`6f50749`](https://github.com/TanStack/hotkeys/commit/6f50749299e9732db9701a4204e502b92db4c098), [`6f50749`](https://github.com/TanStack/hotkeys/commit/6f50749299e9732db9701a4204e502b92db4c098), [`6f50749`](https://github.com/TanStack/hotkeys/commit/6f50749299e9732db9701a4204e502b92db4c098)]:
  - @tanstack/hotkeys@0.27.0

## 1.9.2

### Patch Changes

- Updated dependencies [[`934af6f`](https://github.com/TanStack/hotkeys/commit/934af6f2faa7e99332233a06c9d0086396f4274d), [`9bb0125`](https://github.com/TanStack/hotkeys/commit/9bb012526313a433bb3598a98056459f99a4ce4f), [`0d28f6a`](https://github.com/TanStack/hotkeys/commit/0d28f6ab5e4b47d86b3f60eb9a5e2cf6a47d0beb)]:
  - @tanstack/hotkeys@0.26.0

## 1.9.1

### Patch Changes

- Updated dependencies [[`32727ea`](https://github.com/TanStack/hotkeys/commit/32727ea6b761671d6717cd9c8e4e7f78f514d98f)]:
  - @tanstack/hotkeys@0.25.1

## 1.9.0

### Minor Changes

- [#230](https://github.com/TanStack/hotkeys/pull/230) [`779b8a4`](https://github.com/TanStack/hotkeys/commit/779b8a4a51af526b84bf0e1244431e4e45634114) - `validateHotkey` and the recorder now return reason codes instead of English text, so apps write their own messages. Each error and warning from `validateHotkey` is a `HotkeyIssue` such as `{ reason: 'unknown-modifier', part: 'Ctl' }`, and issues in a sequence carry the index of their `step` instead of a `Step 2:` prefix. A `RecorderRejection` keeps its `reason` but no longer has a built-in `message`. It has a `message` only when your `validate` callback returns one. The `'invalid'` rejection reason is now `'whitespace'`. The devtools panel lists each problem in a hotkey's details, in plain words. Console warnings and thrown errors are now one short line that starts with `[hotkeys]`. App hotkeys no longer warn about saved custom hotkeys with an unknown id or an invalid value; they're still dropped. `setCustomHotkey` with an unknown id no longer warns either. Development warnings no longer throw a `ReferenceError` where `process` is undefined, such as plain ESM loaded from a CDN.

### Patch Changes

- [#233](https://github.com/TanStack/hotkeys/pull/233) [`ef29e7b`](https://github.com/TanStack/hotkeys/commit/ef29e7bc99848712d469d7bc0195db99f25f401b) - Raise dependency floors: `@embroider/addon-shim` to ^1.11.0 in `@tanstack/ember-hotkeys`, and `solid-js` to ^1.9.18 in `@tanstack/hotkeys-devtools`
- Updated dependencies [[`779b8a4`](https://github.com/TanStack/hotkeys/commit/779b8a4a51af526b84bf0e1244431e4e45634114), [`779b8a4`](https://github.com/TanStack/hotkeys/commit/779b8a4a51af526b84bf0e1244431e4e45634114), [`779b8a4`](https://github.com/TanStack/hotkeys/commit/779b8a4a51af526b84bf0e1244431e4e45634114), [`846509d`](https://github.com/TanStack/hotkeys/commit/846509d2366c7c47a00b4f35eb6fdda8d3b43632)]:
  - @tanstack/hotkeys@0.25.0

## 1.8.1

### Patch Changes

- Updated dependencies [[`b5e429a`](https://github.com/TanStack/hotkeys/commit/b5e429ab26366a9ed188c9e7cd774fb93dbee1f1), [`d3adb24`](https://github.com/TanStack/hotkeys/commit/d3adb24ae133507b02401404f11b931b86fb2255), [`d3adb24`](https://github.com/TanStack/hotkeys/commit/d3adb24ae133507b02401404f11b931b86fb2255), [`d3adb24`](https://github.com/TanStack/hotkeys/commit/d3adb24ae133507b02401404f11b931b86fb2255), [`d3adb24`](https://github.com/TanStack/hotkeys/commit/d3adb24ae133507b02401404f11b931b86fb2255), [`04c7445`](https://github.com/TanStack/hotkeys/commit/04c7445967e059f4bffa050b49c9f9d65260a959)]:
  - @tanstack/hotkeys@0.24.0

## 1.8.0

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
  - @tanstack/hotkeys@0.23.0

## 1.7.3

### Patch Changes

- Updated dependencies [[`93b8b5e`](https://github.com/TanStack/hotkeys/commit/93b8b5e2102f1e973496fef8fbff086bfddc89f5)]:
  - @tanstack/hotkeys@0.22.1

## 1.7.2

### Patch Changes

- Updated dependencies [[`a080a84`](https://github.com/TanStack/hotkeys/commit/a080a848a117f91e99f27ec002ac2dcc3338d25c)]:
  - @tanstack/hotkeys@0.22.0

## 1.7.1

### Patch Changes

- Updated dependencies [[`a179ef6`](https://github.com/TanStack/hotkeys/commit/a179ef6d3410dfe6fc932e09f55330d16297507f), [`a179ef6`](https://github.com/TanStack/hotkeys/commit/a179ef6d3410dfe6fc932e09f55330d16297507f), [`a179ef6`](https://github.com/TanStack/hotkeys/commit/a179ef6d3410dfe6fc932e09f55330d16297507f)]:
  - @tanstack/hotkeys@0.21.0

## 1.7.0

### Minor Changes

- [#211](https://github.com/TanStack/hotkeys/pull/211) [`8b93ed5`](https://github.com/TanStack/hotkeys/commit/8b93ed5076532efeffce6b37ee56e4ea007a465b) - Key names are case-sensitive, and key aliases are no longer resolved, which removes the key-name lookup tables from every bundle. Typed hotkeys, recording, matching, and display behave as before.

  - Spellings that the hotkey types don't allow, such as `escape`, `Esc`, `f1`, `Plus`, or `pgdn`, now stay as written and don't match. Use the canonical names: `Escape`, `F1`, `+`, `PageDown`. Letters still match in any case, and modifier aliases such as `Ctrl`, `Cmd`, and `Option` still work.
  - `validateHotkey` and `checkHotkey` warn about keys that aren't written like a known key, such as `escape`, instead of checking a list of key names. In development, registering such a hotkey logs a warning that it may never fire.
  - `formatForDisplay` accepts hotkeys only, including single keys and modifiers on their own such as `'Shift'`, instead of any string. Pass a key from a `KeyboardEvent`, such as a held key from `useHeldKeys`, as `{ key }`.
  - `HotkeyManager.triggerRegistration` moves into the devtools package, which was its only user.
  - The recorder rejects whitespace characters, such as the non-breaking space from Option+Space on macOS, with the message "Whitespace keys cannot be recorded".
  - Saved custom hotkeys and display labels ignore names inherited from `Object.prototype`, such as `toString`. Previously, saved custom hotkeys could keep those ids, and `formatForDisplay` could show function source text for them.

- [#211](https://github.com/TanStack/hotkeys/pull/211) [`8b93ed5`](https://github.com/TanStack/hotkeys/commit/8b93ed5076532efeffce6b37ee56e4ea007a465b) - Each devtools adapter now lists its TanStack Devtools host as an optional peer dependency at the current release, such as `@tanstack/react-devtools` 0.10.14. Older hosts pass the plugin a theme string instead of props, so the panel ignored the theme, and TypeScript rejects the React plugin since `@tanstack/react-hotkeys-devtools` 0.12.0. Package managers now warn about an old host at install time.

  Update `@tanstack/devtools-utils` and `@tanstack/devtools-ui` to 0.7.2. The Preact panel now unmounts its core on Preact 11 (TanStack/devtools#551).

### Patch Changes

- Updated dependencies [[`8b93ed5`](https://github.com/TanStack/hotkeys/commit/8b93ed5076532efeffce6b37ee56e4ea007a465b), [`8b93ed5`](https://github.com/TanStack/hotkeys/commit/8b93ed5076532efeffce6b37ee56e4ea007a465b), [`8b93ed5`](https://github.com/TanStack/hotkeys/commit/8b93ed5076532efeffce6b37ee56e4ea007a465b), [`8b93ed5`](https://github.com/TanStack/hotkeys/commit/8b93ed5076532efeffce6b37ee56e4ea007a465b)]:
  - @tanstack/hotkeys@0.20.0

## 1.6.1

### Patch Changes

- [#204](https://github.com/TanStack/hotkeys/pull/204) [`5053876`](https://github.com/TanStack/hotkeys/commit/5053876bbd97d6b056cef9eddddcc4e28c249aba) - Fix type errors in the devtools packages with `skipLibCheck: false`. Their declarations used types from `@tanstack/devtools-utils`, which import `@tanstack/devtools` without depending on it, so TypeScript reported `Cannot find module '@tanstack/devtools'`, and with `skipLibCheck: true` the panel props became `any`. The packages now declare their own panel and plugin types. `@tanstack/hotkeys-devtools` exports `HotkeysDevtoolsPanelProps`, `HotkeysDevtoolsTheme` and `HotkeysDevtoolsCoreClass`.

  The React devtools types no longer refer to `JSX` from `react`, which some `@types/react` 18 releases don't export.

- Updated dependencies [[`132e0c9`](https://github.com/TanStack/hotkeys/commit/132e0c99cb4c168ba4f7e0cd5abb5e8eadb70864), [`ebd7e84`](https://github.com/TanStack/hotkeys/commit/ebd7e84a529fddecb495d0cc92beb17876c268e9), [`d43b9aa`](https://github.com/TanStack/hotkeys/commit/d43b9aa6e445fd53a5de428e7eb6aaca5f6008ee)]:
  - @tanstack/hotkeys@0.19.0

## 1.6.0

### Minor Changes

- [#199](https://github.com/TanStack/hotkeys/pull/199) [`431094a`](https://github.com/TanStack/hotkeys/commit/431094a5a5b61a7fd91002fc1cc799373ef54e6e) - Hotkey hints now show only for hotkeys that can fire. `useHotkeyHint` and the other adapters' hint helpers return `false` unless a registration of the hotkey can fire: it's enabled, in an active scope, and, for a hotkey on an element, focus is inside that element. Hotkeys registered with `enabled: false`, hotkeys suspended by an exclusive scope, hotkeys on an element that doesn't have focus, and hotkeys that nothing registered no longer show hints. App hotkeys match their registrations by id, so custom hotkeys still work. To keep the old behavior, call `matchesHeldModifiers`, which still checks only held keys. The new `HotkeyManager.hasActiveRegistration(hotkey)` reports whether a hotkey or app hotkey has a registration that can fire.

  Add `preventDefault: 'always'`. A chord with this option still prevents the browser's action while it can't fire, because it's disabled or its scope is inactive or suspended. For example, a disabled `Mod+S` no longer opens the browser's Save dialog. It doesn't stop propagation, and it still skips typing in text fields. When another hotkey handles the key, that hotkey's options apply instead. Sequences treat `'always'` as `true`. Set it in default options to apply it to every hotkey. We recommend it for most hotkeys; the sensible defaults guide explains when to leave it off, such as for `Mod+C` or `Tab` hotkeys you turn off to hand the key back to the browser. Devtools show `always` for these hotkeys.

  Registration views now have a `status`: `'active'` when the hotkey is enabled and its scope is active, `'suspended'` when its scope is inactive or suspended by an exclusive scope, and `'disabled'` when it has `enabled: false`. To list only the hotkeys that are on, filter by `status === 'active'` instead of checking `enabled` and `isScopeActive` yourself.

  Each adapter has a new API that reads the hotkey manager's scope state and updates when scopes activate or release: `useHotkeyScopesState` in React, Preact, Vue, Ember, and Octane, `createHotkeyScopesState` in Solid and on Alpine's `createHotkeysScope` owner, `injectHotkeyScopesState` in Angular, `getHotkeyScopesState` in Svelte, and `HotkeyScopesStateController` in Lit.

### Patch Changes

- Updated dependencies [[`431094a`](https://github.com/TanStack/hotkeys/commit/431094a5a5b61a7fd91002fc1cc799373ef54e6e)]:
  - @tanstack/hotkeys@0.18.0

## 1.5.0

### Minor Changes

- [#194](https://github.com/TanStack/hotkeys/pull/194) [`db47b22`](https://github.com/TanStack/hotkeys/commit/db47b2211884f0b7f5a58f7b2b8234082294a5c5) - Minor release alongside `@tanstack/hotkeys` 0.17.0, which this package now requires. There are no other changes.

### Patch Changes

- Updated dependencies [[`db47b22`](https://github.com/TanStack/hotkeys/commit/db47b2211884f0b7f5a58f7b2b8234082294a5c5)]:
  - @tanstack/hotkeys@0.17.0

## 1.4.1

### Patch Changes

- Updated dependencies [[`daecd95`](https://github.com/TanStack/hotkeys/commit/daecd9508f16a016a7a30314e3d63a5fd76a654d)]:
  - @tanstack/hotkeys@0.16.1

## 1.4.0

### Minor Changes

- [#189](https://github.com/TanStack/hotkeys/pull/189) [`dd1f39d`](https://github.com/TanStack/hotkeys/commit/dd1f39d1f27b7e0aa6d1d85bdc151e3434914a22) - Add hotkey scopes, which turn groups of hotkeys on and off together, such as everything in a dialog.

  - Every hotkey belongs to a scope. The default scope, `'global'`, is always active. Pass `scope` to a hotkey to put it in another scope.
  - `HotkeyManager.activateScope(scope, options)` activates a scope until you call the function it returns. When hotkeys in two active scopes match the same key, a nested scope beats the scopes around it, and otherwise the most recently activated scope wins.
  - An exclusive scope suspends every other scope, including `'global'`, while it's active. Pass `exclusive: { allow: ['global'] }` to keep some scopes working.
  - `HotkeyManager.scopes` publishes which scopes are active, suspended, allowed, and exclusive. `isScopeActive(scope)` reports whether a scope's hotkeys can fire.
  - In React, Preact, Solid, Vue, Svelte, and Octane, `HotkeysProvider` takes `scope`, `exclusive`, and `enabled`. Hotkeys registered inside a scoped provider belong to its scope, which is active while the provider is mounted and enabled. Vue's `provideHotkeysContext` and Svelte's `setHotkeysContext` take the same options. In Angular, pass them to `provideHotkeys` in a component's `providers`.
  - In Lit, Alpine, and Ember, activate scopes with the hotkey manager, and pass `scope` to the hotkeys that belong to them.
  - App hotkeys can declare a `scope`. App hotkeys in different scopes can share a hotkey without a conflict. The app hotkey list reports `'suspended'` for an app hotkey whose enabled registrations are all in inactive scopes.
  - Devtools group registrations by scope and show which scopes are active, suspended, allowed, or exclusive.

### Patch Changes

- [#189](https://github.com/TanStack/hotkeys/pull/189) [`dd1f39d`](https://github.com/TanStack/hotkeys/commit/dd1f39d1f27b7e0aa6d1d85bdc151e3434914a22) - Types and functions now follow one naming rule: a hotkey is a chord or a sequence, a chord is keys pressed together, and a sequence is chords pressed one after another. A name with `Hotkey` alone accepts both kinds. Names for one kind say `Chord` or `Sequence`.

  Hotkey callbacks receive a context with the same chord and sequence shapes as registration views. A chord's callback gets `{ kind: 'chord', hotkey, parsedChord }`. A sequence's callback gets `{ kind: 'sequence', hotkey, parsedSequence }` with every step parsed. Before, a sequence's `parsedHotkey` held only its last step. The recorder's `validate` context is split the same way: `{ kind: 'chord', event, parsedChord }` or `{ kind: 'sequence', events, parsedSequence }`.

  `useHotkey`, `HotkeyManager.register`, the Lit `@hotkey` decorator, and the other APIs that take one hotkey type the context from the hotkey you pass, so a chord's callback can read `parsedChord` without a check. Callbacks in `useHotkeys` arrays, and callbacks typed `HotkeyCallback`, receive either shape. Check `context.kind` before reading `parsedChord` or `parsedSequence`. A one-step array such as `['Escape']` now gets chord options and chord context, which matches how it registers.

  Sequence steps can be chord objects as well as strings, such as `[{ key: 'K', mod: true }, 'C']`. The new `RegisterableHotkeySequence` type describes them. Registered sequences store each step as a string.

  Every step that advances a sequence now calls `preventDefault`, not only the last one. In `['Mod+K', 'Mod+C']`, the browser no longer runs its own `Ctrl+K` on the first step. `stopPropagation` still applies only on the last step, so earlier steps reach other listeners. To let the browser act on every step, set `preventDefault: false`.

  A sequence's progress now clears when its timeout passes, and registration subscribers are notified. Before, progress cleared only on the next key press, so `matchedStepCount` could stay above 0 after the timeout.

  Renamed:

  - `RawHotkey` to `RawHotkeyChord`
  - `ParsedHotkey` to `ParsedHotkeyChord`
  - `SingleModifierHotkey`, `TwoModifierHotkey`, `ThreeModifierHotkey`, and `FourModifierHotkey` to `SingleModifierHotkeyChord`, `TwoModifierHotkeyChord`, `ThreeModifierHotkeyChord`, and `FourModifierHotkeyChord`
  - `parsedHotkey` to `parsedChord` on chord registration views, callback contexts, and recorder validation contexts
  - `createHotkeyHandler` to `createHotkeyChordHandler`, `createMultiHotkeyHandler` to `createMultiHotkeyChordHandler`, `MultiHotkeyHandler` to `MultiHotkeyChordHandler`, and `CreateHotkeyHandlerOptions` to `CreateHotkeyChordHandlerOptions`

  Merged:

  - `parseHotkey` parses chord strings, chord objects, and sequences. It replaces `parseRegisterableHotkey` and `rawHotkeyToParsedHotkey`.
  - `normalizeHotkey` normalizes chord strings, chord objects, parsed chords, and sequences. It replaces `normalizeRegisterableHotkey` and `normalizeHotkeyFromParsed`. Replace `normalizeHotkeyFromEvent(event)` with `normalizeHotkey(parseKeyboardEvent(event))`.
  - `formatHotkey` also formats a parsed sequence, returning one string per step.

- Updated dependencies [[`dd1f39d`](https://github.com/TanStack/hotkeys/commit/dd1f39d1f27b7e0aa6d1d85bdc151e3434914a22), [`dd1f39d`](https://github.com/TanStack/hotkeys/commit/dd1f39d1f27b7e0aa6d1d85bdc151e3434914a22)]:
  - @tanstack/hotkeys@0.16.0

## 1.3.6

### Patch Changes

- Updated dependencies [[`f5a9816`](https://github.com/TanStack/hotkeys/commit/f5a98160488e3facd8a6e608d1423813e362c0dc)]:
  - @tanstack/hotkeys@0.15.1

## 1.3.5

### Patch Changes

- Updated dependencies [[`d7a7e81`](https://github.com/TanStack/hotkeys/commit/d7a7e819db345228f2955729a32d7fc18f8267d4)]:
  - @tanstack/hotkeys@0.15.0

## 1.3.4

### Patch Changes

- [#182](https://github.com/TanStack/hotkeys/pull/182) [`125fde6`](https://github.com/TanStack/hotkeys/commit/125fde6f8ec30f076c40bead0f90ae09b3dc9e1f) - Keep the devtools search box and buttons readable when the host page styles `input` or `button` elements, such as a global `background: white; color: inherit` that made the search text white on white in the dark theme.

## 1.3.3

### Patch Changes

- Updated dependencies [[`a9b29f5`](https://github.com/TanStack/hotkeys/commit/a9b29f511faf33ecaa416b5137f4e66af1d44c06), [`f8f02f0`](https://github.com/TanStack/hotkeys/commit/f8f02f01e17d62f4323357d30f4b9ae50f797a88)]:
  - @tanstack/hotkeys@0.14.0

## 1.3.2

### Patch Changes

- Updated dependencies [[`c2ee2e4`](https://github.com/TanStack/hotkeys/commit/c2ee2e428e0c3cb8a9e5f56ec519e1db267c1ccc), [`3b7c92f`](https://github.com/TanStack/hotkeys/commit/3b7c92f1ed814c0d3ae744b29b04c2ba92c47607)]:
  - @tanstack/hotkeys@0.13.0

## 1.3.1

### Patch Changes

- Updated dependencies [[`575dc91`](https://github.com/TanStack/hotkeys/commit/575dc912dad2efca59175e18aa877eb0996d17bc)]:
  - @tanstack/hotkeys@0.12.1

## 1.3.0

### Minor Changes

- [#175](https://github.com/TanStack/hotkeys/pull/175) [`a71180e`](https://github.com/TanStack/hotkeys/commit/a71180ec7f66be52f0aa268a2c2cce2f742d1602) - Hotkeys now include sequences everywhere, and app hotkeys can be declared up front and customized by users.

  - A hotkey is a chord (`'Mod+S'`) or a sequence (`['G', 'G']`). Every adapter's hotkey and hotkeys APIs, `HotkeyManager.register`, `formatForDisplay`, `areHotkeysEqual`, `validateHotkey`, and hints accept both. A one-step sequence is its chord. Chords accept `requireReset`; sequences accept `timeout`, enforced by types.
  - Every adapter's recorder records sequences with `maxSteps` (default 1).
  - `defineAppHotkeys` declares every app hotkey. Pass them to the adapter's provider as `appHotkeys`, with optional `customHotkeys` and `onCustomHotkeysChange` to persist user changes. Each adapter can read and change them through its app hotkeys, app hotkey list, and custom hotkeys APIs (for example, React's `useAppHotkeys`, `useAppHotkeyList`, and `useCustomHotkeys`). Lit, Alpine, and Ember, which have no provider, use `provideAppHotkeys`. Devtools list declared hotkeys that are not registered.

  Breaking changes (React names shown; other adapters follow their own naming, such as `createHotkey`, `injectHotkey`, or `HotkeyController`):

  | Before                                                                   | After                                                           |
  | ------------------------------------------------------------------------ | --------------------------------------------------------------- |
  | `Hotkey` (one chord)                                                     | `HotkeyChord`; `Hotkey` is now a chord or a sequence            |
  | `SequenceManager`, `getSequenceManager()`                                | `HotkeyManager`, `getHotkeyManager()`                           |
  | `useHotkeySequence(sequence, cb, options)`                               | `useHotkey(sequence, cb, options)`                              |
  | `useHotkeySequences([{ sequence, callback }])`                           | `useHotkeys([{ hotkey: sequence, callback }])`                  |
  | `useHotkeySequenceRecorder(options)`, `HotkeySequenceRecorder`           | `useHotkeyRecorder({ maxSteps, ...options })`, `HotkeyRecorder` |
  | Lit `@hotkeySequence`, `HotkeySequenceController`                        | `@hotkey`, `HotkeyController`                                   |
  | Lit `HotkeySequenceRecorderController`                                   | `HotkeyRecorderController` with `maxSteps`                      |
  | `useHotkeyRegistrations()` → `{ hotkeys, sequences }`                    | One list of chords and sequences; narrow with `kind`            |
  | `SequenceRegistrationView.sequence`                                      | `HotkeySequenceRegistrationView.hotkey`                         |
  | `HotkeyConflict.type`                                                    | `HotkeyConflict.registration.kind`                              |
  | Sequence callback `context.hotkey` (`'G G'`)                             | `context.hotkey` (`['G', 'G']`)                                 |
  | `defaultOptions.hotkeySequence`, `defaultOptions.hotkeySequenceRecorder` | `defaultOptions.hotkey`, `defaultOptions.hotkeyRecorder`        |
  | Vue `provideHotkeysContext(defaultOptions)`                              | `provideHotkeysContext({ defaultOptions, appHotkeys, ... })`    |
  | Svelte `setHotkeysContext(defaultOptions)`                               | `setHotkeysContext({ defaultOptions, appHotkeys, ... })`        |
  | Angular `provideHotkeys(defaultOptions)`                                 | `provideHotkeys({ defaultOptions, appHotkeys, ... })`           |
  | `HotkeyDefinition` (core)                                                | Each adapter's definition type, such as `UseHotkeyDefinition`   |
  | `createHotkeySequenceBindings` (adapter)                                 | `createHotkeyBindings`                                          |
  | `formatHotkeySequence`, `formatWithLabels`                               | `formatForDisplay`                                              |
  | `SequenceManager.resetAll()`                                             | `HotkeyManager.resetSequenceProgress()`                         |

### Patch Changes

- Updated dependencies [[`a71180e`](https://github.com/TanStack/hotkeys/commit/a71180ec7f66be52f0aa268a2c2cce2f742d1602)]:
  - @tanstack/hotkeys@0.12.0

## 1.2.0

### Minor Changes

- [#165](https://github.com/TanStack/hotkeys/pull/165) [`2ebcecf`](https://github.com/TanStack/hotkeys/commit/2ebcecfc673fb7b3b4877624fc832d83532a412a) - Add Alpine, Ember, and Octane adapters with framework-native lifecycle management, scoped defaults, and shared registration reconciliation.

  Support reactive option getters and live recorder options. Follow replacement provider defaults in Solid and Vue, track getters in Ember definitions, and refresh Lit registrations and scoped targets after host updates.

  Add Ember `onHotkey` and `onHotkeys` modifiers for element-scoped shortcuts with reactive options and automatic cleanup.

  Add Angular and Svelte Hotkeys devtools integrations with development-only defaults and explicit production exports.

  Update compatible dependencies and release all Hotkeys adapters and devtools packages together as minor versions.

### Patch Changes

- Updated dependencies [[`2ebcecf`](https://github.com/TanStack/hotkeys/commit/2ebcecfc673fb7b3b4877624fc832d83532a412a)]:
  - @tanstack/hotkeys@0.11.0

## 1.1.1

### Patch Changes

- Updated dependencies [[`faddbfc`](https://github.com/TanStack/hotkeys/commit/faddbfc7bdd98b809f086304f88ff95a848d92be)]:
  - @tanstack/hotkeys@0.10.1

## 1.1.0

### Minor Changes

- [#157](https://github.com/TanStack/hotkeys/pull/157) [`ce6e271`](https://github.com/TanStack/hotkeys/commit/ce6e271d7fbf8cc3382bde634b93180127cb44b9) - Publish ES2022 ESM-only packages with a Node.js 20 minimum, matching TanStack Table v9. CommonJS builds, package `src` directories, and source maps are no longer published. Use ESM imports and inspect the declarations in `dist` for installed API types.

  Expose the existing Solid devtools production entry with TypeScript declarations.

  Update framework, store, devtools, and build dependencies while retaining TypeScript 6.0.3. Adapt devtools styling to the new `createTheme` API. Upgrade `@tanstack/preact-store` to 0.13.3, which fixes stale hint updates when shortcut bindings change.

### Patch Changes

- Updated dependencies [[`ce6e271`](https://github.com/TanStack/hotkeys/commit/ce6e271d7fbf8cc3382bde634b93180127cb44b9)]:
  - @tanstack/hotkeys@0.10.0

## 1.0.0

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
  - @tanstack/hotkeys@0.9.0

## 0.9.0

### Minor Changes

- feat: upgrade to latest tanstack store version ([`3104ee4`](https://github.com/TanStack/hotkeys/commit/3104ee494edd9877249c46b648af27d31cfd8c9c))

### Patch Changes

- Updated dependencies [[`3104ee4`](https://github.com/TanStack/hotkeys/commit/3104ee494edd9877249c46b648af27d31cfd8c9c)]:
  - @tanstack/hotkeys@0.8.0

## 0.8.1

### Patch Changes

- Updated dependencies [[`0e46137`](https://github.com/TanStack/hotkeys/commit/0e46137405aa2d05f2e0a03d5c675d87c7218aab)]:
  - @tanstack/hotkeys@0.7.1

## 0.8.0

### Minor Changes

- feat: options.meta with name and descriptions by default and new useHotkeysRegistrations hooks ([#95](https://github.com/TanStack/hotkeys/pull/95))

### Patch Changes

- Updated dependencies [[`63bfa22`](https://github.com/TanStack/hotkeys/commit/63bfa229b98427fd1f603095fb3435d66ceeda09)]:
  - @tanstack/hotkeys@0.7.0

## 0.7.4

### Patch Changes

- Updated dependencies [[`b04c88e`](https://github.com/TanStack/hotkeys/commit/b04c88ee0e07be3eef8dc2852868c0421efce26d)]:
  - @tanstack/hotkeys@0.6.4

## 0.7.3

### Patch Changes

- Updated dependencies [[`1999147`](https://github.com/TanStack/hotkeys/commit/1999147e6369896695975bf8042a2b178b15c366)]:
  - @tanstack/hotkeys@0.6.3

## 0.7.2

### Patch Changes

- Updated dependencies [[`6939ac7`](https://github.com/TanStack/hotkeys/commit/6939ac7f91ce8b5ffe54cdc122171f277c837c92)]:
  - @tanstack/hotkeys@0.6.2

## 0.7.1

### Patch Changes

- Updated dependencies [[`19a960f`](https://github.com/TanStack/hotkeys/commit/19a960fb07655db28b6ec967cba7f957ece66edb)]:
  - @tanstack/hotkeys@0.6.1

## 0.7.0

### Minor Changes

- Refactor hotkey normalization and display formatting APIs in `@tanstack/hotkeys`, align framework packages and devtools, and update display-related constants. ([#85](https://github.com/TanStack/hotkeys/pull/85))

### Patch Changes

- Updated dependencies [[`74b474d`](https://github.com/TanStack/hotkeys/commit/74b474db6e44ad2d0a92f97898f5b145f00b9b93)]:
  - @tanstack/hotkeys@0.6.0

## 0.5.0

### Patch Changes

- Updated dependencies [[`e04555e`](https://github.com/TanStack/hotkeys/commit/e04555e234bfed439f59c319cc9039a515770d72)]:
  - @tanstack/hotkeys@0.5.0

## 0.4.4

### Patch Changes

- Updated dependencies [[`a3aa4f3`](https://github.com/TanStack/hotkeys/commit/a3aa4f351067303e792088590067879f639e5d30), [`4e29eec`](https://github.com/TanStack/hotkeys/commit/4e29eec1eab57c7b2b59ccda84ce32dcb5f9fd8c)]:
  - @tanstack/hotkeys@0.4.3

## 0.4.3

### Patch Changes

- Updated dependencies [[`ac2248c`](https://github.com/TanStack/hotkeys/commit/ac2248c0f5a74db8784fc729861250d75d370db2)]:
  - @tanstack/hotkeys@0.4.2

## 0.4.2

### Patch Changes

- Moves devtools theme to the component to avoid theme miss-match. ([#67](https://github.com/TanStack/hotkeys/pull/67))

## 0.4.1

### Patch Changes

- Updated dependencies [[`eaf8b84`](https://github.com/TanStack/hotkeys/commit/eaf8b849d198576c7299d34574c6907581cebfb6)]:
  - @tanstack/hotkeys@0.4.1

## 0.4.0

### Minor Changes

- add angular adapter and upgrade packages ([#31](https://github.com/TanStack/hotkeys/pull/31))

### Patch Changes

- Updated dependencies [[`c173ed0`](https://github.com/TanStack/hotkeys/commit/c173ed079c6b0f282c9cf8dcb6d9523408eca5a0)]:
  - @tanstack/hotkeys@0.4.0

## 0.3.3

### Patch Changes

- Updated dependencies [[`029f473`](https://github.com/TanStack/hotkeys/commit/029f4733e5e7ed8739cf17125d327c626e4bb1d0)]:
  - @tanstack/hotkeys@0.3.3

## 0.3.2

### Patch Changes

- Updated dependencies [[`67decce`](https://github.com/TanStack/hotkeys/commit/67decced89ce5dc874c5559fefb46096e76e560b)]:
  - @tanstack/hotkeys@0.3.2

## 0.3.1

### Patch Changes

- Updated dependencies [[`762cabf`](https://github.com/TanStack/hotkeys/commit/762cabfd6e765f6ced1efdacbbf296ead0a5a080)]:
  - @tanstack/hotkeys@0.3.1

## 0.3.0

### Minor Changes

- feat: overhaul sequence-manager and hooks to be in feature parity with hotkey-manager. ([#21](https://github.com/TanStack/hotkeys/pull/21))

### Patch Changes

- Updated dependencies [[`7328e36`](https://github.com/TanStack/hotkeys/commit/7328e360f0e99b5374fb97c07e0f2a500d8e5b9c)]:
  - @tanstack/hotkeys@0.3.0

## 0.2.0

### Minor Changes

- feat: upgrade tanstack store version ([#35](https://github.com/TanStack/hotkeys/pull/35))

### Patch Changes

- Updated dependencies [[`8ae6b64`](https://github.com/TanStack/hotkeys/commit/8ae6b64ef10b53186c367f594f81ecdec15071d7)]:
  - @tanstack/hotkeys@0.2.0

## 0.1.3

### Patch Changes

- Updated dependencies [[`26a74d8`](https://github.com/TanStack/hotkeys/commit/26a74d8e3279766a5cddbc7e7f146af0557cfbb9)]:
  - @tanstack/hotkeys@0.1.3

## 0.1.2

### Patch Changes

- Updated dependencies [[`54f550f`](https://github.com/TanStack/hotkeys/commit/54f550f1d2e47084ea11411d465780ede19fbdfa)]:
  - @tanstack/hotkeys@0.1.2

## 0.1.1

### Patch Changes

- Updated dependencies [[`56d50ba`](https://github.com/TanStack/hotkeys/commit/56d50ba4595a7609b13a36376afdc46ba92fab29)]:
  - @tanstack/hotkeys@0.1.1

## 0.1.0

### Patch Changes

- Updated dependencies [[`8d4ad42`](https://github.com/TanStack/hotkeys/commit/8d4ad423b9c6de4f406505b08e7547a9112ceb41)]:
  - @tanstack/hotkeys@0.1.0

## 0.0.2

### Patch Changes

- feat: initial release ([`341d167`](https://github.com/TanStack/hotkeys/commit/341d16731f09709a463343852ae4c0e1b6bc6613))

- Updated dependencies [[`341d167`](https://github.com/TanStack/hotkeys/commit/341d16731f09709a463343852ae4c0e1b6bc6613)]:
  - @tanstack/hotkeys@0.0.2

## 0.0.1

### Patch Changes

- feat: TanStack Hotkeys ([#5](https://github.com/TanStack/hotkeys/pull/5))

- Updated dependencies [[`e16b529`](https://github.com/TanStack/hotkeys/commit/e16b52983d4bf4ba249668591e8fc7133fcf8b85)]:
  - @tanstack/hotkeys@0.0.1
