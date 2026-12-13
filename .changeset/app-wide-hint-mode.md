---
'@tanstack/alpine-hotkeys': minor
'@tanstack/angular-hotkeys': minor
'@tanstack/ember-hotkeys': minor
'@tanstack/hotkeys': minor
'@tanstack/lit-hotkeys': minor
'@tanstack/octane-hotkeys': minor
'@tanstack/preact-hotkeys': minor
'@tanstack/react-hotkeys': minor
'@tanstack/solid-hotkeys': minor
'@tanstack/svelte-hotkeys': minor
'@tanstack/vue-hotkeys': minor
---

Add an app-wide hint mode, and let components change the single-key shortcut setting.

The hint mode sets when hints show across the whole app:

- `'matching'` (default): while the user holds a modifier or is partway through a sequence
- `'active'`: at all times, for hotkeys that can fire now
- `'all'`: at all times, for every registered hotkey, including disabled ones and ones outside the active scope
- `'off'`: never

Read and change it with `useHotkeyHintMode()`, which returns `[mode, setMode]` in React, Preact, and Octane and the writable form that fits each other adapter. Outside components, call `setHotkeyHintMode()`. To save it with the user's preferences, pass `hotkeyHintMode` and `onHotkeyHintModeChange` to the provider.

Single-key shortcuts work the same way: read and change the setting with `useSuspendCharacterKeys()`, and save it with the provider's `suspendCharacterKeys` and the new `onSuspendCharacterKeysChange`.

Breaking: `getHotkeyManager().suspendCharacterKeys()`, which returned a function to resume, is now `getHotkeyManager().setSuspendCharacterKeys(suspended)`. Pass `true` to suspend and `false` to resume. The last change wins, so suspensions are no longer counted. The provider's `suspendCharacterKeys` prop still works, but a later change from a component or the setter now overrides it until the prop's value changes. A provider that passes `suspendCharacterKeys={false}` also overrides another provider's `true`, so leave the prop out of providers that don't set it.
