# @tanstack/solid-hotkeys

## 1.1.0

### Minor Changes

- [#390](https://github.com/TanStack/hotkeys/pull/390) [`084e758`](https://github.com/TanStack/hotkeys/commit/084e758a2df1a39f7b3b6bff8cfae30ffddcde1a) - Reduce the bundle size of the core package. The public API and behavior stay the same.

### Patch Changes

- Updated dependencies [[`5e061f3`](https://github.com/TanStack/hotkeys/commit/5e061f3badb568cbf273d9aa7906b47636d78722), [`084e758`](https://github.com/TanStack/hotkeys/commit/084e758a2df1a39f7b3b6bff8cfae30ffddcde1a)]:
  - @tanstack/hotkeys@1.1.0

## 1.0.1

### Patch Changes

- [#383](https://github.com/TanStack/hotkeys/pull/383) [`5189365`](https://github.com/TanStack/hotkeys/commit/5189365206d20d83261ff48da7a3a0a9b5912b02) - Rebinding one app hotkey no longer rebuilds the rows of the others. `createAppHotkeyList` in Solid keeps each unchanged row's object, so a `<For>` list of shortcuts keeps its DOM and the focused button stays focused. The store also keeps the object of a custom hotkey whose binding did not change.

- [#385](https://github.com/TanStack/hotkeys/pull/385) [`efd8aa3`](https://github.com/TanStack/hotkeys/commit/efd8aa3cf871fdcc2fe376d7ed9f194009b7d8e4) - `useAppHotkeys`, `createAppHotkeyList` and `useCustomHotkeys` no longer log `STRICT_READ_UNTRACKED` in Solid's dev build. Their check for a `HotkeysProvider` read the provider's store in the component body without tracking. The accessors they return still update as before.
- Updated dependencies [[`5189365`](https://github.com/TanStack/hotkeys/commit/5189365206d20d83261ff48da7a3a0a9b5912b02)]:
  - @tanstack/hotkeys@1.0.1

## 1.0.0

### Major Changes

- [#373](https://github.com/TanStack/hotkeys/pull/373) [`5df3a71`](https://github.com/TanStack/hotkeys/commit/5df3a71263cf392e5cf4bed77d7c77ee389e14e8) - Release 1.0. The public API is stable from this version, and breaking changes follow semver from here on.

### Minor Changes

- [#376](https://github.com/TanStack/hotkeys/pull/376) [`662b9e5`](https://github.com/TanStack/hotkeys/commit/662b9e592bc101c9abfa95a8b66e3e5e8b5fb85a) - Add `hotkey` to define a hotkey once as a constant.

  `hotkey` checks a hotkey the way `useHotkey` checks its first argument and returns it unchanged, with its literal type. Use it instead of `as const satisfies PlatformHotkeys`:

  ```ts
  export const SEARCH_HOTKEY = hotkey({
    default: 'Mod+K',
    alternates: ['/', { default: null, mac: 'Mod+Shift+F' }],
  })

  useHotkey(SEARCH_HOTKEY, () => openSearch())
  ```

  A misspelled platform or modifier, an unknown key, and Shift with a symbol in a chord string are type errors. It doesn't accept `null`, `undefined`, or an app hotkey.

  In `@tanstack/lit-hotkeys`, `hotkey` stays the method decorator, now exported explicitly so it doesn't clash with the core helper. Import the helper from `@tanstack/hotkeys` there.

### Patch Changes

- Updated dependencies [[`662b9e5`](https://github.com/TanStack/hotkeys/commit/662b9e592bc101c9abfa95a8b66e3e5e8b5fb85a), [`5df3a71`](https://github.com/TanStack/hotkeys/commit/5df3a71263cf392e5cf4bed77d7c77ee389e14e8)]:
  - @tanstack/hotkeys@1.0.0

## 0.37.0

### Minor Changes

- [#371](https://github.com/TanStack/hotkeys/pull/371) [`4fa3fee`](https://github.com/TanStack/hotkeys/commit/4fa3fee817a566e6cd346dba5f7faea6609ece11) - Add an app-wide hint mode, and let components change the single-key shortcut setting.

  The hint mode sets when hints show across the whole app:

  - `'matching'` (default): while the user holds a modifier or is partway through a sequence
  - `'active'`: at all times, for hotkeys that can fire now
  - `'all'`: at all times, for every registered hotkey, including disabled ones and ones outside the active scope
  - `'off'`: never

  Read and change it with `useHotkeyHintMode()`, which returns `[mode, setMode]` in React, Preact, and Octane and the writable form that fits each other adapter. Outside components, call `setHotkeyHintMode()`. To save it with the user's preferences, pass `hotkeyHintMode` and `onHotkeyHintModeChange` to the provider.

  Single-key shortcuts work the same way: read and change the setting with `useSuspendCharacterKeys()`, and save it with the provider's `suspendCharacterKeys` and the new `onSuspendCharacterKeysChange`.

  Breaking: `getHotkeyManager().suspendCharacterKeys()`, which returned a function to resume, is now `getHotkeyManager().setSuspendCharacterKeys(suspended)`. Pass `true` to suspend and `false` to resume. The last change wins, so suspensions are no longer counted. The provider's `suspendCharacterKeys` prop still works, but a later change from a component or the setter now overrides it until the prop's value changes. A provider that passes `suspendCharacterKeys={false}` also overrides another provider's `true`, so leave the prop out of providers that don't set it.

- [#371](https://github.com/TanStack/hotkeys/pull/371) [`4fa3fee`](https://github.com/TanStack/hotkeys/commit/4fa3fee817a566e6cd346dba5f7faea6609ece11) - Show shortcut hints for sequences, and wait 250 ms before a hint appears.

  A hint for a sequence such as `['G', 'I']` now shows after the user presses its first key and pauses, until the sequence's `timeout` ends. It needs no option and no modifier key.

  Every hint now waits 250 ms, so a shortcut pressed at full speed shows none. Pass `delay` to change the wait, or `delay: 0` for the earlier timing:

  ```ts
  const showHint = useHotkeyHint('Mod+S', { delay: 0 })
  ```

  Set `delay`, `exact`, and `platform` for every hint with the provider's new `defaultOptions.hotkeyHint`. Hints also follow the provider's `defaultOptions.platform` now. Tests that hold a modifier and check for a hint right away need `delay: 0` or must advance timers past the delay.

  New `useHotkeyHints()` returns every registration whose hint shows right now, such as to list the keys that can follow. The name follows each adapter's convention: `createHotkeyHints` in Solid and Alpine, `getHotkeyHints` in Svelte, `injectHotkeyHints` in Angular, and `HotkeyHintsController` in Lit.

### Patch Changes

- Updated dependencies [[`4fa3fee`](https://github.com/TanStack/hotkeys/commit/4fa3fee817a566e6cd346dba5f7faea6609ece11), [`4fa3fee`](https://github.com/TanStack/hotkeys/commit/4fa3fee817a566e6cd346dba5f7faea6609ece11)]:
  - @tanstack/hotkeys@0.50.0

## 0.36.1

### Patch Changes

- [#370](https://github.com/TanStack/hotkeys/pull/370) [`7343a5b`](https://github.com/TanStack/hotkeys/commit/7343a5ba6887a27bc966af2884c26c2d7eb83cbb) - Clarify shortcut selection and adapter APIs in autocomplete. Use the intended character for punctuation, such as `?` for Help. The updated comments also explain how to inspect mounted shortcuts, list catalog actions, and save custom bindings.

- [#370](https://github.com/TanStack/hotkeys/pull/370) [`7343a5b`](https://github.com/TanStack/hotkeys/commit/7343a5ba6887a27bc966af2884c26c2d7eb83cbb) - Start each Intent skill with API discovery through the installed TypeScript declarations and JSDoc. Clarify focus, keyboard layouts and rebinding, and keep accessibility guidance separate.
- Updated dependencies [[`7343a5b`](https://github.com/TanStack/hotkeys/commit/7343a5ba6887a27bc966af2884c26c2d7eb83cbb), [`7343a5b`](https://github.com/TanStack/hotkeys/commit/7343a5ba6887a27bc966af2884c26c2d7eb83cbb), [`cdadaa2`](https://github.com/TanStack/hotkeys/commit/cdadaa2d21d43d85573b20234ae630d77f4a81e2), [`cdadaa2`](https://github.com/TanStack/hotkeys/commit/cdadaa2d21d43d85573b20234ae630d77f4a81e2)]:
  - @tanstack/hotkeys@0.49.1

## 0.36.0

### Minor Changes

- [#366](https://github.com/TanStack/hotkeys/pull/366) [`fb57f93`](https://github.com/TanStack/hotkeys/commit/fb57f9381f4a4ebd40d43ecd039a39594f1a882d) - `keyLabels` in `formatForDisplay` now labels modifiers too, so an app can localize them, for example `Strg` for Control on a German keyboard:

  ```ts
  formatForDisplay('Mod+Shift+Z', {
    platform: 'windows',
    keyLabels: { Control: 'Strg', Shift: 'Umschalt' },
  }) // 'Strg+Umschalt+Z'
  ```

  Modifiers match by their canonical names, `Control`, `Shift`, `Alt`, and `Meta`. `Mod` takes the `Meta` label on macOS and the `Control` label elsewhere. A modifier label replaces the macOS symbol too, so pass different `keyLabels` per platform to keep `⌃` and `⇧` on macOS. Word labels on macOS join with a space unless you also pass `useSymbols: { modifiers: false }` or `separatorToken: '+'`. Before, `keyLabels` entries for modifiers were ignored. `aria-keyshortcuts` output is unchanged.

### Patch Changes

- Updated dependencies [[`fb57f93`](https://github.com/TanStack/hotkeys/commit/fb57f9381f4a4ebd40d43ecd039a39594f1a882d)]:
  - @tanstack/hotkeys@0.49.0

## 0.35.0

### Minor Changes

- [#361](https://github.com/TanStack/hotkeys/pull/361) [`78116a8`](https://github.com/TanStack/hotkeys/commit/78116a8d5ff82c17a803986f4feb8f96fbe95094) - Breaking: chord objects type-check `key` and `code` like chord strings. A `RawHotkeyChord` now takes a `key` of type `LogicalKey` instead of any string, and a `code` of type `PhysicalKeyCode`. So `{ key: 'Esc' }`, `{ key: 'escape' }`, and `{ code: 'KeyFoo' }` are type errors, as `'Esc'` and `'[KeyFoo]'` already were. Keys from layouts in `Register['keys']` are accepted. Modifier rules aren't checked for objects: `{ key: '/', shift: true }` still compiles, though `'Shift+/'` doesn't.

  A key typed only as `string`, such as one read from storage, is now a type error wherever a `RawHotkeyChord` is expected: registering, sequence steps, platform entries, alternates, `matchesKeyboardEvent`, and `findHotkeyConflicts`. Type binding state as `LogicalKey`, or check the value at runtime before you cast it. An object literal kept in a variable widens `key` to `string`, so write it with `satisfies RawHotkeyChord` or `as const`.

  Only the types changed, and the bundle is unchanged. `parseHotkey`, `normalizeHotkey`, `formatForDisplay`, and `formatForAria` still accept a chord object with any key, so `formatForDisplay({ key: heldKey })` works as before.

### Patch Changes

- Updated dependencies [[`78116a8`](https://github.com/TanStack/hotkeys/commit/78116a8d5ff82c17a803986f4feb8f96fbe95094)]:
  - @tanstack/hotkeys@0.48.0

## 0.34.0

### Minor Changes

- [#359](https://github.com/TanStack/hotkeys/pull/359) [`89c5e1a`](https://github.com/TanStack/hotkeys/commit/89c5e1a42c15a61071baa3dfd639d57a1a9f2670) - Add `findAppHotkeyConflicts`, which checks every pair of app hotkeys for conflicts on Mac, Windows, and Linux. It follows the rules `setCustomHotkey` enforces: scopes that match or are `'global'`, and hotkeys that are equal or where one sequence starts with the other. It checks each platform's hotkey and its alternates. It reads no live registrations and needs no DOM, so one assertion in a unit test covers the whole declaration:

  ```ts
  import { findAppHotkeyConflicts } from '@tanstack/react-hotkeys'

  it('declares no conflicting hotkeys', () => {
    expect(findAppHotkeyConflicts(appHotkeys)).toEqual([])
  })
  ```

  Each conflict names the platform, the two ids, and the hotkey of each that collides. Pass `{ platforms }` to check fewer platforms. The new `HOTKEY_PLATFORMS` constant lists all three, for code that loops over platforms itself. Pass an `AppHotkeysStore`'s `appHotkeys` to include saved custom hotkeys. It also accepts any record of `{ hotkey, scope }` objects whose `hotkey` is typed as a hotkey. Every adapter re-exports it. A loop over `findConflicts` checked only the platform the tests ran on.

### Patch Changes

- Updated dependencies [[`89c5e1a`](https://github.com/TanStack/hotkeys/commit/89c5e1a42c15a61071baa3dfd639d57a1a9f2670), [`89c5e1a`](https://github.com/TanStack/hotkeys/commit/89c5e1a42c15a61071baa3dfd639d57a1a9f2670)]:
  - @tanstack/hotkeys@0.47.0

## 0.33.1

### Patch Changes

- [#358](https://github.com/TanStack/hotkeys/pull/358) [`2bff06b`](https://github.com/TanStack/hotkeys/commit/2bff06b253aecdac3918cbdff157b53ea6636d27) - Rewrite the packaged TanStack Intent skills to be leaner and easier for coding agents to follow: remove markdown tables, highlight sensible defaults (`preventDefault`, `stopPropagation`, `ignoreInputs`) and when overriding them is warranted, keep adapter skills focused on framework-specific bindings and pitfalls, and add progressive references for choosing valid hotkeys and display/accessibility.
- Updated dependencies [[`2bff06b`](https://github.com/TanStack/hotkeys/commit/2bff06b253aecdac3918cbdff157b53ea6636d27)]:
  - @tanstack/hotkeys@0.46.1

## 0.33.0

### Minor Changes

- [#353](https://github.com/TanStack/hotkeys/pull/353) [`fe995a7`](https://github.com/TanStack/hotkeys/commit/fe995a7984dc5d26582b392318c97ffe3b58defe) - Add a `formatForDisplay` default option to every hotkeys provider and scope, so `useSymbols`, `keyLabels`, the separators, and `isolate` can be set once for every label instead of at each call:

  ```tsx
  <HotkeysProvider
    defaultOptions={{
      formatForDisplay: { useSymbols: false, alternatesSeparator: ' or ' },
    }}
  >
    <App />
  </HotkeysProvider>
  ```

  The adapter's display formatter, such as `useFormatForDisplay()`, applies these defaults. Options passed to a call replace the provider's value whole, including a `keyLabels` or `useSymbols` object. `alternatesSeparator` now also accepts `null`, which shows only the first hotkey, so one call can turn off a separator the provider sets. A nested provider's `formatForDisplay` options replace its parent's one at a time. Lit has no provider, so its formatter is unchanged.

### Patch Changes

- Updated dependencies [[`fe995a7`](https://github.com/TanStack/hotkeys/commit/fe995a7984dc5d26582b392318c97ffe3b58defe)]:
  - @tanstack/hotkeys@0.46.0

## 0.32.0

### Minor Changes

- [#348](https://github.com/TanStack/hotkeys/pull/348) [`a770f16`](https://github.com/TanStack/hotkeys/commit/a770f167cb9b86e76e4611afdf607197f76bb635) - Breaking: hotkey string types no longer accept keys that the operating system or the keyboard firmware handles before a page sees them:

  - `PrintScreen` and `[PrintScreen]`. Desktops take it for screenshots, and Windows reports only its release, so a chord with it can't fire there.
  - `Fn`, `FnLock`, `[Fn]`, and `[FnLock]`. The keyboard firmware handles them.
  - `Super`, `Hyper`, `[Super]`, and `[Hyper]`. These are modifier keys, and browsers report the Super key as `Meta`.
  - `Power`, `WakeUp`, `Eject`, and their codes, and `Standby` with its code, `[Sleep]`. The operating system handles them.

  Only the types changed, and the bundle is unchanged. `NamedKey` is now written as two exported unions, `SharedNamedKey` and `LogicalOnlyNamedKey`, instead of being derived from internal arrays. A saved or untyped string such as `'PrintScreen'` still matches at runtime as before.

### Patch Changes

- Updated dependencies [[`a770f16`](https://github.com/TanStack/hotkeys/commit/a770f167cb9b86e76e4611afdf607197f76bb635)]:
  - @tanstack/hotkeys@0.45.0

## 0.31.0

### Minor Changes

- [#345](https://github.com/TanStack/hotkeys/pull/345) [`d7cad53`](https://github.com/TanStack/hotkeys/commit/d7cad53aa5433a637d6266890d63c827bb0b6238) - Check one hotkey for `useHotkeys` and the other plural APIs with the new `defineHotkey`, such as `defineHotkey({ hotkey: { default: 'Mod+Y', mac: 'Mod+Shift+Z' }, callback: redo, options: { requireReset: true } })`. It checks the definition as the adapter's single hotkey function checks its arguments, or in Ember by the kind of its hotkey, and returns it unchanged, so it goes in the same array as plain objects. A hotkey object held in a variable is checked, a key that no hotkey object has is a type error, and the callback context and the options follow the kind of the hotkey. Every adapter with a plural API exports it. `AdapterHotkeyDefinitionInput` in `@tanstack/hotkeys/adapter` is the type an adapter gives its parameter.

### Patch Changes

- Updated dependencies [[`d7cad53`](https://github.com/TanStack/hotkeys/commit/d7cad53aa5433a637d6266890d63c827bb0b6238)]:
  - @tanstack/hotkeys@0.44.0

## 0.30.0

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

## 0.29.1

### Patch Changes

- Updated dependencies [[`e3c5fde`](https://github.com/TanStack/hotkeys/commit/e3c5fdec4fd5a539a93a1d7b1b979ff06a470501)]:
  - @tanstack/hotkeys@0.42.1

## 0.29.0

### Minor Changes

- [#338](https://github.com/TanStack/hotkeys/pull/338) [`a577e1e`](https://github.com/TanStack/hotkeys/commit/a577e1ef4fbdd31ba25bd83fc0b5cca2ef42f2a2) - Breaking: hotkey string types no longer accept `Shift` with a symbol, such as `Shift+/` or `Mod+Shift+/`. Which symbol Shift types depends on the keyboard layout: on a German keyboard, Shift+7 types `/` and fires a `Shift+/` binding meant for `?`. Write the symbol Shift types instead:

  - `Shift+/` becomes `?`, and `Shift+;` becomes `:`.
  - `Shift+?` becomes `?`, since Shift is already part of typing it.
  - Other modifiers stay: `Control+Shift+/` becomes `Control+?`, and `Mod+Shift+/` becomes `Mod+?`.
  - To bind a key by position, use its physical code, such as `Shift+[Slash]`.

  `Shift` still goes with letters, digits, named keys, and physical codes, which the `ShiftableKey` type lists, so `Shift+K`, `Shift+1`, `Shift+Tab`, and `Mod+Shift+[Slash]` are unchanged. Letters from registered key sets, such as `Shift+Ä`, and keys of custom key sets that no built-in set has, such as Arabic `ا`, also go with Shift.

  Only the types changed. A saved or untyped string such as `'Shift+/'` still matches at runtime as before. The [Choosing Valid Hotkeys guide](https://tanstack.com/hotkeys/latest/docs/framework/react/guides/choosing-valid-hotkeys) explains the rule.

  This change first shipped in `@tanstack/hotkeys` 0.41.0. The framework adapters delivered it as a patch release, so `@tanstack/hotkeys` 0.41.2 and a patch release of each adapter restored the old types. It now ships as a minor release of every package that exports the hotkey types.

- [#338](https://github.com/TanStack/hotkeys/pull/338) [`a577e1e`](https://github.com/TanStack/hotkeys/commit/a577e1ef4fbdd31ba25bd83fc0b5cca2ef42f2a2) - Breaking: remove the deprecated `PunctuationKey` and `NonPunctuationKey` types. Import `SymbolKey` and `NonSymbolKey` instead, which are the same types under the names the docs use.

### Patch Changes

- Updated dependencies [[`a577e1e`](https://github.com/TanStack/hotkeys/commit/a577e1ef4fbdd31ba25bd83fc0b5cca2ef42f2a2), [`a577e1e`](https://github.com/TanStack/hotkeys/commit/a577e1ef4fbdd31ba25bd83fc0b5cca2ef42f2a2)]:
  - @tanstack/hotkeys@0.42.0

## 0.28.8

### Patch Changes

- [#336](https://github.com/TanStack/hotkeys/pull/336) [`edee89e`](https://github.com/TanStack/hotkeys/commit/edee89e076740813a1b144eabfe67bdf38097236) - Hotkey string types accept `Shift` with a symbol again, such as `Shift+/` and `Mod+Shift+/`. The types `PunctuationKey` and `NonPunctuationKey` are back as deprecated names for `SymbolKey` and `NonSymbolKey`.

  `@tanstack/hotkeys` 0.41.0 removed all of these as a minor release. The framework adapters re-export those types, and they delivered the same change as a patch release, so code that a patch should not break stopped compiling. See issue [#335](https://github.com/TanStack/hotkeys/issues/335).

  The next minor release of every package removes them again. To get ready for it:

  - Write the symbol Shift types: `Shift+/` becomes `?`, `Shift+;` becomes `:`, and `Mod+Shift+/` becomes `Mod+?`.
  - To bind a key by position, use its physical code, such as `Shift+[Slash]`.
  - Import `SymbolKey` and `NonSymbolKey` in place of `PunctuationKey` and `NonPunctuationKey`.

  Two changes from 0.41.0 stay, and neither breaks typed code. The recorder still records the symbol alone, so Shift+/ records `?`. `formatForDisplay` and `formatForAria` still accept `Mod` on its own.

- Updated dependencies [[`edee89e`](https://github.com/TanStack/hotkeys/commit/edee89e076740813a1b144eabfe67bdf38097236)]:
  - @tanstack/hotkeys@0.41.2

## 0.28.7

### Patch Changes

- Updated dependencies [[`3bd9117`](https://github.com/TanStack/hotkeys/commit/3bd9117c48542fa15d8950ee2dd0477d9641e8b2)]:
  - @tanstack/hotkeys@0.41.1

### Changes in `@tanstack/hotkeys` 0.41.1

#### Patch Changes

- [#333](https://github.com/TanStack/hotkeys/pull/333) [`3bd9117`](https://github.com/TanStack/hotkeys/commit/3bd9117c48542fa15d8950ee2dd0477d9641e8b2) - Key presses cost less when many hotkeys are registered. With 100 hotkeys on the document, a key press takes about a fifth of the time it did in Chromium, and about a seventh with 1,000. The manager now reads each key event once for all hotkeys, compares the key before it checks a hotkey's state, and no longer copies its list of hotkeys several times per event. Which hotkeys fire is unchanged.

## 0.28.6

### Patch Changes

- Updated dependencies [[`986a952`](https://github.com/TanStack/hotkeys/commit/986a952f636556e48fcd939ca70668ff93699805), [`986a952`](https://github.com/TanStack/hotkeys/commit/986a952f636556e48fcd939ca70668ff93699805), [`986a952`](https://github.com/TanStack/hotkeys/commit/986a952f636556e48fcd939ca70668ff93699805), [`986a952`](https://github.com/TanStack/hotkeys/commit/986a952f636556e48fcd939ca70668ff93699805)]:
  - @tanstack/hotkeys@0.41.0

### Changes in `@tanstack/hotkeys` 0.41.0

#### Minor Changes

- [#331](https://github.com/TanStack/hotkeys/pull/331) [`986a952`](https://github.com/TanStack/hotkeys/commit/986a952f636556e48fcd939ca70668ff93699805) - The recorder no longer records `Shift` with a symbol, such as `Shift+?` or `Mod+Shift+/`, which the types now reject. `recordBy: 'auto'` and `recordBy: 'key'` record the symbol alone when it fires on the press: Shift+/ records `?`, and Ctrl+Shift+/ records `Mod+?`. When the symbol alone wouldn't fire, or could also fire without Shift, as with macOS Command off the key's US position or a numpad operator, they record the key's physical code instead: Dvorak Cmd+Shift+/ records `Mod+Shift+[BracketLeft]`, and Cmd+Shift+, records `Mod+Shift+[Comma]`. A symbol that macOS reports with Command only when Shift typed it, such as `?`, is kept: French Cmd+Shift on the `?` key records `Mod+?`. Hotkeys recorded before this change still match as before.

- [#331](https://github.com/TanStack/hotkeys/pull/331) [`986a952`](https://github.com/TanStack/hotkeys/commit/986a952f636556e48fcd939ca70668ff93699805) - Hotkey string types no longer accept `Shift` with a symbol, such as `Shift+/` or `Mod+Shift+/`. Which symbol Shift types depends on the keyboard layout: on a German keyboard, Shift+7 types `/` and fires a `Shift+/` binding meant for `?`. Write the symbol Shift types instead:

  - `Shift+/` becomes `?`, and `Shift+;` becomes `:`.
  - `Shift+?` becomes `?`, since Shift is already part of typing it.
  - Other modifiers stay: `Control+Shift+/` becomes `Control+?`, and `Mod+Shift+/` becomes `Mod+?`.
  - To bind a key by position, use its physical code, such as `Shift+[Slash]`.

  `Shift` still goes with letters, digits, named keys, and physical codes, which the new `ShiftableKey` type lists, so `Shift+K`, `Shift+1`, `Shift+Tab`, and `Mod+Shift+[Slash]` are unchanged. Letters from registered key sets, such as `Shift+Ä`, and keys of custom key sets that no built-in set has, such as Arabic `ا`, also go with Shift. Only the types changed. A saved or untyped string such as `'Shift+/'` still matches at runtime as before.

- [#331](https://github.com/TanStack/hotkeys/pull/331) [`986a952`](https://github.com/TanStack/hotkeys/commit/986a952f636556e48fcd939ca70668ff93699805) - Rename the `PunctuationKey` type to `SymbolKey`, and `NonPunctuationKey` to `NonSymbolKey`. The set includes symbols such as `+`, `=`, and `$` that aren't punctuation, and the docs call them symbols. Update any imports of the old names.

#### Patch Changes

- [#331](https://github.com/TanStack/hotkeys/pull/331) [`986a952`](https://github.com/TanStack/hotkeys/commit/986a952f636556e48fcd939ca70668ff93699805) - `formatForDisplay` and `formatForAria` accept `Mod` on its own again, such as `formatForDisplay('Mod')`. It already formatted as `⌘` on macOS and `Ctrl` elsewhere, but since 0.20 the types rejected it.

## 0.28.5

### Patch Changes

- Updated dependencies [[`0b0e4fa`](https://github.com/TanStack/hotkeys/commit/0b0e4faa9e6ec21f6d238c029a8815a4c420af68)]:
  - @tanstack/hotkeys@0.40.2

### Changes in `@tanstack/hotkeys` 0.40.2

#### Patch Changes

- [#327](https://github.com/TanStack/hotkeys/pull/327) [`0b0e4fa`](https://github.com/TanStack/hotkeys/commit/0b0e4faa9e6ec21f6d238c029a8815a4c420af68) - `defineAppHotkeys` no longer slows editors down. Typing a hotkey in a call with 300 declarations took up to 2 seconds per keystroke and now takes about 0.25 seconds, with the same hotkey and option checks and "Did you mean" suggestions.

  - A generic lookup such as `typeof appHotkeys[TId]` over spread-in app hotkeys no longer fails with "Expression produces a union type that is too complex to represent".
  - A union of declaration objects no longer type-checks; call `defineAppHotkeys` in each branch instead. A generic function that passes its argument to `defineAppHotkeys` now type-checks.
  - Completions list every chord while a hotkey is empty or doesn't yet form a chord. When the text already forms one, such as `'M'` or `'Mod+S'`, they list only that chord.
  - `DefinedAppHotkeys` takes declarations of the new `AppHotkeyDeclaration` shape and no longer checks their hotkeys itself; `defineAppHotkeys` does.

## 0.28.4

### Patch Changes

- Updated dependencies [[`d68f11c`](https://github.com/TanStack/hotkeys/commit/d68f11c0262f224c73af9076cbd48e5db4c312b3)]:
  - @tanstack/hotkeys@0.40.1

### Changes in `@tanstack/hotkeys` 0.40.1

#### Patch Changes

- [#325](https://github.com/TanStack/hotkeys/pull/325) [`d68f11c`](https://github.com/TanStack/hotkeys/commit/d68f11c0262f224c73af9076cbd48e5db4c312b3) - App hotkeys spread from one `defineAppHotkeys` call into another keep the kind of their default hotkey, so adapters accept `timeout` or `requireReset` for them, and an entry that replaces a spread-in `hotkey` or `options` is checked like any other declaration. A large app can declare its hotkeys in several files and combine them with full types.

## 0.28.3

### Patch Changes

- Updated dependencies [[`60066c8`](https://github.com/TanStack/hotkeys/commit/60066c890a0f6f316082503c4daad56f891357bf), [`60066c8`](https://github.com/TanStack/hotkeys/commit/60066c890a0f6f316082503c4daad56f891357bf), [`60066c8`](https://github.com/TanStack/hotkeys/commit/60066c890a0f6f316082503c4daad56f891357bf)]:
  - @tanstack/hotkeys@0.40.0

### Changes in `@tanstack/hotkeys` 0.40.0

#### Minor Changes

- [#323](https://github.com/TanStack/hotkeys/pull/323) [`60066c8`](https://github.com/TanStack/hotkeys/commit/60066c890a0f6f316082503c4daad56f891357bf) - App hotkey registrations accept `meta`, which merges over the declared meta, and over `useHotkeys` common meta, for that registration only. A shared hotkey such as `list.focus-search` can register with `{ meta: { name: 'Search tables' } }` on one page. Registration lists, such as `useHotkeyRegistrations()`, show the merged meta; app hotkey lists and settings keep the declared one.

- [#323](https://github.com/TanStack/hotkeys/pull/323) [`60066c8`](https://github.com/TanStack/hotkeys/commit/60066c890a0f6f316082503c4daad56f891357bf) - `enabled` accepts a function, such as `enabled: () => dialog.open`. It is read on each key press, on `trigger()`, and when registration views report `status`. A `keydown` hotkey whose getter turns true during a key press doesn't fire on that press, the same as `setOptions({ enabled: true })`; a `keyup` chord still fires on that press's release. A getter that throws counts as `false` and is reported. The result changing doesn't notify registration subscribers, so lists show `status` as of their last update. In Vue, a getter is a reactive source, as for other Vue options.

- [#323](https://github.com/TanStack/hotkeys/pull/323) [`60066c8`](https://github.com/TanStack/hotkeys/commit/60066c890a0f6f316082503c4daad56f891357bf) - Add `trigger()` to run a registration's callback without a key press, such as from a command palette. It is on registration views, such as those from `useHotkeyRegistrations()`, on the handle `register` returns, and on the manager as `trigger(id)`. The callback gets the same context as a key press and, unless you pass an event, a `keydown` for the hotkey (a `keyup` for a keyup hotkey) that is never dispatched. Only `enabled` is checked; scopes, focus, `ignoreInputs`, and `requireReset` don't apply, and `preventDefault` and `stopPropagation` aren't applied to the event. Triggering a sequence ends its attempt in progress. The devtools Trigger button now uses it, so it no longer runs disabled hotkeys.

## 0.28.2

### Patch Changes

- Updated dependencies [[`54a14dd`](https://github.com/TanStack/hotkeys/commit/54a14ddc4520bff0edd7a3c55b4c0db068d1bf1b), [`54a14dd`](https://github.com/TanStack/hotkeys/commit/54a14ddc4520bff0edd7a3c55b4c0db068d1bf1b), [`3471fbe`](https://github.com/TanStack/hotkeys/commit/3471fbe9f4eaeb3ff53f33d30a1187e4a9ffdeee), [`54a14dd`](https://github.com/TanStack/hotkeys/commit/54a14ddc4520bff0edd7a3c55b4c0db068d1bf1b)]:
  - @tanstack/hotkeys@0.39.1

### Changes in `@tanstack/hotkeys` 0.39.1

#### Patch Changes

- [#320](https://github.com/TanStack/hotkeys/pull/320) [`54a14dd`](https://github.com/TanStack/hotkeys/commit/54a14ddc4520bff0edd7a3c55b4c0db068d1bf1b) - `matchesKeyboardEvent` and `createHotkeyChordHandler` accept a chord object, such as `{ key: 'S', mod: true }`, as `register` does. Before, a chord object never matched.

- [#320](https://github.com/TanStack/hotkeys/pull/320) [`54a14dd`](https://github.com/TanStack/hotkeys/commit/54a14ddc4520bff0edd7a3c55b4c0db068d1bf1b) - The recorder records Escape pressed with a modifier, such as `Shift+Escape` or `Mod+Escape`, instead of cancelling. Escape alone still cancels.

- [#322](https://github.com/TanStack/hotkeys/pull/322) [`3471fbe`](https://github.com/TanStack/hotkeys/commit/3471fbe9f4eaeb3ff53f33d30a1187e4a9ffdeee) - Framework adapters now pass hotkeys to `HotkeyManager.register` unchanged and let it validate them, so every entry point registers a hotkey the same way:

  - A string hotkey registers as written. `useHotkey('Control+S')` on Windows or Linux used to list `Mod+S` in registrations, devtools, and `context.hotkey`. It now lists `Control+S`, as `register` always did. Matching and duplicate detection compare parsed hotkeys, so `Control+S` and `Mod+S` still match the same press and still collide there.
  - A chord object registers in normalized form everywhere. `register({ key: 'K', mod: true })` on macOS used to list `Meta+K`. It now lists `Mod+K`, as adapters already did. `createHotkeyChordHandler` reports a chord object the same way in its callback context.
  - A hotkey with a bracketed key that isn't a code, such as `'Control+[1]'`, no longer throws in adapters. `register` already accepted it.

  In development, `HotkeyManager` now warns about each invalid hotkey once, instead of on every `register` call. Adapters register again when a component remounts or its target changes, and before this they kept their own record of warnings.

- [#320](https://github.com/TanStack/hotkeys/pull/320) [`54a14dd`](https://github.com/TanStack/hotkeys/commit/54a14ddc4520bff0edd7a3c55b4c0db068d1bf1b) - A modifier with no key after it, such as `Mod+` or `Control+Shift+`, is no longer read as the plus key. `validateHotkey` reports it as an `empty-part` error, and registering it registers nothing. Write the plus key as `Mod++`.

## 0.28.1

### Patch Changes

- Updated dependencies [[`729cf66`](https://github.com/TanStack/hotkeys/commit/729cf66c27202dab33babb3744acc4f738d3cd8f), [`729cf66`](https://github.com/TanStack/hotkeys/commit/729cf66c27202dab33babb3744acc4f738d3cd8f)]:
  - @tanstack/hotkeys@0.39.0

### Changes in `@tanstack/hotkeys` 0.39.0

#### Minor Changes

- [#318](https://github.com/TanStack/hotkeys/pull/318) [`729cf66`](https://github.com/TanStack/hotkeys/commit/729cf66c27202dab33babb3744acc4f738d3cd8f) - The recorder has a `target` option: the window to record key presses in, or its document. Pass a Picture-in-Picture window to record a hotkey from a button inside it. Recording listens only in that window, and `cancelOnBlur` cancels when that window loses focus. Closing the window cancels the recording, and a closed window doesn't start one. The option is read when recording starts and defaults to the page's `window`. Every adapter's recorder accepts it.

#### Patch Changes

- [#318](https://github.com/TanStack/hotkeys/pull/318) [`729cf66`](https://github.com/TanStack/hotkeys/commit/729cf66c27202dab33babb3744acc4f738d3cd8f) - In React, Octane, Solid, and Svelte, an element-targeted hotkey now keeps working when its element moves to another document or shadow root, or is registered before its element is in the page. These adapters listen on the element's document, so that `onKeyDown` handlers run before the hotkey. They found that document once, at registration, so the hotkey went quiet in these cases:

  - An app moves an existing element into a popup or Document Picture-in-Picture window, as a Solid `Portal` does when its `mount` changes.
  - An element moves into or out of a shadow root.
  - A hotkey registers while its element is in a container that isn't in the page yet. If only the container is attached later, the hotkey fired before handlers on the document, so they couldn't stop it. If the element is moved out of the container, the hotkey never fired.

  The hotkey now moves its listener to the element's current document when focus enters the element, before the next key press there.

## 0.28.0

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

## 0.27.0

### Minor Changes

- [#315](https://github.com/TanStack/hotkeys/pull/315) [`f9fc17f`](https://github.com/TanStack/hotkeys/commit/f9fc17f0bbb537e70119ec81cec5d3d94294aa8e) - Add `formatForAria` to format hotkeys for the `aria-keyshortcuts` attribute. `formatForAria('Mod+K')` returns `'Meta+K'` on macOS and `'Control+K'` elsewhere. Modifiers and keys use the ARIA specification's names, with `Space` for the space bar, `Plus` for the plus key, and the key at that position for physical bindings. Punctuation in a logical hotkey stays as written, so `'?'` gives `?` rather than `Shift+/`. `formatForAria` returns `undefined` for multi-step sequences, standalone modifiers, empty hotkeys, and physical codes with no key value so the attribute is omitted.

  Each framework adapter exports a formatter that fills in the configured platform and the user's keyboard layout, and returns `undefined` while the hotkey can't fire, so screen readers announce only working shortcuts:

  - `useFormatForAria` (React, Preact, Octane, Vue, Ember)
  - `createFormatForAria` (Solid, and on Alpine scopes)
  - `getFormatForAria` (Svelte)
  - `injectFormatForAria` (Angular)
  - `FormatForAriaController` (Lit)

- [#315](https://github.com/TanStack/hotkeys/pull/315) [`f9fc17f`](https://github.com/TanStack/hotkeys/commit/f9fc17f0bbb537e70119ec81cec5d3d94294aa8e) - Add `HotkeyManager.suspendCharacterKeys()` and the `suspendCharacterKeys` provider option so apps can let users turn off character key shortcuts for WCAG 2.1.4.

  A character key shortcut is a document-level hotkey whose every step types a character, alone or with `Shift`, such as `'K'`, `'?'`, `'Shift+K'`, `'Space'`, or `['G', 'H']`. While suspended, those hotkeys do not fire and report the status `'suspended'`. Hotkeys with `Control`, `Alt`, or `Meta`, non-character keys such as `Escape` or `F1`, and hotkeys targeted at an element keep working.

  Suspensions are counted like scope activations, and `HotkeyScopesState` now includes `characterKeysSuspended`. Bind the provider option to a user setting with `<HotkeysProvider suspendCharacterKeys={!settings.characterKeyShortcuts}>` (or `provideHotkeys({ suspendCharacterKeys })` in Angular).

### Patch Changes

- Updated dependencies [[`f9fc17f`](https://github.com/TanStack/hotkeys/commit/f9fc17f0bbb537e70119ec81cec5d3d94294aa8e), [`f9fc17f`](https://github.com/TanStack/hotkeys/commit/f9fc17f0bbb537e70119ec81cec5d3d94294aa8e)]:
  - @tanstack/hotkeys@0.37.0

## 0.26.3

### Patch Changes

- [#309](https://github.com/TanStack/hotkeys/pull/309) [`05be129`](https://github.com/TanStack/hotkeys/commit/05be1291a103f39c2570697d44e8df5e039f4497) - A recorder option that a component stops passing, such as a `validate` passed only in a strict mode, now stops applying. Before, the recorder kept the old value, so it kept rejecting recordings. The new `syncRecorderOptions` helper in `@tanstack/hotkeys/adapter` does this for every adapter. Angular already handled this and now uses the same helper.
- Updated dependencies [[`05be129`](https://github.com/TanStack/hotkeys/commit/05be1291a103f39c2570697d44e8df5e039f4497), [`05be129`](https://github.com/TanStack/hotkeys/commit/05be1291a103f39c2570697d44e8df5e039f4497), [`05be129`](https://github.com/TanStack/hotkeys/commit/05be1291a103f39c2570697d44e8df5e039f4497), [`05be129`](https://github.com/TanStack/hotkeys/commit/05be1291a103f39c2570697d44e8df5e039f4497), [`05be129`](https://github.com/TanStack/hotkeys/commit/05be1291a103f39c2570697d44e8df5e039f4497), [`05be129`](https://github.com/TanStack/hotkeys/commit/05be1291a103f39c2570697d44e8df5e039f4497), [`b6ecd58`](https://github.com/TanStack/hotkeys/commit/b6ecd587ecbefe5e0ed667ec6dbbf843cf36577b), [`05be129`](https://github.com/TanStack/hotkeys/commit/05be1291a103f39c2570697d44e8df5e039f4497), [`05be129`](https://github.com/TanStack/hotkeys/commit/05be1291a103f39c2570697d44e8df5e039f4497), [`05be129`](https://github.com/TanStack/hotkeys/commit/05be1291a103f39c2570697d44e8df5e039f4497)]:
  - @tanstack/hotkeys@0.36.0

### Changes in `@tanstack/hotkeys` 0.36.0

#### Minor Changes

- [#309](https://github.com/TanStack/hotkeys/pull/309) [`05be129`](https://github.com/TanStack/hotkeys/commit/05be1291a103f39c2570697d44e8df5e039f4497) - The recorder cancels and calls `onCancel` when the window loses focus, as when the user switches apps or tabs. A recording left running took the first key the user pressed after coming back. Set `cancelOnBlur: false` to keep recording.

- [#309](https://github.com/TanStack/hotkeys/pull/309) [`05be129`](https://github.com/TanStack/hotkeys/commit/05be1291a103f39c2570697d44e8df5e039f4497) - The recorder's `validate` and `onRecord` context has a `platform` field: the platform the hotkey was recorded on. A recorded `Control` on macOS or `Meta` on Windows and Linux means other keys on the other platforms, so apps that sync hotkeys between machines can store the platform with the hotkey, or reject those modifiers in `validate`.

- [#309](https://github.com/TanStack/hotkeys/pull/309) [`05be129`](https://github.com/TanStack/hotkeys/commit/05be1291a103f39c2570697d44e8df5e039f4497) - `cancel()` on a recorder that isn't recording does nothing. Before, it called `onCancel` and cleared the last recorded hotkey, so a Cancel button or a click-outside handler that ran while idle called the app's `onCancel` with nothing to cancel.

- [#309](https://github.com/TanStack/hotkeys/pull/309) [`05be129`](https://github.com/TanStack/hotkeys/commit/05be1291a103f39c2570697d44e8df5e039f4497) - Starting a recorder cancels any other recorder that is recording, and calls its `onCancel`. Before, both recorded the next key press, so one press could be saved for two shortcuts.

- [#311](https://github.com/TanStack/hotkeys/pull/311) [`b6ecd58`](https://github.com/TanStack/hotkeys/commit/b6ecd587ecbefe5e0ed667ec6dbbf843cf36577b) - The recorder's default `recordBy: 'auto'` records what the user typed, written as by hand, where it recorded a physical code before:

  - A symbol typed with Shift records without Shift: Shift+/ records `?` (was `Shift+[Slash]`), AZERTY Shift+& records `1`, and German Shift+3 records `§`. Ctrl+Shift+/ and macOS Cmd+Shift+/ both record `Mod+?` (was `Mod+Shift+[Slash]`). On macOS, where Command may report the unshifted character, Command+Shift keeps Shift unless the key is in its US position: Dvorak Cmd+Shift+/ records `Mod+Shift+/`, and Cmd+Shift+, records `Mod+Shift+,`.
  - With Control, Command or Alt, a digit-row key records its digit: AZERTY Ctrl+& records `Mod+1` (was `Mod+&`), Ctrl+Shift+1 records `Mod+Shift+1`, and macOS Option+1 records `Alt+1`.
  - A character typed with AltGr records as itself (German AltGr+Q records `@`). It was rejected with `'alt-graph'`, which is now reported only for an AltGr press that typed nothing to record, and for every AltGr press with `recordBy: 'code'`.
  - Numpad Enter records `Enter`, and a numpad operator without Shift records its character (Ctrl+numpad + records `Mod++`).

  These recordings compare equal to the same hotkey written by hand, fire on every layout that types the character, and show the character as their label. macOS Cmd+Shift+/ also fires `Mod+?` now, as Ctrl+Shift+/ does on Windows and Linux, on keys in their US position other than `,` and `.`. `Mod+Shift+/` still fires and ranks first. The development warning about Command on macOS now names only the bindings that still can't fire there: the shifted digit row, such as `Mod+!`, and `Mod+<` and `Mod+>`.

  Hotkeys saved by earlier versions, such as `Shift+[Slash]`, keep firing on the same key. They are spelled differently from a new recording of the same press, so pass the recorder's `context` to `findConflicts` and `setCustomHotkey`, or use `detectConflicts`, to find the collision. Set `recordBy: 'code'` to keep recording physical codes.

#### Patch Changes

- [#309](https://github.com/TanStack/hotkeys/pull/309) [`05be129`](https://github.com/TanStack/hotkeys/commit/05be1291a103f39c2570697d44e8df5e039f4497) - The release of a key the recorder recorded no longer reaches the page, as its press already didn't, so a dialog that closes on an Escape keyup stays open when Escape cancels a recording. A sequence in progress now resets when a recording starts, since the recorder takes every key until it ends. An autofill keydown during a recording no longer leaves the recorder blocking later autofill events.

- [#309](https://github.com/TanStack/hotkeys/pull/309) [`05be129`](https://github.com/TanStack/hotkeys/commit/05be1291a103f39c2570697d44e8df5e039f4497) - The recorder listens for key presses on the window in the capture phase instead of the document. Escape that cancels a recording no longer also closes a dialog whose library listens on the document in the capture phase, such as Radix. A window listener that starts a recording on a key press no longer records that same press.

- [#309](https://github.com/TanStack/hotkeys/pull/309) [`05be129`](https://github.com/TanStack/hotkeys/commit/05be1291a103f39c2570697d44e8df5e039f4497) - A key event without a key, such as the ones Chrome autofill sends, no longer resets a sequence in progress.

- [#309](https://github.com/TanStack/hotkeys/pull/309) [`05be129`](https://github.com/TanStack/hotkeys/commit/05be1291a103f39c2570697d44e8df5e039f4497) - `setCustomHotkey` no longer saves a value that isn't a valid hotkey, such as `''`. Loading dropped such a value, so the hotkey went back to its default after a reload. In development, it warns about an invalid value or an unknown id.

## 0.26.2

### Patch Changes

- Updated dependencies [[`15d225f`](https://github.com/TanStack/hotkeys/commit/15d225f5a0883143b484985215675251f6d2cbb6), [`15d225f`](https://github.com/TanStack/hotkeys/commit/15d225f5a0883143b484985215675251f6d2cbb6), [`15d225f`](https://github.com/TanStack/hotkeys/commit/15d225f5a0883143b484985215675251f6d2cbb6), [`15d225f`](https://github.com/TanStack/hotkeys/commit/15d225f5a0883143b484985215675251f6d2cbb6)]:
  - @tanstack/hotkeys@0.35.0

### Changes in `@tanstack/hotkeys` 0.35.0

#### Minor Changes

- [#307](https://github.com/TanStack/hotkeys/pull/307) [`15d225f`](https://github.com/TanStack/hotkeys/commit/15d225f5a0883143b484985215675251f6d2cbb6) - Remove `conflictBehavior: 'replace'`. It silently unregistered the earlier of two duplicate registrations, so whichever mounted last won and the earlier one never came back, and in framework adapters the next render registered the earlier one again. Use scopes for a hotkey that takes over a key and hands it back, and register a hotkey once at a shared owner when two components would register the same one. `'warn'` (the default), `'error'`, and `'allow'` remain.

- [#307](https://github.com/TanStack/hotkeys/pull/307) [`15d225f`](https://github.com/TanStack/hotkeys/commit/15d225f5a0883143b484985215675251f6d2cbb6) - When the same sequence completes in two active scopes, only the nested or most recently activated scope's sequence fires, as chords already do and as `activateScope` describes. Before, both fired. Sequences in every active scope still advance, so a dialog's `['G', 'G']` doesn't stop a page's `['G', 'I']`, and the scope decides before the match score.

- [#307](https://github.com/TanStack/hotkeys/pull/307) [`15d225f`](https://github.com/TanStack/hotkeys/commit/15d225f5a0883143b484985215675251f6d2cbb6) - A key that continues a sequence in progress can no longer start another sequence. With `['A', 'B', 'C']` and `['B', 'C']` registered, typing A B C now runs only `['A', 'B', 'C']`, as in Vim and VS Code. Chords already worked this way. Two cases change: with `['G', 'G']` and `['G', 'G', 'G']`, `['G', 'G']` starts again on the fourth G and fires on the fifth, and with `['A', 'B', 'C']` and `['B', 'D']`, typing A B D no longer fires `['B', 'D']`.

#### Patch Changes

- [#307](https://github.com/TanStack/hotkeys/pull/307) [`15d225f`](https://github.com/TanStack/hotkeys/commit/15d225f5a0883143b484985215675251f6d2cbb6) - A hotkey that a key press registers, enables, or brings into an active scope no longer fires on that same press. Before, pressing Enter on a button that opens a dialog also fired the dialog's `Enter` hotkey, because the dialog registered it, or activated its scope, while the press was still being handled. This also covers a click or focus handler that the key press triggers. A keyup sequence doesn't start on the release of that press either. Holding a key behaves as before, so its auto-repeats still reach hotkeys that registered during the hold, and a keyup hotkey that its own keydown enables, to end a mode, still fires on that release.

## 0.26.1

### Patch Changes

- [#302](https://github.com/TanStack/hotkeys/pull/302) [`26983f5`](https://github.com/TanStack/hotkeys/commit/26983f5ef5c3fb0c158c02f5442937f8669c412c) - A server render of a component that calls `createHotkeyRecorder` no longer prints Solid's `[SERVER_WRITE]` warning, which Solid says will become an error. The recorder reset its state when the server render ended, while its readers were still subscribed.
- Updated dependencies [[`980d86f`](https://github.com/TanStack/hotkeys/commit/980d86fc955c25e396d35b914dc49aa480a51a33), [`26983f5`](https://github.com/TanStack/hotkeys/commit/26983f5ef5c3fb0c158c02f5442937f8669c412c), [`26983f5`](https://github.com/TanStack/hotkeys/commit/26983f5ef5c3fb0c158c02f5442937f8669c412c), [`26983f5`](https://github.com/TanStack/hotkeys/commit/26983f5ef5c3fb0c158c02f5442937f8669c412c), [`26983f5`](https://github.com/TanStack/hotkeys/commit/26983f5ef5c3fb0c158c02f5442937f8669c412c), [`26983f5`](https://github.com/TanStack/hotkeys/commit/26983f5ef5c3fb0c158c02f5442937f8669c412c), [`5cbaccf`](https://github.com/TanStack/hotkeys/commit/5cbaccf4a920b153838c066e7193d7c9d1f068e2), [`5cbaccf`](https://github.com/TanStack/hotkeys/commit/5cbaccf4a920b153838c066e7193d7c9d1f068e2), [`5cbaccf`](https://github.com/TanStack/hotkeys/commit/5cbaccf4a920b153838c066e7193d7c9d1f068e2), [`5cbaccf`](https://github.com/TanStack/hotkeys/commit/5cbaccf4a920b153838c066e7193d7c9d1f068e2), [`5cbaccf`](https://github.com/TanStack/hotkeys/commit/5cbaccf4a920b153838c066e7193d7c9d1f068e2), [`5cbaccf`](https://github.com/TanStack/hotkeys/commit/5cbaccf4a920b153838c066e7193d7c9d1f068e2), [`5cbaccf`](https://github.com/TanStack/hotkeys/commit/5cbaccf4a920b153838c066e7193d7c9d1f068e2), [`26983f5`](https://github.com/TanStack/hotkeys/commit/26983f5ef5c3fb0c158c02f5442937f8669c412c), [`be758b3`](https://github.com/TanStack/hotkeys/commit/be758b328cb33041d3602197b93f61e7ed9666a6), [`5cbaccf`](https://github.com/TanStack/hotkeys/commit/5cbaccf4a920b153838c066e7193d7c9d1f068e2), [`26983f5`](https://github.com/TanStack/hotkeys/commit/26983f5ef5c3fb0c158c02f5442937f8669c412c)]:
  - @tanstack/hotkeys@0.34.0

### Changes in `@tanstack/hotkeys` 0.34.0

#### Minor Changes

- [#299](https://github.com/TanStack/hotkeys/pull/299) [`980d86f`](https://github.com/TanStack/hotkeys/commit/980d86fc955c25e396d35b914dc49aa480a51a33) - With the default `ignoreInputs: 'auto'`, hotkeys on function keys (`F1` to `F24`) and media keys now fire while a text field has focus, with any modifiers. These keys type nothing, so a text field has no use for them. Before, an `F5` or `Shift+F10` hotkey was skipped in a text field, and the browser acted on the key instead. Media keys are the keys whose names start with `Audio`, `Browser`, `Launch`, or `Media`, such as `MediaPlayPause` and `AudioVolumeUp`. A sequence follows its first step, so a sequence such as `['F2', 'R']` now also fires in text fields, and its later keys don't type into the field. To keep one of these hotkeys out of text fields, set `ignoreInputs: true` on it.

- [#303](https://github.com/TanStack/hotkeys/pull/303) [`5cbaccf`](https://github.com/TanStack/hotkeys/commit/5cbaccf4a920b153838c066e7193d7c9d1f068e2) - When a logical and a physical hotkey on the same target and phase both match a key press exactly, in the same scope, only the physical one fires. Numpad Enter now fires `[NumpadEnter]` and not `Enter` as well, and `[KeyS]` registered next to `S` fires alone. Before, both fired on one press.

- [#303](https://github.com/TanStack/hotkeys/pull/303) [`5cbaccf`](https://github.com/TanStack/hotkeys/commit/5cbaccf4a920b153838c066e7193d7c9d1f068e2) - A symbol that US Shift types on a punctuation key now stands for that US key on every layout. `Shift+/` means `?` and `Shift+-` means `_`, wherever the layout puts them. On German QWERTZ, `Shift+ß` (which types `?`) now fires `Shift+/` instead of `Shift+-`, and the key that types `_` fires `Shift+-`. On AZERTY, `Shift+,` types `?` and fires `Shift+/` instead of `Shift+M`. Nothing changes on a US layout. One trade-off: on German, Swiss, Spanish, Italian and Portuguese layouts, `Shift+.` types `:`, so it now fires `Shift+;` instead of `Shift+.`. Other layouts follow the same rule: UK `Shift+#` types `~` and fires ``Shift+` ``, and German `Shift+<` types `>` and fires `Shift+.`. Symbols US Shift doesn't type, such as UK `Shift+'` typing `@`, keep the key's position.

#### Patch Changes

- [#302](https://github.com/TanStack/hotkeys/pull/302) [`26983f5`](https://github.com/TanStack/hotkeys/commit/26983f5ef5c3fb0c158c02f5442937f8669c412c) - Fix server renders in FastBoot when a component reads held keys or a hotkey hint. FastBoot defines a `window` that can't listen for events, and the key state tracker called `window.addEventListener` on it. The tracker now skips its listeners when `window` can't listen, so held-key readers return no keys and hints stay hidden on the server.

- [#302](https://github.com/TanStack/hotkeys/pull/302) [`26983f5`](https://github.com/TanStack/hotkeys/commit/26983f5ef5c3fb0c158c02f5442937f8669c412c) - `formatForDisplay` orders modifiers the same way on every platform. Held modifiers joined in the order they were pressed, such as `'Shift+Control'`, now display as `Ctrl+Shift` on Windows and Linux, as they already did on macOS.

- [#302](https://github.com/TanStack/hotkeys/pull/302) [`26983f5`](https://github.com/TanStack/hotkeys/commit/26983f5ef5c3fb0c158c02f5442937f8669c412c) - Held-key state releases AltGr when a later key press reports AltGr as up, so a missed AltGr keyup no longer hides hotkey hints until the window loses focus.

- [#302](https://github.com/TanStack/hotkeys/pull/302) [`26983f5`](https://github.com/TanStack/hotkeys/commit/26983f5ef5c3fb0c158c02f5442937f8669c412c) - Held-key state no longer keeps an input method's `Process` keydown, whose keyup may never arrive. A modifier pressed during a composition still counts as held.

- [#302](https://github.com/TanStack/hotkeys/pull/302) [`26983f5`](https://github.com/TanStack/hotkeys/commit/26983f5ef5c3fb0c158c02f5442937f8669c412c) - A hotkey callback that throws no longer stops the other hotkeys on the same key press. The error is reported as uncaught on the next microtask, the way separate event listeners report theirs.

- [#303](https://github.com/TanStack/hotkeys/pull/303) [`5cbaccf`](https://github.com/TanStack/hotkeys/commit/5cbaccf4a920b153838c066e7193d7c9d1f068e2) - A dead key pressed alone no longer fires the US key at its position, except on a letter key, on the digit row, or on the US `'` and `` ` `` keys, where US International puts its accents. Swiss German `^` on the US `=` key no longer fires `=`. With Control, Alt or Command held, a dead key still matches by position.

- [#303](https://github.com/TanStack/hotkeys/pull/303) [`5cbaccf`](https://github.com/TanStack/hotkeys/commit/5cbaccf4a920b153838c066e7193d7c9d1f068e2) - An invisible format character typed on the digit row, such as the zero-width non-joiner Persian types with `Ctrl+Shift+2`, no longer fires the digit.

- [#303](https://github.com/TanStack/hotkeys/pull/303) [`5cbaccf`](https://github.com/TanStack/hotkeys/commit/5cbaccf4a920b153838c066e7193d7c9d1f068e2) - `Mod+Q` fires on Greek and Hebrew layouts, which type `;` and `/` on the Q key, when the browser's legacy `keyCode` still names Q: on Windows, and for Hebrew in Chromium and Firefox on Linux. Greek `Ctrl+Q` in Chromium on Linux reports the code of `;`, so the guide suggests also registering `Mod+[KeyQ]` where Greek users need it.

- [#303](https://github.com/TanStack/hotkeys/pull/303) [`5cbaccf`](https://github.com/TanStack/hotkeys/commit/5cbaccf4a920b153838c066e7193d7c9d1f068e2) - `º`, `ª` and `ℓ` no longer fire `O`, `A` and `L` hotkeys. Key comparison now folds case only, instead of using an `Intl.Collator` that also treated these symbols as letters. This affects Spanish and Portuguese `º`, macOS Option+0 and Option+9, and AltGr+Shift+F and AltGr+Shift+M on many Linux layouts.

- [#303](https://github.com/TanStack/hotkeys/pull/303) [`5cbaccf`](https://github.com/TanStack/hotkeys/commit/5cbaccf4a920b153838c066e7193d7c9d1f068e2) - A named key that the browser reports as `Unidentified`, such as `Shift+Tab` in older Firefox on Linux, now matches by its code, so `Shift+Tab` fires.

- [#302](https://github.com/TanStack/hotkeys/pull/302) [`26983f5`](https://github.com/TanStack/hotkeys/commit/26983f5ef5c3fb0c158c02f5442937f8669c412c) - The hotkey recorder no longer throws on a `keydown` with no `key` or `code`, which browser autofill and password managers send. It rejects the press with the `missing-code` reason instead. Held-key state also ignores these events, so it no longer shows an empty key or drops a held Shift.

- [#306](https://github.com/TanStack/hotkeys/pull/306) [`be758b3`](https://github.com/TanStack/hotkeys/commit/be758b328cb33041d3602197b93f61e7ed9666a6) - The active scope now decides which chord handles a key press before the match score does, as the scopes guide describes. Before, a scope's hotkey could lose to an outer one on some keyboard layouts. With a `dialog` scope holding `Mod+S` and a global `Mod+[KeyS]`, the dialog won on a US layout, but on a Russian layout the global hotkey won, because `Mod+S` matched there through the key's position. Within one scope, exact matches still outrank position fallbacks. A scope's fallback match now also beats an outer exact one: with a global `Mod+Ы` and a dialog `Mod+S`, a Russian Ctrl+ы fires the dialog hotkey. Sequences still rank by match score alone.

- [#303](https://github.com/TanStack/hotkeys/pull/303) [`5cbaccf`](https://github.com/TanStack/hotkeys/commit/5cbaccf4a920b153838c066e7193d7c9d1f068e2) - In development, registering a Mac hotkey with Command and a shifted US symbol, such as `Mod++` or `Mod+?`, warns that it can't fire on a US Mac keyboard, because macOS reports the unshifted character with Command held. Register it with Shift and the unshifted key instead. The binding still works on Mac layouts that type the symbol without Shift, such as `+` on German, so keep it next to the Shift form if you support those.

- [#302](https://github.com/TanStack/hotkeys/pull/302) [`26983f5`](https://github.com/TanStack/hotkeys/commit/26983f5ef5c3fb0c158c02f5442937f8669c412c) - Hotkeys now prevent the browser's default action on pages that load zone.js, such as Angular apps that use zone change detection, even when another script added a passive `keydown` listener first. zone.js runs every listener it patches for one event type from a single native listener that takes the first listener's options, so `preventDefault` failed after a passive one, and `Mod+S` opened the browser's Save dialog. The hotkey and recorder listeners now attach with the browser's own `addEventListener`. Because of that, a callback passed straight to `HotkeyManager.register` no longer runs inside the Angular zone, so code that relies on zone change detection should call `NgZone.run` in the callback. The Angular adapter already runs callbacks this way.

## 0.26.0

### Minor Changes

- [#213](https://github.com/TanStack/hotkeys/pull/213) [`6d5d0a1`](https://github.com/TanStack/hotkeys/commit/6d5d0a1dc4aad1029e5fb9a26cc25552424f138c) - Move to Solid 2 and drop Solid 1. `@tanstack/solid-hotkeys` now needs `solid-js` 2 and Node 22.12 or newer. Solid 1 apps can stay on `@tanstack/solid-hotkeys@0.25`, the last release for Solid 1.

  - The primitives keep their API. Effects that track reactive options read them in the compute half and apply them in the effect half.
  - `HotkeysProvider` renders its context without JSX, so the adapter imports only `solid-js`, not `@solidjs/web`.
  - `createHotkeyRegistrations` returns a store reconciled by registration `id`, so `<For>` rows keep their identity when registrations change.
  - The internal store selector works like `useSelector` from `@tanstack/solid-store` 1.0: the store state is held in a signal and the selection is derived from it, so a selector that reads other signals tracks them for the current state.
  - As with every Solid 2 signal, a value read right after a write outside a reactive scope updates after the next flush (`flush()` from `solid-js`, or the next microtask).
  - Don't call `createHotkey` in a `ref` callback. Solid 2 runs ref callbacks outside the component's owner. Give the element its own component with a signal `target` instead.

## 0.25.3

### Patch Changes

- Updated dependencies [[`0840d8f`](https://github.com/TanStack/hotkeys/commit/0840d8fe7630b3b76ee4d19618224c3ef2c1d27b), [`c517173`](https://github.com/TanStack/hotkeys/commit/c517173ba8287791c178c39c82dec75bc2d4cc0f), [`0840d8f`](https://github.com/TanStack/hotkeys/commit/0840d8fe7630b3b76ee4d19618224c3ef2c1d27b), [`0840d8f`](https://github.com/TanStack/hotkeys/commit/0840d8fe7630b3b76ee4d19618224c3ef2c1d27b), [`0840d8f`](https://github.com/TanStack/hotkeys/commit/0840d8fe7630b3b76ee4d19618224c3ef2c1d27b), [`571d921`](https://github.com/TanStack/hotkeys/commit/571d921d5302d58829ecbf13f2ba9674f97a391c), [`0840d8f`](https://github.com/TanStack/hotkeys/commit/0840d8fe7630b3b76ee4d19618224c3ef2c1d27b), [`90db9ab`](https://github.com/TanStack/hotkeys/commit/90db9aba332faaca79d25c532e9b3809776588fc), [`c517173`](https://github.com/TanStack/hotkeys/commit/c517173ba8287791c178c39c82dec75bc2d4cc0f)]:
  - @tanstack/hotkeys@0.33.1

### Changes in `@tanstack/hotkeys` 0.33.1

#### Patch Changes

- [#292](https://github.com/TanStack/hotkeys/pull/292) [`0840d8f`](https://github.com/TanStack/hotkeys/commit/0840d8fe7630b3b76ee4d19618224c3ef2c1d27b) - Letters outside the Basic Multilingual Plane now uppercase like other letters, so `Mod+𞤢` and `Mod+𞤀` are the same hotkey. ADLaM, which Windows has a keyboard layout for, and other scripts such as Deseret and Osage store each letter in two UTF-16 units, and `normalizeKeyName` left them lowercase. `normalizeHotkey` then gave the two spellings of one letter different canonical strings, and the recorder and labels showed the lowercase letter.

- [#289](https://github.com/TanStack/hotkeys/pull/289) [`c517173`](https://github.com/TanStack/hotkeys/commit/c517173ba8287791c178c39c82dec75bc2d4cc0f) - Control alone, or Command alone on macOS, with a digit-row key that types `-`, `+`, or `=` no longer fires the digit's hotkey. AZERTY types `-` on the 6 key, so Ctrl+- fired `Mod+6` and stopped the browser from zooming out. Czech and Slovak Ctrl++ on the 1 key fired `Mod+1` the same way. These presses now reach the browser. `Mod+6` still fires on AZERTY with Ctrl+Shift+6, which types `6`, and as `Mod+[Digit6]`. Presses with another modifier still fall back, so German Ctrl+Shift+0 (`=`) still fires `Mod+Shift+0`. A `keyup` hotkey now fires on the release of the key that started it, even when that key types something else by then, such as AZERTY 6 when Shift is released first. Before, a `keyup` hotkey for a symbol typed with Shift, such as `?`, never fired when Shift came up before the key. A space typed on the digit row, as macOS Spanish Option+Shift+6 does, now falls back to the digit too.

- [#292](https://github.com/TanStack/hotkeys/pull/292) [`0840d8f`](https://github.com/TanStack/hotkeys/commit/0840d8fe7630b3b76ee4d19618224c3ef2c1d27b) - A key that types a letter with a mark, such as `שׁ` on macOS Hebrew Shift+A, now fires the hotkey for its position, as other non-Latin letters do. The matcher treated any key value longer than one code point as a named key like `End`, so `Shift+A`, `Shift+C`, `Alt+H` and the other pointed-letter presses on the macOS Hebrew layouts fired nothing. AltGr typing such a letter now counts as typing a character too.

- [#292](https://github.com/TanStack/hotkeys/pull/292) [`0840d8f`](https://github.com/TanStack/hotkeys/commit/0840d8fe7630b3b76ee4d19618224c3ef2c1d27b) - Held keys now clear when the page is hidden, even when a page listener stops the `visibilitychange` event. Before, a listener on the document that called `stopPropagation()` kept the event from the key state tracker, so a key held while the user switched tabs stayed held in `getHeldKeys()` and every adapter's held-key helpers until its next keyup.

- [#292](https://github.com/TanStack/hotkeys/pull/292) [`0840d8f`](https://github.com/TanStack/hotkeys/commit/0840d8fe7630b3b76ee4d19618224c3ef2c1d27b) - A keyup chord no longer fires after another key was pressed in between when that key never reached the chord's own listener. One case is a key that a hotkey on an inner element stopped. Another is a key pressed while focus was outside the chord's target, which another hotkey's listener heard. A keyup chord also no longer fires on a later modifier release after its key was released outside its target. A press now ends at the first release of its key or one of its modifiers, and any other key press cancels it, at whichever of the hotkey manager's listeners hears that key first. An auto-repeat of the chord's key no longer restarts a press that another key cancelled.

- [#291](https://github.com/TanStack/hotkeys/pull/291) [`571d921`](https://github.com/TanStack/hotkeys/commit/571d921d5302d58829ecbf13f2ba9674f97a391c) - The long s (`ſ`) is now a key of its own, as Turkish `ı` is. It uppercases to `S`, so a `ſ` hotkey fired on the S key, and the `ſ` that AltGr+W types on German and other Linux layouts counted as AltGr typing nothing new, so it fired nothing. Now a `ſ` hotkey fires only on a key that types `ſ`.

- [#292](https://github.com/TanStack/hotkeys/pull/292) [`0840d8f`](https://github.com/TanStack/hotkeys/commit/0840d8fe7630b3b76ee4d19618224c3ef2c1d27b) - The hotkey recorder now records Shift with a symbol such as the Spanish middle dot (`·`) by position, as it records Shift+/. On a Spanish keyboard, Control+Shift+3 types `·` on Windows and recorded `Mod+Shift+·`, which never fired on a Mac, where Command+Shift+3 reports `3`. It now records `Mod+Shift+[Digit3]`, which fires on both. The recorder counted `·` as a letter because it belongs to the Latin script, and the same applied to other Latin-script symbols and combining marks.

- [#293](https://github.com/TanStack/hotkeys/pull/293) [`90db9ab`](https://github.com/TanStack/hotkeys/commit/90db9aba332faaca79d25c532e9b3809776588fc) - The hotkey manager and recorder bundles are slightly smaller. Checks that could never fail and an unused internal match field were removed, with no change in behavior.

- [#289](https://github.com/TanStack/hotkeys/pull/289) [`c517173`](https://github.com/TanStack/hotkeys/commit/c517173ba8287791c178c39c82dec75bc2d4cc0f) - CapsLock, NumLock, ScrollLock, Fn, FnLock, and dead keys no longer reset a sequence in progress. Each sends a keydown of its own, so pressing CapsLock or starting an accented letter between `G` and `T` broke `['G', 'T']`. These keys now count only when they match a step, in registered sequences and in `createSequenceMatcher`. One that matches a step of another registered sequence still resets the others. A dead key that matches no step leaves the sequence to the next key, which types its character.

## 0.25.2

### Patch Changes

- Updated dependencies [[`8e01130`](https://github.com/TanStack/hotkeys/commit/8e011301ac9a22e53b2b885b4cd5ed6f2737d889)]:
  - @tanstack/hotkeys@0.33.0

### Changes in `@tanstack/hotkeys` 0.33.0

#### Minor Changes

- [#284](https://github.com/TanStack/hotkeys/pull/284) [`8e01130`](https://github.com/TanStack/hotkeys/commit/8e011301ac9a22e53b2b885b4cd5ed6f2737d889) - Hotkey strings can accept the keys of other keyboard layouts. Register the layouts your app targets with `keys` on the `Register` interface, such as `keys: UsKeys | GermanKeys`, and `Mod+Ö`, `ß`, and `§` type-check. The registered sets replace the US QWERTY punctuation. A-Z, 0-9, named keys, and physical codes are always accepted. 26 layout sets ship as types, from `UkKeys` and `GermanKeys` to `GreekKeys` and `HebrewKeys`, and add no code. This changes types only: hotkeys match the same way, and without a registration the types are unchanged.

## 0.25.1

### Patch Changes

- Updated dependencies [[`5a4a1c6`](https://github.com/TanStack/hotkeys/commit/5a4a1c678cf7f9fd46ca50b4a9e76e997efd078a), [`24d4182`](https://github.com/TanStack/hotkeys/commit/24d41826ef464f6298810d4352429936327f6b8d)]:
  - @tanstack/hotkeys@0.32.0

### Changes in `@tanstack/hotkeys` 0.32.0

#### Minor Changes

- [#281](https://github.com/TanStack/hotkeys/pull/281) [`5a4a1c6`](https://github.com/TanStack/hotkeys/commit/5a4a1c678cf7f9fd46ca50b4a9e76e997efd078a) - Inline `meta` with arrays, objects, elements, or functions no longer re-renders forever next to `useHotkeyRegistrations`. React threw "Maximum update depth exceeded", and Preact froze the tab. A changed string, number, or boolean field of `meta` still re-renders registration lists. A new array, object, element, or function replaces the old one but doesn't re-render them on its own.

  Add `AppHotkeysProvider` to `@tanstack/react-hotkeys`. A React Server Component, such as a Next.js `app/layout.tsx`, can render it with `appHotkeys` from a server module. `HotkeysProvider` threw there, because `defineAppHotkeys` ran only on the server, and it now says to use `AppHotkeysProvider`. `HotkeysProvider` bundles without app hotkeys stay the same size.

- [#282](https://github.com/TanStack/hotkeys/pull/282) [`24d4182`](https://github.com/TanStack/hotkeys/commit/24d41826ef464f6298810d4352429936327f6b8d) - Behavior change: `HotkeyManager.register` with `target: null` now registers nothing and returns an inactive handle. Before, it listened on `document`, so a `querySelector` that found no element turned an element hotkey into a page-wide one that also prevented the key's default action. The framework adapters already skipped a `null` target. To listen on `document`, omit `target` or pass `document`.

## 0.25.0

### Minor Changes

- [#279](https://github.com/TanStack/hotkeys/pull/279) [`82727f5`](https://github.com/TanStack/hotkeys/commit/82727f52cd4ac44af999bd664a66586760fdd959) - Escape goes to the innermost open overlay, not only to native dialogs and popovers. While focus is inside an element with `role="dialog"`, `role="alertdialog"`, or `role="menu"`, or on an expanded combobox or popup button (`aria-expanded="true"`, with `aria-haspopup` on the button), hotkeys outside it skip Escape. They don't run, call `preventDefault()`, or stop propagation, so the overlay closes. This changes what one Escape press does:

  - Dialogs that stayed open now close, and the page hotkey doesn't run: Reka UI (shadcn-vue, Nuxt UI), Headless UI, Vuetify, Bits UI (shadcn-svelte), Kobalte (solid-ui, shadcn-solid), Corvu, and Shoelace.
  - Dialogs that closed and also ran the page hotkey now only close: Radix UI (shadcn/ui), PrimeVue, and the Angular CDK and Angular Material. The first Escape in an open React Aria `ComboBox` closes its list without running the page hotkey.
  - A hotkey targeted inside the overlay keeps Escape. Inside a `role="dialog"` or `role="alertdialog"` element, any hotkey in a named scope keeps it too, whatever its target, so a dialog that registers its own `Escape` hotkey in its scope still closes itself. An open combobox or menu inside that dialog still closes first. A global `Escape` hotkey that closes an app's own `role="dialog"` element now skips it. Give that hotkey the dialog's scope or target the dialog.
  - Native dialogs follow `closedby`: a modal dialog with `closedby="none"` no longer takes Escape from hotkeys, and a non-modal dialog with `closedby="any"` or `closedby="closerequest"` gets it.

  The overlays are read once per key press, from a `window` capture listener, before listeners on the document and its elements can close one.

### Patch Changes

- Updated dependencies [[`82727f5`](https://github.com/TanStack/hotkeys/commit/82727f52cd4ac44af999bd664a66586760fdd959)]:
  - @tanstack/hotkeys@0.31.0

## 0.24.1

### Patch Changes

- [#276](https://github.com/TanStack/hotkeys/pull/276) [`5c96d11`](https://github.com/TanStack/hotkeys/commit/5c96d1170d168e19bcbf97073abd1ee49f4cbcdd) - Types that every adapter wrote out for itself now come from one place in `@tanstack/hotkeys`.

  - New types: `MaybeGetter`, `HotkeyEventType`, `KeyIdentity`, `ResolvableModifier`, `HotkeyCommonOptions`, `HotkeyRegistrationsResult`, `RegisteredAppHotkeyListItem`, `CustomHotkeyActions` and `HotkeyRecorderActions`. `HotkeyRecorderState` takes the recorded hotkey type as an optional type argument.
  - Each adapter's types, such as `UseCustomHotkeysResult` and `ReactHotkeyRecorder`, now extend these, and keep their names.
  - `@tanstack/hotkeys/adapter` adds helpers that the adapters shared by copy: hint visibility, the label formatter, keyboard layout following, the app hotkeys store lookup and custom hotkey actions.
  - `@tanstack/hotkeys-devtools` exports `HOTKEYS_DEVTOOLS_PLUGIN_NAME`, `HOTKEYS_DEVTOOLS_DEFAULT_PROPS` and `HotkeysDevtoolsRenderPlugin`, which the framework devtools plugins extend.

  Behavior is unchanged.

- Updated dependencies [[`5c96d11`](https://github.com/TanStack/hotkeys/commit/5c96d1170d168e19bcbf97073abd1ee49f4cbcdd)]:
  - @tanstack/hotkeys@0.30.0

## 0.24.0

### Minor Changes

- [#272](https://github.com/TanStack/hotkeys/pull/272) [`7d9cccc`](https://github.com/TanStack/hotkeys/commit/7d9cccc3815434c817412c7a3c167613f599a044) - App hotkey conflict checks can now use the key press that recorded a hotkey. `findConflicts(id, hotkey, context)` and `setCustomHotkey(id, hotkey, context)` take the `context` that a recorder passes to `validate`, on `AppHotkeysStore` and in every adapter.

  Two hotkeys can be written differently and still fire for the same key press. On a US keyboard, a recorded `Shift+[Slash]` and a declared `?` are one press, and so are a recorded `Mod+[KeyS]` and a declared `Mod+S`. Without the key press, the check compares how the hotkeys are written and misses these. Pass the context in a shortcut settings screen:

  ```ts
  validate: (hotkey, context) =>
    findConflicts(id, hotkey, context).length === 0 || 'Already in use',
  ```

  The recorder's `onRecord` callback now receives the same context as its second argument. If a test asserts the exact arguments of your `onRecord` callback, add the second argument to the assertion.

- [#274](https://github.com/TanStack/hotkeys/pull/274) [`e2c7f45`](https://github.com/TanStack/hotkeys/commit/e2c7f4535e6ae494c6feb8756cf31f45689ae45f) - Labels of physical bindings now follow the user's keyboard layout where the browser reports it. `[KeyQ]` displayed as `Q`, the key's US character. It now displays as `A` on a French AZERTY keyboard in Chromium browsers. Firefox and Safari report no layout, so labels keep their US form there.

  - Each adapter's label primitive, such as `useFormatForDisplay`, loads the layout after the first label mounts and uses it. Server-rendered labels hydrate with the US form and update when the layout arrives. `formatForDisplay` called directly is unchanged: it uses only a `layoutMap` you pass.
  - A new layout primitive in every adapter, such as `useKeyboardLayout`, returns the layout for labels you draw yourself.
  - `loadKeyboardLayout()` loads the layout with `navigator.keyboard.getLayoutMap()` and reads it again when the window regains focus. `getKeyboardLayoutStore()` holds the result. Use them without an adapter.
  - To never ask the browser for the layout, set `keyboardLayout: false` in the provider's default options, or in the scope's options in Alpine and Ember.
  - Devtools show the loaded layout, and mark the keys it relabels.

  Matching and recording never use the layout. Providers don't import the loader, so an app that registers hotkeys and never formats a label or reads the layout doesn't bundle it. Alpine scopes carry every primitive, the layout one included.

- [#274](https://github.com/TanStack/hotkeys/pull/274) [`e2c7f45`](https://github.com/TanStack/hotkeys/commit/e2c7f4535e6ae494c6feb8756cf31f45689ae45f) - Each adapter's label primitive is now the way to format every label, and the plain `formatForDisplay` export of each adapter is deprecated. The primitive fills in the provider's platform and, in Chromium browsers, the user's keyboard layout, so it is no longer only for server-rendered apps.

  - In components, replace `formatForDisplay(hotkey)` with the function from the label primitive, such as `const formatForDisplay = useFormatForDisplay()`. The primitive is `useFormatForDisplay` in React, Preact, Octane, Vue and Ember, `createFormatForDisplay` in Solid, `getFormatForDisplay` in Svelte, and `injectFormatForDisplay` in Angular.
  - Lit and Alpine get a label primitive. In Lit, `new FormatForDisplayController(host, options?)` has a `format` function. In Alpine, a scope's `createFormatForDisplay()` returns the function, and `createHotkeysScope` takes a default `platform` for labels, hotkeys and recorders, as the other adapters' providers do.
  - The deprecated export is still the core function and still works. Outside a component, such as in a test or a plain module, keep calling it and pass `platform` yourself.
  - The guides, skills and examples of every framework now use the label primitive.

- [#272](https://github.com/TanStack/hotkeys/pull/272) [`7d9cccc`](https://github.com/TanStack/hotkeys/commit/7d9cccc3815434c817412c7a3c167613f599a044) - Breaking: the hotkey recorder now records a key by name where it has one. Control+S on Windows, or Command+S on macOS, records `Mod+S`, where it recorded `Mod+[KeyS]`. The new default is `recordBy: 'auto'`. Set `recordBy: 'code'` to keep recording every key by position. Saved hotkeys in the old form keep working.

  Recording by name fixes three problems with recorded hotkeys:

  - **Labels follow the keyboard layout.** On Windows with a French AZERTY keyboard, Control and the key labeled A recorded `Mod+[KeyQ]`, which displayed as Ctrl+Q. It now records `Mod+A`.
  - **A recorded hotkey equals the same hotkey written by hand.** A recorded `Mod+[KeyS]` and a declared `Mod+S` both fired for Control+S on Windows, but compared as different hotkeys. Conflict checks missed the pair, and no duplicate warning was logged.
  - **Recording a hotkey's own default no longer marks it as custom**, where the recorder writes the press the way the default is written.

  A press with no name that means the same thing on every platform still records by position:

  - Shift with a digit or a symbol, such as `Shift+[Slash]`. Windows reports `?` for Control+Shift+/ and macOS reports `/` for Command+Shift+/, so a recorded `?` would not fire on a Mac.
  - macOS Option with a digit or a symbol, such as `Alt+[Digit1]`. Option with a letter records the letter on the keycap, such as `Alt+S`.
  - Dead keys and the numpad.

  A letter from a non-Latin layout records as the key in its position on a US keyboard, the way it matches: on Windows with a Russian layout, Control+ы records `Mod+S`. A key press with no physical code is now recorded by what it typed. It was rejected with `'missing-code'`.

### Patch Changes

- Updated dependencies [[`7d9cccc`](https://github.com/TanStack/hotkeys/commit/7d9cccc3815434c817412c7a3c167613f599a044), [`94358d5`](https://github.com/TanStack/hotkeys/commit/94358d54fd72a38952b6fb68560b48043a3f8277), [`e2c7f45`](https://github.com/TanStack/hotkeys/commit/e2c7f4535e6ae494c6feb8756cf31f45689ae45f), [`7d9cccc`](https://github.com/TanStack/hotkeys/commit/7d9cccc3815434c817412c7a3c167613f599a044)]:
  - @tanstack/hotkeys@0.29.0

### Changes in `@tanstack/hotkeys` 0.29.0

#### Patch Changes

- [#270](https://github.com/TanStack/hotkeys/pull/270) [`94358d5`](https://github.com/TanStack/hotkeys/commit/94358d54fd72a38952b6fb68560b48043a3f8277) - `defineAppHotkeys` type-checks quickly again on TypeScript 5.7 and later. A call with a few dozen entries took seconds and gigabytes there, and 50 sequence entries ran `tsc` out of memory, because the parameter type intersected each declaration with a copy of itself. 50 sequence entries now check in about a tenth of a second. The accepted declarations and the returned types are unchanged.

## 0.23.0

### Minor Changes

- [#269](https://github.com/TanStack/hotkeys/pull/269) [`c2ae220`](https://github.com/TanStack/hotkeys/commit/c2ae220c44c49e5b59a7bfb52248de320a795327) - Breaking: these exports are removed from the core package and from every adapter, which re-exports the core. The library never read them.

  - The `KeyboardEventMatch` type. It described the matcher's internal result, and no public function returned it.
  - The key Sets `LETTER_KEYS`, `NUMBER_KEYS`, `FUNCTION_KEYS`, `NAVIGATION_KEYS`, `EDITING_KEYS`, `PUNCTUATION_KEYS`, and `ALL_KEYS`. The key types, such as `LetterKey` and `FunctionKey`, are unchanged. If you listed keys from one of these Sets, keep your own list.

### Patch Changes

- Updated dependencies [[`c2ae220`](https://github.com/TanStack/hotkeys/commit/c2ae220c44c49e5b59a7bfb52248de320a795327), [`e7b1af6`](https://github.com/TanStack/hotkeys/commit/e7b1af6c1210dd93623200378d2aaf8e357dd9a6), [`c2ae220`](https://github.com/TanStack/hotkeys/commit/c2ae220c44c49e5b59a7bfb52248de320a795327), [`c2ae220`](https://github.com/TanStack/hotkeys/commit/c2ae220c44c49e5b59a7bfb52248de320a795327), [`f8a1f08`](https://github.com/TanStack/hotkeys/commit/f8a1f08596e7712addb6d514c7771fa61b78ca7e)]:
  - @tanstack/hotkeys@0.28.0

### Changes in `@tanstack/hotkeys` 0.28.0

#### Minor Changes

- [#269](https://github.com/TanStack/hotkeys/pull/269) [`c2ae220`](https://github.com/TanStack/hotkeys/commit/c2ae220c44c49e5b59a7bfb52248de320a795327) - Fix which hotkey fires for two kinds of macOS key press.

  **Option with a letter.** Option changes the character a key types, so the matcher used the key's US position to find the letter. On layouts that move letters, that fired the wrong hotkey: on a French AZERTY Mac, Option and the key labeled A fired `Alt+Q`. The matcher now reads the letter on the keycap from `event.keyCode` when Option is held on macOS, and falls back to the position when `keyCode` names no letter. `Alt+A` fires on the key labeled A on AZERTY, Dvorak, Colemak, and QWERTZ. A letter hotkey also fires when Option types an ASCII symbol, such as `Alt+L` for German Option+L (`@`) and `Mod+Alt+N` for US Cmd+Option+N (`~`). A hotkey with Alt and no Control or Command still does not fire in a text field by default, so Option keeps typing its character there.

  **Command and Shift with a symbol key.** With Command held, macOS browsers report the unshifted character, so Cmd+Shift+/ arrives as `/`. That press fired `Mod+/`. It now fires only a hotkey that names Shift, such as `Mod+Shift+/`. This applies to the `` ` ``, `-`, `=`, `[`, `]`, `\`, `;`, `'`, `,`, `.`, and `/` keys where they sit in their US positions. Breaking: if your Mac users reach a hotkey with Command and Shift through a binding without Shift, such as zooming in with Cmd++ through `Mod+=`, add the Shift binding (`Mod+Shift+=`). The digit row and the numpad are unchanged.

#### Patch Changes

- [#269](https://github.com/TanStack/hotkeys/pull/269) [`c2ae220`](https://github.com/TanStack/hotkeys/commit/c2ae220c44c49e5b59a7bfb52248de320a795327) - A sequence step typed with AltGr now completes. Pressing AltGr sends a keydown of its own, and that keydown reset any sequence in progress, so `['G', '@']` could never finish on a German keyboard, where AltGr+Q types `@`. An AltGr press is now skipped like a Control, Shift, Alt, or Meta press, in registered sequences and in `createSequenceMatcher`.

- [#266](https://github.com/TanStack/hotkeys/pull/266) [`e7b1af6`](https://github.com/TanStack/hotkeys/commit/e7b1af6c1210dd93623200378d2aaf8e357dd9a6) - Development warnings now print in apps built with a bundler. Vite, webpack and others replace `process.env.NODE_ENV` and give the browser no `process` global, and the library checked for that global first. In those apps the browser console never showed a duplicate registration, an unknown key name such as `escape`, a repeated exclusive scope, or `checkHotkey` output. Production builds still drop the warning code. A page that loads the library with no bundler still logs nothing, and no longer throws when `process` exists without `env`.

- [#268](https://github.com/TanStack/hotkeys/pull/268) [`f8a1f08`](https://github.com/TanStack/hotkeys/commit/f8a1f08596e7712addb6d514c7771fa61b78ca7e) - Registering an invalid hotkey now logs a console warning in development, from `HotkeyManager.register` and from every framework adapter. A hotkey with an unknown modifier, such as `Ctl+K`, or with no key that isn't a modifier, such as `Shift`, registers nothing, and it did so silently. An adapter logs once for each invalid hotkey, however often it renders. An empty string, `null`, `undefined`, and an empty sequence still mean "no hotkey" and log nothing. Production builds drop the warning.

## 0.22.1

### Patch Changes

- [#262](https://github.com/TanStack/hotkeys/pull/262) [`0dddcf4`](https://github.com/TanStack/hotkeys/commit/0dddcf4c2866df98068165bbf9977b0c755a138a) - `HotkeysProvider` now uses `appHotkeys` that arrive after its first render, such as declarations from a lazy import or behind a feature flag. Before, a provider that started without them never created its app hotkeys store, even after they arrived: the user's saved custom hotkeys weren't applied, the app hotkey list and custom hotkey helpers kept throwing, and the devtools listed no declared hotkeys. A component that calls those helpers still has to render after the declarations arrive.
- Updated dependencies [[`0dddcf4`](https://github.com/TanStack/hotkeys/commit/0dddcf4c2866df98068165bbf9977b0c755a138a), [`0dddcf4`](https://github.com/TanStack/hotkeys/commit/0dddcf4c2866df98068165bbf9977b0c755a138a)]:
  - @tanstack/hotkeys@0.27.1

### Changes in `@tanstack/hotkeys` 0.27.1

#### Patch Changes

- [#262](https://github.com/TanStack/hotkeys/pull/262) [`0dddcf4`](https://github.com/TanStack/hotkeys/commit/0dddcf4c2866df98068165bbf9977b0c755a138a) - A global `Escape` hotkey now leaves Escape to a modal `<dialog>` or an open popover inside a shadow root while focus is in it, as it already did for ones in the document. Component libraries such as Material Web keep their dialog there. Before, the hotkey ran and the dialog stayed open.

- [#262](https://github.com/TanStack/hotkeys/pull/262) [`0dddcf4`](https://github.com/TanStack/hotkeys/commit/0dddcf4c2866df98068165bbf9977b0c755a138a) - Lit controllers no longer register hotkeys or subscribe to stores during server rendering when `@lit-labs/ssr`'s global DOM shim is loaded. Before, with the `connectedCallback: true` render option, every server render left its hotkey registrations behind, and reading held keys threw. The core key state tracker now sets up no listeners where a `document` exists without a `window`.

## 0.22.0

### Minor Changes

- [#256](https://github.com/TanStack/hotkeys/pull/256) [`6f50749`](https://github.com/TanStack/hotkeys/commit/6f50749299e9732db9701a4204e502b92db4c098) - Every key-hold helper now matches keys the way core `isKeyHeld` does: letters match in any case, and other key names are case-sensitive. React, Preact, Solid, Svelte, Angular, Vue, and Lit used to match every name in any case, so `'escape'` was held while Escape was down; now it isn't, so write `'Escape'`. Alpine, Octane, and Ember used to match letters exactly, so `'a'` wasn't held after Shift+A; now it is.

### Patch Changes

- Updated dependencies [[`6f50749`](https://github.com/TanStack/hotkeys/commit/6f50749299e9732db9701a4204e502b92db4c098), [`6f50749`](https://github.com/TanStack/hotkeys/commit/6f50749299e9732db9701a4204e502b92db4c098), [`6f50749`](https://github.com/TanStack/hotkeys/commit/6f50749299e9732db9701a4204e502b92db4c098), [`6f50749`](https://github.com/TanStack/hotkeys/commit/6f50749299e9732db9701a4204e502b92db4c098), [`6f50749`](https://github.com/TanStack/hotkeys/commit/6f50749299e9732db9701a4204e502b92db4c098), [`6f50749`](https://github.com/TanStack/hotkeys/commit/6f50749299e9732db9701a4204e502b92db4c098), [`6f50749`](https://github.com/TanStack/hotkeys/commit/6f50749299e9732db9701a4204e502b92db4c098), [`6f50749`](https://github.com/TanStack/hotkeys/commit/6f50749299e9732db9701a4204e502b92db4c098)]:
  - @tanstack/hotkeys@0.27.0

### Changes in `@tanstack/hotkeys` 0.27.0

#### Minor Changes

- [#256](https://github.com/TanStack/hotkeys/pull/256) [`6f50749`](https://github.com/TanStack/hotkeys/commit/6f50749299e9732db9701a4204e502b92db4c098) - The held-key tracker no longer forgets held keys when a modifier is tapped. Before, releasing Shift, Control, Alt, or Meta cleared every held non-modifier key, so holding W and tapping Shift dropped W from `getHeldKeys()` and every adapter's held-key helpers. Now only releasing Command on macOS clears them, because macOS swallows the keyup of a key pressed with Command, such as S after Cmd+S.

- [#256](https://github.com/TanStack/hotkeys/pull/256) [`6f50749`](https://github.com/TanStack/hotkeys/commit/6f50749299e9732db9701a4204e502b92db4c098) - A chord hotkey with `eventType: 'keyup'` now fires only for the release of a press that matched it. Before, any matching keyup fired it: a release whose press happened before the page had focus, or pressing A, then Control, then releasing A for a `Control+A` keyup hotkey. A hotkey that a callback enables during its own keydown, such as to end a mode, still fires on that release. Keyup sequences are unchanged.

- [#256](https://github.com/TanStack/hotkeys/pull/256) [`6f50749`](https://github.com/TanStack/hotkeys/commit/6f50749299e9732db9701a4204e502b92db4c098) - Turkish dotless `ı` is now its own key instead of turning into `I`. A hotkey for `ı` no longer fires on the key that types `i`, and `recordBy: 'key'` records `ı`, which displays as `ı`. `I` still fires on the key that types `ı`, as in native Windows apps. macOS Option+Shift+B, which also types `ı`, now fires `Alt+Shift+B` only, not `Alt+Shift+I`.

#### Patch Changes

- [#256](https://github.com/TanStack/hotkeys/pull/256) [`6f50749`](https://github.com/TanStack/hotkeys/commit/6f50749299e9732db9701a4204e502b92db4c098) - `formatForDisplay` now labels the extra ISO and JIS keys with their keycap legends when no layout map is passed: `[IntlBackslash]` and `[IntlRo]` show `\` and `[IntlYen]` shows `¥`, instead of their code names. A layout map entry still wins.

- [#256](https://github.com/TanStack/hotkeys/pull/256) [`6f50749`](https://github.com/TanStack/hotkeys/commit/6f50749299e9732db9701a4204e502b92db4c098) - The recorder with `recordBy: 'key'` now rejects an AltGr press that types nothing new, such as AltGr+Home on Linux, with `reason: 'alt-graph'`. Before, it recorded `Home`, which that press never fires. AltGr presses that type a character, such as `@`, still record that character.

- [#256](https://github.com/TanStack/hotkeys/pull/256) [`6f50749`](https://github.com/TanStack/hotkeys/commit/6f50749299e9732db9701a4204e502b92db4c098) - The recorder with `recordBy: 'code'` now ignores a key on a modifier position, as it ignores modifier keys. Before, with Control and Caps Lock swapped, pressing Caps Lock recorded `[ControlLeft]`, a hotkey that registers nothing.

- [#256](https://github.com/TanStack/hotkeys/pull/256) [`6f50749`](https://github.com/TanStack/hotkeys/commit/6f50749299e9732db9701a4204e502b92db4c098) - Releasing a `requireReset` hotkey now notifies `manager.registrations` subscribers that `hasFired` is `false` again. Before, the devtools kept showing `hasFired: true` after the key was released.

- [#256](https://github.com/TanStack/hotkeys/pull/256) [`6f50749`](https://github.com/TanStack/hotkeys/commit/6f50749299e9732db9701a4204e502b92db4c098) - A numpad key that the browser reports as `Unidentified` no longer fires its digit or operator. In Firefox, numpad 5 with NumLock off fired a `5` hotkey; now only `[Numpad5]` matches, as in Chromium.

## 0.21.3

### Patch Changes

- [#241](https://github.com/TanStack/hotkeys/pull/241) [`9bb0125`](https://github.com/TanStack/hotkeys/commit/9bb012526313a433bb3598a98056459f99a4ce4f) - A hotkey whose element target isn't there yet now waits for it in every adapter. Before, a target of `undefined` listened on `document`, so the hotkey fired anywhere on the page until its element mounted. `undefined` is what an unset element usually is: a `useRef()` in React or Preact, a `ref()` in Vue, `createSignal<HTMLElement>()` in Solid, or a `viewChild()` value read in an Angular options function. Now a `target` that is `null` or `undefined`, or a ref that is still unset, registers nothing until the element exists. Only an omitted `target` listens on `document`.

  This changes one case: a wrapper that forwards an optional target, such as `{ target: props.target }`, used to listen on `document` while the prop was unset and now waits. Pass `target: document` to listen on the document explicitly.

  Vue: a template ref on a component, such as `useTemplateRef<InstanceType<typeof Panel>>('panel')`, now works as a `target` and listens on the component's root element. Before, it threw `target.addEventListener is not a function`. A component without a single root element registers nothing.

  Octane: `useHotkey` and `useHotkeys` now accept a ref object, such as `useRef<HTMLDivElement | null>(null)`, as `target`, like the React adapter. The hook reads `current` after each render.

- Updated dependencies [[`934af6f`](https://github.com/TanStack/hotkeys/commit/934af6f2faa7e99332233a06c9d0086396f4274d), [`9bb0125`](https://github.com/TanStack/hotkeys/commit/9bb012526313a433bb3598a98056459f99a4ce4f), [`0d28f6a`](https://github.com/TanStack/hotkeys/commit/0d28f6ab5e4b47d86b3f60eb9a5e2cf6a47d0beb)]:
  - @tanstack/hotkeys@0.26.0

### Changes in `@tanstack/hotkeys` 0.26.0

#### Minor Changes

- [#240](https://github.com/TanStack/hotkeys/pull/240) [`934af6f`](https://github.com/TanStack/hotkeys/commit/934af6f2faa7e99332233a06c9d0086396f4274d) - The recorder no longer traps keyboard users. While recording, Tab and Shift+Tab cancel the recording, call `onCancel`, and move focus as usual. Before, Tab was recorded and its default prevented, so Escape was the only way to leave without a mouse. Registered hotkeys still skip that press, so an app's own `Tab` hotkey can't block focus. Tab with Control, Alt, or Meta is handled as before, and so is Tab from a text field while `ignoreInputs` is on (the default): focus moves, but the recording continues and `onCancel` isn't called. Set the new `recordTab: true` option to record Tab and Shift+Tab as before, for example in an editor, and tell users that Escape cancels.

#### Patch Changes

- [#238](https://github.com/TanStack/hotkeys/pull/238) [`0d28f6a`](https://github.com/TanStack/hotkeys/commit/0d28f6ab5e4b47d86b3f60eb9a5e2cf6a47d0beb) - On Windows, a Latin letter typed with Ctrl+Alt on a letter key, such as Polish Ctrl+Alt+A typing `ą`, no longer falls back to the key's position. `Control+Alt+A` doesn't fire, and the character reaches the text field. Windows treats Ctrl+Alt as AltGr, so this applies when the browser doesn't report AltGraph. Non-Latin letters, symbols such as German Ctrl+Alt+E typing `€`, and the digit row still fall back.

## 0.21.2

### Patch Changes

- [#234](https://github.com/TanStack/hotkeys/pull/234) [`32727ea`](https://github.com/TanStack/hotkeys/commit/32727ea6b761671d6717cd9c8e4e7f78f514d98f) - App hotkeys now compare hotkeys on the provider's `platform`. Before, providers didn't pass it to the app hotkeys store, which used the detected platform instead. On a server that meant `'linux'`, so `isCustom` from the app hotkey list could differ after hydration when a saved hotkey and its default differ only in how they name the modifier, such as `Meta+S` and `Mod+S`. `findConflicts` and `setCustomHotkey` also compared on the detected platform. The store follows changes to the provider's `platform`, and `AppHotkeysStore.setOptions` notifies subscribers once when the platform changes, after applying any new saved custom hotkeys. Saved custom hotkeys are now compared exactly, so new saved data such as `Meta+S` replaces `Mod+S` even where the two match, and stays correct if the platform changes later.

  The formatting guides and `formatForDisplay`'s JSDoc now warn more clearly against using `formatForDisplay` for server-rendered labels. Use your adapter's formatter, such as `useFormatForDisplay`, instead, and set the provider's `platform`, or in Ember the scope's, from the request. Where you can't use one, such as in a React Server Component, or with Lit, Alpine, or `@tanstack/hotkeys` alone, pass `platform` to `formatForDisplay`.

- Updated dependencies [[`32727ea`](https://github.com/TanStack/hotkeys/commit/32727ea6b761671d6717cd9c8e4e7f78f514d98f)]:
  - @tanstack/hotkeys@0.25.1

## 0.21.1

### Patch Changes

- [#230](https://github.com/TanStack/hotkeys/pull/230) [`779b8a4`](https://github.com/TanStack/hotkeys/commit/779b8a4a51af526b84bf0e1244431e4e45634114) - `validateHotkey` and the recorder now return reason codes instead of English text, so apps write their own messages. Each error and warning from `validateHotkey` is a `HotkeyIssue` such as `{ reason: 'unknown-modifier', part: 'Ctl' }`, and issues in a sequence carry the index of their `step` instead of a `Step 2:` prefix. A `RecorderRejection` keeps its `reason` but no longer has a built-in `message`. It has a `message` only when your `validate` callback returns one. The `'invalid'` rejection reason is now `'whitespace'`. The devtools panel lists each problem in a hotkey's details, in plain words. Console warnings and thrown errors are now one short line that starts with `[hotkeys]`. App hotkeys no longer warn about saved custom hotkeys with an unknown id or an invalid value; they're still dropped. `setCustomHotkey` with an unknown id no longer warns either. Development warnings no longer throw a `ReferenceError` where `process` is undefined, such as plain ESM loaded from a CDN.
- Updated dependencies [[`779b8a4`](https://github.com/TanStack/hotkeys/commit/779b8a4a51af526b84bf0e1244431e4e45634114), [`779b8a4`](https://github.com/TanStack/hotkeys/commit/779b8a4a51af526b84bf0e1244431e4e45634114), [`779b8a4`](https://github.com/TanStack/hotkeys/commit/779b8a4a51af526b84bf0e1244431e4e45634114), [`846509d`](https://github.com/TanStack/hotkeys/commit/846509d2366c7c47a00b4f35eb6fdda8d3b43632)]:
  - @tanstack/hotkeys@0.25.0

### Changes in `@tanstack/hotkeys` 0.25.0

#### Minor Changes

- [#230](https://github.com/TanStack/hotkeys/pull/230) [`779b8a4`](https://github.com/TanStack/hotkeys/commit/779b8a4a51af526b84bf0e1244431e4e45634114) - A hotkey with an unknown modifier or no key besides modifiers now registers nothing, and `validateHotkey` reports both as errors. Before, an unknown modifier was dropped, so `Ctl+K` from plain JavaScript or saved data fired on a bare K. `parseHotkey` now returns an empty key for it, so `normalizeHotkey` and `formatForDisplay` return an empty string. Modifier-only hotkeys such as `Shift+Alt+Mod` never fired, and a modifier code such as `[ShiftLeft]` fired on every Shift release. The types no longer accept modifier codes such as `[ShiftLeft]` as a key. Use the held-key APIs to act while modifiers are held.

#### Patch Changes

- [#230](https://github.com/TanStack/hotkeys/pull/230) [`779b8a4`](https://github.com/TanStack/hotkeys/commit/779b8a4a51af526b84bf0e1244431e4e45634114) - When modal dialogs stack, a hotkey targeted inside the top one receives Escape again. Before, the dialog underneath also counted, so the hotkey skipped Escape and the browser closed the top dialog instead.

- [#232](https://github.com/TanStack/hotkeys/pull/232) [`846509d`](https://github.com/TanStack/hotkeys/commit/846509d2366c7c47a00b4f35eb6fdda8d3b43632) - A key press that the browser reports as `Unidentified` but with a usable `event.code` now fires hotkeys. Chrome on Linux Wayland reports Ctrl+Backquote this way, so ``Control+` `` and `Control+[Backquote]` never fired there. Such a press was treated as IME composition. It now counts as a normal key press: physical bindings match its code, and logical bindings fall back to its position as they do for dead keys, except on letter keys, which layouts such as AZERTY rearrange. `Unidentified` presses without a usable code, or with `keyCode` 229 as Android keyboards send while composing, are still ignored. The recorder records such a press by its code, and skips it in key mode.

## 0.21.0

### Minor Changes

- [#225](https://github.com/TanStack/hotkeys/pull/225) [`b5e429a`](https://github.com/TanStack/hotkeys/commit/b5e429ab26366a9ed188c9e7cd774fb93dbee1f1) - Run element-target hotkeys after the framework's own key handlers in React, Svelte, Solid, and Octane. An `onKeyDown` handler inside the target, such as an autocomplete that closes on Escape, now runs first and can stop the hotkey. Before, the hotkey ran first and its default `stopPropagation` kept the key from those handlers.

  These adapters set the new `afterDelegatedHandlers` option, so an element target listens on its document, or on its closed shadow root. Framework handlers outside the target also run before the hotkey now. In Solid, a stop by an `onKeyDown` handler also skips document hotkeys, even when the hotkey registered before the first component that uses `onKeyDown` loaded.

### Patch Changes

- Updated dependencies [[`b5e429a`](https://github.com/TanStack/hotkeys/commit/b5e429ab26366a9ed188c9e7cd774fb93dbee1f1), [`d3adb24`](https://github.com/TanStack/hotkeys/commit/d3adb24ae133507b02401404f11b931b86fb2255), [`d3adb24`](https://github.com/TanStack/hotkeys/commit/d3adb24ae133507b02401404f11b931b86fb2255), [`d3adb24`](https://github.com/TanStack/hotkeys/commit/d3adb24ae133507b02401404f11b931b86fb2255), [`d3adb24`](https://github.com/TanStack/hotkeys/commit/d3adb24ae133507b02401404f11b931b86fb2255), [`04c7445`](https://github.com/TanStack/hotkeys/commit/04c7445967e059f4bffa050b49c9f9d65260a959)]:
  - @tanstack/hotkeys@0.24.0

### Changes in `@tanstack/hotkeys` 0.24.0

#### Minor Changes

- [#228](https://github.com/TanStack/hotkeys/pull/228) [`d3adb24`](https://github.com/TanStack/hotkeys/commit/d3adb24ae133507b02401404f11b931b86fb2255) - Add the `ignoreDefaultPrevented` option. A hotkey with it skips a key press that another listener already handled with `preventDefault()`, such as a Radix UI or shadcn/ui dropdown closing on Escape. A hotkey's own `preventDefault` doesn't count. Set it in a provider's default options to apply it to every hotkey.

- [#228](https://github.com/TanStack/hotkeys/pull/228) [`d3adb24`](https://github.com/TanStack/hotkeys/commit/d3adb24ae133507b02401404f11b931b86fb2255) - Fire a keyup chord when the user releases its key or one of its modifiers, whichever comes first. Before, releasing the modifier first meant the chord never fired, and on macOS a keyup `Mod` chord never fired at all, because macOS sends no keyup for a key released while Command is held.

  A keyup chord now also prevents its keydown's default action, so a keyup `Mod+S` stops the browser's Save dialog. Set `preventDefault: false` to let the browser act on the keydown.

- [#228](https://github.com/TanStack/hotkeys/pull/228) [`d3adb24`](https://github.com/TanStack/hotkeys/commit/d3adb24ae133507b02401404f11b931b86fb2255) - Leave Escape to an open modal `<dialog>` or a popover that closes on Escape, which is any popover except `popover="manual"`. While one is open, hotkeys outside it skip Escape, so the browser closes it instead of a global `Escape` hotkey keeping it open. A hotkey targeted at the dialog or popover, or at an element inside it, still receives Escape.

#### Patch Changes

- [#228](https://github.com/TanStack/hotkeys/pull/228) [`d3adb24`](https://github.com/TanStack/hotkeys/commit/d3adb24ae133507b02401404f11b931b86fb2255) - Fix hotkeys in a scope that stopped firing when a provider with the same scope mounted inside it. The inner provider replaced the scope's parent with the scope itself, so the scope dropped out of an exclusive ancestor such as a dialog.

- [#223](https://github.com/TanStack/hotkeys/pull/223) [`04c7445`](https://github.com/TanStack/hotkeys/commit/04c7445967e059f4bffa050b49c9f9d65260a959) - Fix `formatForDisplay` throwing during server rendering on runtimes without `process`, such as Cloudflare Workers.

## 0.20.0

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

## 0.19.2

### Patch Changes

- Updated dependencies [[`93b8b5e`](https://github.com/TanStack/hotkeys/commit/93b8b5e2102f1e973496fef8fbff086bfddc89f5)]:
  - @tanstack/hotkeys@0.22.1

### Changes in `@tanstack/hotkeys` 0.22.1

#### Patch Changes

- [#218](https://github.com/TanStack/hotkeys/pull/218) [`93b8b5e`](https://github.com/TanStack/hotkeys/commit/93b8b5e2102f1e973496fef8fbff086bfddc89f5) - `@tanstack/hotkeys/adapter` imports the hotkey manager and app hotkeys from `@tanstack/hotkeys` instead of its own copy. CDNs such as jsDelivr bundle each entry on its own, so adapters loaded from them registered hotkeys on a second manager, and providers given app hotkeys threw. `createAppHotkeysStore` is also exported from `@tanstack/hotkeys`.

## 0.19.1

### Patch Changes

- Updated dependencies [[`a080a84`](https://github.com/TanStack/hotkeys/commit/a080a848a117f91e99f27ec002ac2dcc3338d25c)]:
  - @tanstack/hotkeys@0.22.0

### Changes in `@tanstack/hotkeys` 0.22.0

#### Minor Changes

- [#216](https://github.com/TanStack/hotkeys/pull/216) [`a080a84`](https://github.com/TanStack/hotkeys/commit/a080a848a117f91e99f27ec002ac2dcc3338d25c) - Fix several edge cases in hotkey matching, registration and held-key tracking.

  - **IME composition:** no hotkey fires while the user composes text with an input method editor, including named keys such as Enter, Escape and the arrows, and the Enter that Safari sends right after composition ends (`keyCode` 229). Before, those keys fired and could prevent the keydown the editor needed.
  - **`requireReset`:** a new press that isn't an automatic repeat fires again, even when the last keyup was never seen, such as the one macOS drops while Command is held.
  - **Held keys:** the key state tracker clears held keys when the page is hidden and when a native context menu opens. Modifiers the event still reports stay held, and a context menu the page shows or dispatches itself clears nothing.
  - **Duplicate registrations:** a `keydown` and a `keyup` registration of the same hotkey are no longer duplicates, so they don't warn, and `conflictBehavior: 'replace'` no longer removes the other one.
  - **Invalid targets:** registering with a target that can't listen for events throws without leaving a registration behind, so `resetInstance()` and `destroy()` keep working.
  - **Missing hotkeys:** `HotkeyManager.register` returns an inactive handle instead of throwing for an `undefined` or `null` hotkey, an empty sequence, or a hotkey with an empty key such as `''`, `{ key: '' }` or `{ code: '' }`. Nothing is registered, so these still never fire.
  - **Speed:** letter keys compare through one cached `Intl.Collator`, which makes dispatching a letter about 3 times faster with many hotkeys registered.

## 0.19.0

### Minor Changes

- [#214](https://github.com/TanStack/hotkeys/pull/214) [`a179ef6`](https://github.com/TanStack/hotkeys/commit/a179ef6d3410dfe6fc932e09f55330d16297507f) - Hotkey hooks and functions in every adapter accept `undefined` and `null` as the hotkey, for components with an optional shortcut. No hotkey registers nothing, and its hint is `false`. When a hotkey changes to `undefined` or `null`, its registration is removed; when it changes back, it registers again. Before, a nullish hotkey threw: in React it unmounted the tree, in Vue, Solid, Angular, and Svelte the old hotkey kept firing, Ember failed to render, and Alpine stopped updating the page. In Angular, `injectHotkey(() => this.shortcut(), …)` now works with an optional input, without `?? []`.

  - The plural forms skip a definition whose `hotkey` is nullish.
  - An empty hotkey, such as `''` or `{ key: '' }`, also registers nothing, so clearing a hotkey to `''` removes its registration. Before, an empty hotkey registered and fired on `keydown` events with no key, such as those some autofill tools send.
  - `HotkeyManager.register` still requires a hotkey. It throws a clear error for `undefined`, `null`, or an empty hotkey, as it already did for an empty sequence.
  - `hasActiveRegistration` and `matchesHeldModifiers` return `false` for no hotkey.
  - The Lit `@hotkey` decorator still needs a hotkey, because it is set when the class is defined.

### Patch Changes

- [#214](https://github.com/TanStack/hotkeys/pull/214) [`a179ef6`](https://github.com/TanStack/hotkeys/commit/a179ef6d3410dfe6fc932e09f55330d16297507f) - `HotkeysProvider` now applies a changed `customHotkeys` prop. Before, the provider read it only on the first render, so saved shortcuts that loaded asynchronously, or another user's shortcuts after sign-in, were ignored until the provider remounted.

  - When the value of `customHotkeys` changes, it replaces the current custom hotkeys without calling `onCustomHotkeysChange`. The prop is compared by value, so passing equal data again, such as `JSON.parse(localStorage.getItem('hotkeys'))` on every render, keeps changes the user made since. `undefined` leaves the custom hotkeys unchanged, such as while saved data loads, and `null` clears them, such as on sign-out.
  - `AppHotkeysStore.setOptions` accepts `customHotkeys` with the same behavior. Lit, Alpine, and Ember apps can call it on the store that `provideAppHotkeys` returns when saved data loads later.
  - In Angular, `provideHotkeys` accepts `customHotkeys` as a signal or function. In Vue, `provideHotkeysContext` accepts it as a ref or getter.

- [#214](https://github.com/TanStack/hotkeys/pull/214) [`a179ef6`](https://github.com/TanStack/hotkeys/commit/a179ef6d3410dfe6fc932e09f55330d16297507f) - An option set to `undefined` now keeps its default, the same as leaving it out. Before, a wrapper component that forwarded unset props, such as `preventDefault: props.preventDefault`, turned off `preventDefault` and `stopPropagation`, so `Mod+S` also opened the browser's Save dialog. `eventType: undefined` made a hotkey never fire, and `scope: undefined` moved a hotkey out of its provider's scope.

  - This applies to `register`, provider defaults, `createHotkeysScope` defaults in Alpine and Ember, and recorder options merged with provider defaults.
  - In `setOptions`, `undefined` resets an option to its default, or removes it when it has no default.

  Behavior changes:

  - In React and Preact, a `null` target registers nothing, like a ref that is still empty. Before, it listened on `document`. To listen on `document`, leave out `target`. `prepareHotkeyDefinitions` in `@tanstack/hotkeys/adapter` does the same when no `resolveTarget` is given, which also applies to Svelte. Vue, Solid, Angular, Lit, Alpine, Ember, and Octane already skipped a `null` target.

- Updated dependencies [[`a179ef6`](https://github.com/TanStack/hotkeys/commit/a179ef6d3410dfe6fc932e09f55330d16297507f), [`a179ef6`](https://github.com/TanStack/hotkeys/commit/a179ef6d3410dfe6fc932e09f55330d16297507f), [`a179ef6`](https://github.com/TanStack/hotkeys/commit/a179ef6d3410dfe6fc932e09f55330d16297507f)]:
  - @tanstack/hotkeys@0.21.0

## 0.18.0

### Minor Changes

- [#211](https://github.com/TanStack/hotkeys/pull/211) [`8b93ed5`](https://github.com/TanStack/hotkeys/commit/8b93ed5076532efeffce6b37ee56e4ea007a465b) - Key names are case-sensitive, and key aliases are no longer resolved, which removes the key-name lookup tables from every bundle. Typed hotkeys, recording, matching, and display behave as before.

  - Spellings that the hotkey types don't allow, such as `escape`, `Esc`, `f1`, `Plus`, or `pgdn`, now stay as written and don't match. Use the canonical names: `Escape`, `F1`, `+`, `PageDown`. Letters still match in any case, and modifier aliases such as `Ctrl`, `Cmd`, and `Option` still work.
  - `validateHotkey` and `checkHotkey` warn about keys that aren't written like a known key, such as `escape`, instead of checking a list of key names. In development, registering such a hotkey logs a warning that it may never fire.
  - `formatForDisplay` accepts hotkeys only, including single keys and modifiers on their own such as `'Shift'`, instead of any string. Pass a key from a `KeyboardEvent`, such as a held key from `useHeldKeys`, as `{ key }`.
  - `HotkeyManager.triggerRegistration` moves into the devtools package, which was its only user.
  - The recorder rejects whitespace characters, such as the non-breaking space from Option+Space on macOS, with the message "Whitespace keys cannot be recorded".
  - Saved custom hotkeys and display labels ignore names inherited from `Object.prototype`, such as `toString`. Previously, saved custom hotkeys could keep those ids, and `formatForDisplay` could show function source text for them.

- [#211](https://github.com/TanStack/hotkeys/pull/211) [`8b93ed5`](https://github.com/TanStack/hotkeys/commit/8b93ed5076532efeffce6b37ee56e4ea007a465b) - TanStack Hotkeys no longer depends on `@tanstack/store` or the framework store adapters. Its stores, such as `manager.registrations` and `recorder.store`, keep the same `state`, `get`, `setState`, and `subscribe` API and still work with TanStack Store's framework adapters. Bundles shrink by about 1.3 kB (brotli) in core and about 2.4 kB in the React adapter.

  The stores are no longer `Store` instances from `@tanstack/store`, so `instanceof Store` checks and other TanStack Store features, such as `actions`, no longer apply to them.

- [#211](https://github.com/TanStack/hotkeys/pull/211) [`8b93ed5`](https://github.com/TanStack/hotkeys/commit/8b93ed5076532efeffce6b37ee56e4ea007a465b) - Providers no longer bundle app hotkey support unless the app uses `defineAppHotkeys`. A React app with `HotkeysProvider` and no app hotkeys is about 1 kB smaller (brotli).

### Patch Changes

- Updated dependencies [[`8b93ed5`](https://github.com/TanStack/hotkeys/commit/8b93ed5076532efeffce6b37ee56e4ea007a465b), [`8b93ed5`](https://github.com/TanStack/hotkeys/commit/8b93ed5076532efeffce6b37ee56e4ea007a465b), [`8b93ed5`](https://github.com/TanStack/hotkeys/commit/8b93ed5076532efeffce6b37ee56e4ea007a465b), [`8b93ed5`](https://github.com/TanStack/hotkeys/commit/8b93ed5076532efeffce6b37ee56e4ea007a465b)]:
  - @tanstack/hotkeys@0.20.0

### Changes in `@tanstack/hotkeys` 0.20.0

#### Minor Changes

- [#211](https://github.com/TanStack/hotkeys/pull/211) [`8b93ed5`](https://github.com/TanStack/hotkeys/commit/8b93ed5076532efeffce6b37ee56e4ea007a465b) - Console warnings and errors are logged only in development. Production builds, where `process.env.NODE_ENV` is `'production'`, skip them and drop the warning code. `checkHotkey` still returns whether a hotkey is valid.

## 0.17.1

### Patch Changes

- [#203](https://github.com/TanStack/hotkeys/pull/203) [`7f99e69`](https://github.com/TanStack/hotkeys/commit/7f99e69bac56dd68114cc8633dbf5e963fee5235) - Cap the `solid-js` peer range at `^1`. The previous open-ended `>=` range would accept Solid 2.0.0 once it is released, but these packages are built against Solid 1 and do not work with Solid 2.
- Updated dependencies [[`132e0c9`](https://github.com/TanStack/hotkeys/commit/132e0c99cb4c168ba4f7e0cd5abb5e8eadb70864), [`ebd7e84`](https://github.com/TanStack/hotkeys/commit/ebd7e84a529fddecb495d0cc92beb17876c268e9), [`d43b9aa`](https://github.com/TanStack/hotkeys/commit/d43b9aa6e445fd53a5de428e7eb6aaca5f6008ee)]:
  - @tanstack/hotkeys@0.19.0

### Changes in `@tanstack/hotkeys` 0.19.0

#### Minor Changes

- [#209](https://github.com/TanStack/hotkeys/pull/209) [`132e0c9`](https://github.com/TanStack/hotkeys/commit/132e0c99cb4c168ba4f7e0cd5abb5e8eadb70864) - Input detection now matches what users type into. Single-key hotkeys such as `K` can fire where they were blocked before, so check any hotkeys that relied on the old behavior.

  - Checkbox, radio, range, color, file, and image inputs, and read-only text inputs and textareas, are no longer text fields. Hotkeys skip only the keys each control uses, such as Space on a checkbox and the arrow keys on a range input.
  - `role="textbox"` and `role="searchbox"` elements count as text fields.
  - A custom element with focus inside a closed shadow root, or a form-associated custom element without a `role` attribute, counts as a text field, because its contents can't be seen from outside.
  - `hasActiveRegistration` and hotkey hints see focus on content slotted into a hotkey's target, and focus in nested shadow roots.

- [#210](https://github.com/TanStack/hotkeys/pull/210) [`ebd7e84`](https://github.com/TanStack/hotkeys/commit/ebd7e84a529fddecb495d0cc92beb17876c268e9) - Stop matching a key by its US position when the browser already reports what it typed. On AZERTY, Cmd++ (zoom in) no longer fires `Mod+/`, and on German QWERTZ, Cmd+- (zoom out) no longer fires it either. With NumLock off, the numpad's End and arrow keys no longer fire digit hotkeys.

  Behavior change: an ASCII symbol on another key's position (Dvorak's `'` on Q), a Latin letter such as `ü` or `ø` on a punctuation position without Control or Command, and a named key such as `End` now match only themselves. Non-Latin layouts, macOS Option, dead keys, the digit row, and symbols typed with Shift still fall back to the key's position.

#### Patch Changes

- [#208](https://github.com/TanStack/hotkeys/pull/208) [`d43b9aa`](https://github.com/TanStack/hotkeys/commit/d43b9aa6e445fd53a5de428e7eb6aaca5f6008ee) - `HotkeyRecorder.start()` does nothing without a `document`. A recorder started during a server render no longer stays in the shared recording set and suspends hotkey dispatch for the rest of the process.

## 0.17.0

### Minor Changes

- [#199](https://github.com/TanStack/hotkeys/pull/199) [`431094a`](https://github.com/TanStack/hotkeys/commit/431094a5a5b61a7fd91002fc1cc799373ef54e6e) - Hotkey hints now show only for hotkeys that can fire. `useHotkeyHint` and the other adapters' hint helpers return `false` unless a registration of the hotkey can fire: it's enabled, in an active scope, and, for a hotkey on an element, focus is inside that element. Hotkeys registered with `enabled: false`, hotkeys suspended by an exclusive scope, hotkeys on an element that doesn't have focus, and hotkeys that nothing registered no longer show hints. App hotkeys match their registrations by id, so custom hotkeys still work. To keep the old behavior, call `matchesHeldModifiers`, which still checks only held keys. The new `HotkeyManager.hasActiveRegistration(hotkey)` reports whether a hotkey or app hotkey has a registration that can fire.

  Add `preventDefault: 'always'`. A chord with this option still prevents the browser's action while it can't fire, because it's disabled or its scope is inactive or suspended. For example, a disabled `Mod+S` no longer opens the browser's Save dialog. It doesn't stop propagation, and it still skips typing in text fields. When another hotkey handles the key, that hotkey's options apply instead. Sequences treat `'always'` as `true`. Set it in default options to apply it to every hotkey. We recommend it for most hotkeys; the sensible defaults guide explains when to leave it off, such as for `Mod+C` or `Tab` hotkeys you turn off to hand the key back to the browser. Devtools show `always` for these hotkeys.

  Registration views now have a `status`: `'active'` when the hotkey is enabled and its scope is active, `'suspended'` when its scope is inactive or suspended by an exclusive scope, and `'disabled'` when it has `enabled: false`. To list only the hotkeys that are on, filter by `status === 'active'` instead of checking `enabled` and `isScopeActive` yourself.

  Each adapter has a new API that reads the hotkey manager's scope state and updates when scopes activate or release: `useHotkeyScopesState` in React, Preact, Vue, Ember, and Octane, `createHotkeyScopesState` in Solid and on Alpine's `createHotkeysScope` owner, `injectHotkeyScopesState` in Angular, `getHotkeyScopesState` in Svelte, and `HotkeyScopesStateController` in Lit.

### Patch Changes

- Updated dependencies [[`431094a`](https://github.com/TanStack/hotkeys/commit/431094a5a5b61a7fd91002fc1cc799373ef54e6e)]:
  - @tanstack/hotkeys@0.18.0

## 0.16.0

### Minor Changes

- [#194](https://github.com/TanStack/hotkeys/pull/194) [`db47b22`](https://github.com/TanStack/hotkeys/commit/db47b2211884f0b7f5a58f7b2b8234082294a5c5) - Ship [TanStack Intent](https://tanstack.com/intent) skills with each package, so coding agents use the library's own APIs instead of hand-written keydown listeners and wrappers. `@tanstack/hotkeys` includes `hotkeys-core` and `app-hotkeys`, and each framework package includes a skill for its bindings. List them with `npx @tanstack/intent@latest list`.

### Patch Changes

- Updated dependencies [[`db47b22`](https://github.com/TanStack/hotkeys/commit/db47b2211884f0b7f5a58f7b2b8234082294a5c5)]:
  - @tanstack/hotkeys@0.17.0

## 0.15.1

### Patch Changes

- Updated dependencies [[`daecd95`](https://github.com/TanStack/hotkeys/commit/daecd9508f16a016a7a30314e3d63a5fd76a654d)]:
  - @tanstack/hotkeys@0.16.1

### Changes in `@tanstack/hotkeys` 0.16.1

#### Patch Changes

- [#193](https://github.com/TanStack/hotkeys/pull/193) [`daecd95`](https://github.com/TanStack/hotkeys/commit/daecd9508f16a016a7a30314e3d63a5fd76a654d) - AltGr with a key that types nothing new, such as AltGr+Home, or AltGr+F on a layout with nothing on that key, no longer fires hotkeys without modifiers. Before, AltGr+F fired `F` on layouts such as Windows Norwegian. On Windows, which reports AltGr as Control+Alt, these presses now fire `Control+Alt` hotkeys instead, as in native Windows apps: AltGr+Home triggers `Control+Alt+Home`, and the recorder records it as Control+Alt. Characters typed with AltGr, such as `@` or `€`, still match as before and never trigger `Control+Alt` hotkeys.

## 0.15.0

### Minor Changes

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

- Updated dependencies [[`dd1f39d`](https://github.com/TanStack/hotkeys/commit/dd1f39d1f27b7e0aa6d1d85bdc151e3434914a22), [`dd1f39d`](https://github.com/TanStack/hotkeys/commit/dd1f39d1f27b7e0aa6d1d85bdc151e3434914a22)]:
  - @tanstack/hotkeys@0.16.0

## 0.14.5

### Patch Changes

- Updated dependencies [[`f5a9816`](https://github.com/TanStack/hotkeys/commit/f5a98160488e3facd8a6e608d1423813e362c0dc)]:
  - @tanstack/hotkeys@0.15.1

### Changes in `@tanstack/hotkeys` 0.15.1

#### Patch Changes

- [#187](https://github.com/TanStack/hotkeys/pull/187) [`f5a9816`](https://github.com/TanStack/hotkeys/commit/f5a98160488e3facd8a6e608d1423813e362c0dc) - Shrink bundles that use `HotkeyRecorder` without `HotkeyManager`. The recorder's opt-in conflict check no longer bundles the manager, so a recorder-only bundle drops from about 9.4 kB to 6.2 kB (minified and brotlied). `findHotkeyConflicts` no longer creates the manager when none exists. `normalizeKeyName` now resolves key aliases in any case (`'ESC'` → `'Escape'`). `isModifierKey` returns `false` for `Object.prototype` names such as `'constructor'`.

## 0.14.4

### Patch Changes

- Updated dependencies [[`d7a7e81`](https://github.com/TanStack/hotkeys/commit/d7a7e819db345228f2955729a32d7fc18f8267d4)]:
  - @tanstack/hotkeys@0.15.0

### Changes in `@tanstack/hotkeys` 0.15.0

#### Minor Changes

- [#184](https://github.com/TanStack/hotkeys/pull/184) [`d7a7e81`](https://github.com/TanStack/hotkeys/commit/d7a7e819db345228f2955729a32d7fc18f8267d4) - A key that continues or completes a sequence in progress no longer runs chords for the same key. With a `C` chord and a `G` then `C` sequence registered, pressing `G` and then `C` runs only the sequence. Chords on a sequence's first step still run.

## 0.14.3

### Patch Changes

- Updated dependencies [[`a9b29f5`](https://github.com/TanStack/hotkeys/commit/a9b29f511faf33ecaa416b5137f4e66af1d44c06), [`f8f02f0`](https://github.com/TanStack/hotkeys/commit/f8f02f01e17d62f4323357d30f4b9ae50f797a88)]:
  - @tanstack/hotkeys@0.14.0

### Changes in `@tanstack/hotkeys` 0.14.0

#### Minor Changes

- [#167](https://github.com/TanStack/hotkeys/pull/167) [`f8f02f0`](https://github.com/TanStack/hotkeys/commit/f8f02f01e17d62f4323357d30f4b9ae50f797a88) - Add `capture: true` for hotkeys, including sequences, to handle shortcuts before descendant widgets consume them. Capture defaults to false and supports runtime updates while preserving registration state. App hotkeys can declare it, and framework adapters inherit the option, including provider defaults.

  Key-state tracking now listens in the capture phase on `window`, so a capture hotkey on `window` can no longer hide keys from it. If an earlier callback unregisters another hotkey that matches the same key press, the unregistered hotkey no longer fires.

#### Patch Changes

- [#161](https://github.com/TanStack/hotkeys/pull/161) [`a9b29f5`](https://github.com/TanStack/hotkeys/commit/a9b29f511faf33ecaa416b5137f4e66af1d44c06) - Recover stale held modifier keys when a system shortcut swallows their keyup without blurring the window. The next real keyboard or mouse event releases any modifier it reports as up. Events dispatched by page code are ignored for this, so they can't clear keys the user is still holding.

## 0.14.2

### Patch Changes

- Updated dependencies [[`c2ee2e4`](https://github.com/TanStack/hotkeys/commit/c2ee2e428e0c3cb8a9e5f56ec519e1db267c1ccc), [`3b7c92f`](https://github.com/TanStack/hotkeys/commit/3b7c92f1ed814c0d3ae744b29b04c2ba92c47607)]:
  - @tanstack/hotkeys@0.13.0

### Changes in `@tanstack/hotkeys` 0.13.0

#### Minor Changes

- [#163](https://github.com/TanStack/hotkeys/pull/163) [`3b7c92f`](https://github.com/TanStack/hotkeys/commit/3b7c92f1ed814c0d3ae744b29b04c2ba92c47607) - Let focused controls keep their own keys when `ignoreInputs` is on. Hotkeys now skip Enter and Space on buttons and `<summary>`, Enter on links, and navigation keys in ARIA widgets such as menus, listboxes, tabs, trees, and grids, for any target that contains the focused control. A hotkey targeted at the control itself, or `ignoreInputs: false`, still receives these keys. The hotkey recorder now only skips text fields, so it can record Enter and Space while its button has focus.

  `ignoreInputs` now accepts `'auto'`, which is the default and chooses from the hotkey as before. Registered options keep `'auto'` instead of a resolved boolean, and `setOptions({ ignoreInputs: 'auto' })` or `undefined` restores the automatic default.

#### Patch Changes

- [#140](https://github.com/TanStack/hotkeys/pull/140) [`c2ee2e4`](https://github.com/TanStack/hotkeys/commit/c2ee2e428e0c3cb8a9e5f56ec519e1db267c1ccc) - fix: support hotkey targets in same-origin iframes and popup windows. Hotkeys targeting another frame's document, window, or element now fire, and typing in that frame's inputs is ignored.

## 0.14.1

### Patch Changes

- Updated dependencies [[`575dc91`](https://github.com/TanStack/hotkeys/commit/575dc912dad2efca59175e18aa877eb0996d17bc)]:
  - @tanstack/hotkeys@0.12.1

### Changes in `@tanstack/hotkeys` 0.12.1

#### Patch Changes

- [#177](https://github.com/TanStack/hotkeys/pull/177) [`575dc91`](https://github.com/TanStack/hotkeys/commit/575dc912dad2efca59175e18aa877eb0996d17bc) - Do not match a hotkey through the physical key when AltGraph produced the character. For example, German AltGr+M typing `µ` no longer fires `M` or `[KeyM]`.

## 0.14.0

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

## 0.13.0

### Minor Changes

- [#165](https://github.com/TanStack/hotkeys/pull/165) [`2ebcecf`](https://github.com/TanStack/hotkeys/commit/2ebcecfc673fb7b3b4877624fc832d83532a412a) - Add Alpine, Ember, and Octane adapters with framework-native lifecycle management, scoped defaults, and shared registration reconciliation.

  Support reactive option getters and live recorder options. Follow replacement provider defaults in Solid and Vue, track getters in Ember definitions, and refresh Lit registrations and scoped targets after host updates.

  Add Ember `onHotkey` and `onHotkeys` modifiers for element-scoped shortcuts with reactive options and automatic cleanup.

  Add Angular and Svelte Hotkeys devtools integrations with development-only defaults and explicit production exports.

  Update compatible dependencies and release all Hotkeys adapters and devtools packages together as minor versions.

### Patch Changes

- Updated dependencies [[`2ebcecf`](https://github.com/TanStack/hotkeys/commit/2ebcecfc673fb7b3b4877624fc832d83532a412a)]:
  - @tanstack/hotkeys@0.11.0

## 0.12.1

### Patch Changes

- Updated dependencies [[`faddbfc`](https://github.com/TanStack/hotkeys/commit/faddbfc7bdd98b809f086304f88ff95a848d92be)]:
  - @tanstack/hotkeys@0.10.1

### Changes in `@tanstack/hotkeys` 0.10.1

#### Patch Changes

- [#159](https://github.com/TanStack/hotkeys/pull/159) [`faddbfc`](https://github.com/TanStack/hotkeys/commit/faddbfc7bdd98b809f086304f88ff95a848d92be) - Display macOS shortcut modifiers in Control, Option, Shift, Command order without changing normalized binding identities.

## 0.12.0

### Minor Changes

- [#157](https://github.com/TanStack/hotkeys/pull/157) [`ce6e271`](https://github.com/TanStack/hotkeys/commit/ce6e271d7fbf8cc3382bde634b93180127cb44b9) - Publish ES2022 ESM-only packages with a Node.js 20 minimum, matching TanStack Table v9. CommonJS builds, package `src` directories, and source maps are no longer published. Use ESM imports and inspect the declarations in `dist` for installed API types.

  Expose the existing Solid devtools production entry with TypeScript declarations.

  Update framework, store, devtools, and build dependencies while retaining TypeScript 6.0.3. Adapt devtools styling to the new `createTheme` API. Upgrade `@tanstack/preact-store` to 0.13.3, which fixes stale hint updates when shortcut bindings change.

### Patch Changes

- Updated dependencies [[`ce6e271`](https://github.com/TanStack/hotkeys/commit/ce6e271d7fbf8cc3382bde634b93180127cb44b9)]:
  - @tanstack/hotkeys@0.10.0

## 0.11.0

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

## 0.10.0

### Minor Changes

- feat: upgrade to latest tanstack store version ([`3104ee4`](https://github.com/TanStack/hotkeys/commit/3104ee494edd9877249c46b648af27d31cfd8c9c))

### Patch Changes

- Updated dependencies [[`3104ee4`](https://github.com/TanStack/hotkeys/commit/3104ee494edd9877249c46b648af27d31cfd8c9c)]:
  - @tanstack/hotkeys@0.8.0

## 0.9.1

### Patch Changes

- Updated dependencies [[`0e46137`](https://github.com/TanStack/hotkeys/commit/0e46137405aa2d05f2e0a03d5c675d87c7218aab)]:
  - @tanstack/hotkeys@0.7.1

### Changes in `@tanstack/hotkeys` 0.7.1

#### Patch Changes

- fix: normalizeKeyName null check ([#98](https://github.com/TanStack/hotkeys/pull/98))

## 0.9.0

### Minor Changes

- feat: options.meta with name and descriptions by default and new useHotkeysRegistrations hooks ([#95](https://github.com/TanStack/hotkeys/pull/95))

### Patch Changes

- Updated dependencies [[`63bfa22`](https://github.com/TanStack/hotkeys/commit/63bfa229b98427fd1f603095fb3435d66ceeda09)]:
  - @tanstack/hotkeys@0.7.0

## 0.8.4

### Patch Changes

- Updated dependencies [[`b04c88e`](https://github.com/TanStack/hotkeys/commit/b04c88ee0e07be3eef8dc2852868c0421efce26d)]:
  - @tanstack/hotkeys@0.6.4

### Changes in `@tanstack/hotkeys` 0.6.4

#### Patch Changes

- Add `@tanstack/lit-hotkeys` package with Lit reactive controllers and decorators for hotkeys, hotkey sequences, key hold, held keys, hotkey recording, and sequence recording. Also fix input element detection inside shadow DOMs in the core hotkeys package. ([#59](https://github.com/TanStack/hotkeys/pull/59))

## 0.8.3

### Patch Changes

- Updated dependencies [[`1999147`](https://github.com/TanStack/hotkeys/commit/1999147e6369896695975bf8042a2b178b15c366)]:
  - @tanstack/hotkeys@0.6.3

### Changes in `@tanstack/hotkeys` 0.6.3

#### Patch Changes

- Add `separatorToken` option to `formatForDisplay` to allow customizing the separator between keys ([#92](https://github.com/TanStack/hotkeys/pull/92))

## 0.8.2

### Patch Changes

- Updated dependencies [[`6939ac7`](https://github.com/TanStack/hotkeys/commit/6939ac7f91ce8b5ffe54cdc122171f277c837c92)]:
  - @tanstack/hotkeys@0.6.2

### Changes in `@tanstack/hotkeys` 0.6.2

#### Patch Changes

- fix: use `document.activeElement` instead of `event.target` for `ignoreInputs` option ([#89](https://github.com/TanStack/hotkeys/pull/89))

  Switched from checking `event.target` to checking `document.activeElement` when determining if hotkeys should be ignored in input elements. This more accurately reflects whether the user is currently typing in an input, and fixes issues with libraries that intercept and re-dispatch keyboard events.

## 0.8.1

### Patch Changes

- chore: upgrade tanstack store version ([`19a960f`](https://github.com/TanStack/hotkeys/commit/19a960fb07655db28b6ec967cba7f957ece66edb))

- Updated dependencies [[`19a960f`](https://github.com/TanStack/hotkeys/commit/19a960fb07655db28b6ec967cba7f957ece66edb)]:
  - @tanstack/hotkeys@0.6.1

## 0.8.0

### Minor Changes

- Refactor hotkey normalization and display formatting APIs in `@tanstack/hotkeys`, align framework packages and devtools, and update display-related constants. ([#85](https://github.com/TanStack/hotkeys/pull/85))

### Patch Changes

- Updated dependencies [[`74b474d`](https://github.com/TanStack/hotkeys/commit/74b474db6e44ad2d0a92f97898f5b145f00b9b93)]:
  - @tanstack/hotkeys@0.6.0

## 0.7.0

### Minor Changes

- Add plural sequence APIs (`useHotkeySequences`, `createHotkeySequences`, `createHotkeySequencesAttachment`, `injectHotkeySequences`) and align `enabled` across adapters: disabled registrations stay in the manager for devtools, only core dispatch is skipped, and toggling `enabled` updates handles via `setOptions` instead of churning unregister/register. ([#80](https://github.com/TanStack/hotkeys/pull/80))

## 0.6.0

### Minor Changes

- Align sequence recording with hotkey-prefixed public API: `HotkeySequenceRecorder`, framework hooks `useHotkeySequenceRecorder` / `createHotkeySequenceRecorder` / `injectHotkeySequenceRecorder`, and provider defaults under `hotkeySequenceRecorder`. ([#78](https://github.com/TanStack/hotkeys/pull/78))

### Patch Changes

- Updated dependencies [[`e04555e`](https://github.com/TanStack/hotkeys/commit/e04555e234bfed439f59c319cc9039a515770d72)]:
  - @tanstack/hotkeys@0.5.0

## 0.5.1

### Patch Changes

- fix: add jsdoc for combos in hotkey sequences ([`4e29eec`](https://github.com/TanStack/hotkeys/commit/4e29eec1eab57c7b2b59ccda84ce32dcb5f9fd8c))

- Updated dependencies [[`a3aa4f3`](https://github.com/TanStack/hotkeys/commit/a3aa4f351067303e792088590067879f639e5d30), [`4e29eec`](https://github.com/TanStack/hotkeys/commit/4e29eec1eab57c7b2b59ccda84ce32dcb5f9fd8c)]:
  - @tanstack/hotkeys@0.4.3

### Changes in `@tanstack/hotkeys` 0.4.3

#### Patch Changes

- Fix useHotkeySequence resets progress when modifier key is pressed before a key combo e.g. zA (Vim-like hotkeys) ([#74](https://github.com/TanStack/hotkeys/pull/74))

## 0.5.0

### Minor Changes

- feat: add `createHotkeys` primitive for registering multiple hotkeys in one call ([#75](https://github.com/TanStack/hotkeys/pull/75))

## 0.4.2

### Patch Changes

- Updated dependencies [[`ac2248c`](https://github.com/TanStack/hotkeys/commit/ac2248c0f5a74db8784fc729861250d75d370db2)]:
  - @tanstack/hotkeys@0.4.2

### Changes in `@tanstack/hotkeys` 0.4.2

#### Patch Changes

- Fix Alt+punctuation hotkeys not firing on macOS due to Option key character composition ([#64](https://github.com/TanStack/hotkeys/pull/64))

  On macOS, the Option (Alt) key acts as a character composer for punctuation keys (e.g., Option+- produces an en-dash '–'), causing `event.key` to differ from the expected character. Added an `event.code` fallback for punctuation keys (Minus, Equal, Slash, BracketLeft, BracketRight, Backslash, Comma, Period, Backquote, Semicolon), matching the existing fallback pattern for letter and digit keys.

## 0.4.1

### Patch Changes

- Updated dependencies [[`eaf8b84`](https://github.com/TanStack/hotkeys/commit/eaf8b849d198576c7299d34574c6907581cebfb6)]:
  - @tanstack/hotkeys@0.4.1

### Changes in `@tanstack/hotkeys` 0.4.1

#### Patch Changes

- fix: option+letter combos on mac layouts ([#61](https://github.com/TanStack/hotkeys/pull/61))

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

### Changes in `@tanstack/hotkeys` 0.3.3

#### Patch Changes

- fix: respect keyboard layout in event.code fallback for non-QWERTY layouts ([#53](https://github.com/TanStack/hotkeys/pull/53))

  The `matchesKeyboardEvent` function's `event.code` fallback now only activates when `event.key` is not a standard ASCII letter. Previously, the fallback would match based on physical key position even when `event.key` was a valid letter from a non-QWERTY layout (Dvorak, Colemak, AZERTY, etc.), causing hotkeys to trigger on wrong key presses.

## 0.3.2

### Patch Changes

- Updated dependencies [[`67decce`](https://github.com/TanStack/hotkeys/commit/67decced89ce5dc874c5559fefb46096e76e560b)]:
  - @tanstack/hotkeys@0.3.2

### Changes in `@tanstack/hotkeys` 0.3.2

#### Patch Changes

- fix(isInputElement): recognize contenteditable="plaintext-only" and inherited contenteditable ([#51](https://github.com/TanStack/hotkeys/pull/51))

## 0.3.1

### Patch Changes

- Updated dependencies [[`762cabf`](https://github.com/TanStack/hotkeys/commit/762cabfd6e765f6ced1efdacbbf296ead0a5a080)]:
  - @tanstack/hotkeys@0.3.1

### Changes in `@tanstack/hotkeys` 0.3.1

#### Patch Changes

- fix: handle dead keys in `matchesKeyboardEvent` ([#40](https://github.com/TanStack/hotkeys/pull/40))

  When `event.key` is `'Dead'` (length 4), the existing `event.code` fallback—gated behind `eventKey.length === 1`—was never reached, causing hotkeys to silently fail.

  This most commonly affects macOS, where `Option+letter` combinations like `Option+E`, `Option+I`, `Option+U`, and `Option+N` produce dead keys for accent composition. It also affects Windows and Linux users with international keyboard layouts (e.g., US-International, German, French) where certain key combinations produce dead keys.

  Added an early check: when `event.key` normalizes to `'Dead'`, immediately fall back to `event.code` to extract the physical key via the `Key*`/`Digit*` prefixes. Punctuation dead keys (e.g., `'` on US-International, where `event.code` is `'Quote'`) correctly return `false` since their codes don't match letter or digit patterns.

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

### Changes in `@tanstack/hotkeys` 0.1.3

#### Patch Changes

- fix: hotkeys not triggering on Brave browser when target is `document` or `window` ([#20](https://github.com/TanStack/hotkeys/pull/20))

  Hotkeys registered on `document` or `window` were not being triggered on Brave browser due to non-standard `event.currentTarget` behavior. Brave sets `currentTarget` to `document.documentElement` instead of `document` when a listener is attached to `document`, likely due to privacy/fingerprinting protections.

  Updated `#isEventForTarget` to accept both `document` and `document.documentElement` as valid `currentTarget` values for cross-browser compatibility.

## 0.1.2

### Patch Changes

- Updated dependencies [[`54f550f`](https://github.com/TanStack/hotkeys/commit/54f550f1d2e47084ea11411d465780ede19fbdfa)]:
  - @tanstack/hotkeys@0.1.2

### Changes in `@tanstack/hotkeys` 0.1.2

#### Patch Changes

- Fix SSR fallback issue in HotkeyManager.register() - return a no-op handle instead of creating a fake Document object when running in SSR environments ([#15](https://github.com/TanStack/hotkeys/pull/15))

## 0.1.1

### Patch Changes

- Updated dependencies [[`56d50ba`](https://github.com/TanStack/hotkeys/commit/56d50ba4595a7609b13a36376afdc46ba92fab29)]:
  - @tanstack/hotkeys@0.1.1

### Changes in `@tanstack/hotkeys` 0.1.1

#### Patch Changes

- fix detectPlatform SSR pass on WinterTC runtime with partial navigator implementation (e.g: Deno, Cloudflare workers) ([#14](https://github.com/TanStack/hotkeys/pull/14))

## 0.1.0

### Minor Changes

- Initial release of SolidJS adapter for TanStack Hotkeys
