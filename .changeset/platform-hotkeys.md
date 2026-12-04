---
'@tanstack/hotkeys': minor
'@tanstack/alpine-hotkeys': minor
'@tanstack/angular-hotkeys': minor
'@tanstack/ember-hotkeys': minor
'@tanstack/lit-hotkeys': minor
'@tanstack/octane-hotkeys': minor
'@tanstack/preact-hotkeys': minor
'@tanstack/react-hotkeys': minor
'@tanstack/solid-hotkeys': minor
'@tanstack/svelte-hotkeys': minor
'@tanstack/vue-hotkeys': minor
'@tanstack/hotkeys-devtools': minor
---

Register one hotkey with different keys per platform. Anywhere a hotkey is registered or formatted, pass an object keyed by platform in place of the chord or sequence, such as `useHotkey({ default: 'Mod+Y', mac: 'Mod+Shift+Z' }, redo)`. Name `mac`, `windows`, and `linux`, or give a `default` and name only the platforms that differ. `null` leaves a platform without a hotkey, as in `{ default: null, mac: 'Mod+,' }`. The entry is chosen by the same platform that resolves `Mod`, so a provider's `platform` applies. Every adapter's hotkey API, `HotkeyManager.register`, `formatForDisplay`, `formatForAria`, `matchesHeldModifiers`, and `defineAppHotkeys` accept the object. `resolvePlatformHotkey(hotkey, platform)` returns the entry for one platform.

An app hotkey declared this way keeps the object in `hotkey` and `defaultHotkey`, so `AppHotkey['hotkey']` is now `Hotkey | PlatformHotkeys<Hotkey> | null`. Code that passes it to a function that takes a chord or a sequence, such as `areHotkeysEqual`, resolves it first with `resolvePlatformHotkey`. A custom hotkey is still one chord or sequence. It replaces the whole object, and the saved format is unchanged.

`RegisterableHotkey` now includes the object. The new `RegisterableChordOrSequence` names a chord or a sequence alone, which is what `parseHotkey`, `normalizeHotkey`, `validateHotkey`, `areHotkeysEqual`, and `findHotkeyConflicts` take. A chord object such as `{ key: 'S', mod: true }` can no longer carry a `default`, `mac`, `windows`, or `linux` property. An object keyed by platform can't carry `key`, `code`, or a modifier.

A hotkey object with a key that no hotkey object has is now a type error in every adapter's hotkey function and in `HotkeyManager.register`, such as a misspelled platform in `{ default: 'Mod+Y', macos: 'Mod+J' }` or a misspelled modifier in `{ key: 'S', shfit: true }`. Both compiled before, and the extra key was ignored. Adapter authors get the same check with the new `KnownHotkey` type.

The devtools show a hotkey per platform. A row whose hotkey came from one has a `per platform` badge, and its details list the macOS, Windows, and Linux entries. App hotkeys resolve on the platform of their provider, not on the detected platform, and an app hotkey with no entry for that platform reads `No hotkey on Windows` in place of `Unassigned`. To support this, a registration view has `platformHotkeys`, the object it was registered with, and `AppHotkeysStore` has a `platform` getter.

Every adapter's hotkey function now has one signature for hotkeys and app hotkeys, in place of an overload for each. A type error is reported on the hotkey that caused it, such as the misspelled key or the object with an invalid chord, not on the call. `AdapterHotkeyInput` and `AdapterCallbackContextFor` in `@tanstack/hotkeys/adapter` are the types behind it, and each adapter's `OptionsFor` type no longer constrains its parameter.
