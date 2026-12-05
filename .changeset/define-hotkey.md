---
'@tanstack/hotkeys': minor
'@tanstack/alpine-hotkeys': minor
'@tanstack/angular-hotkeys': minor
'@tanstack/ember-hotkeys': minor
'@tanstack/octane-hotkeys': minor
'@tanstack/preact-hotkeys': minor
'@tanstack/react-hotkeys': minor
'@tanstack/solid-hotkeys': minor
'@tanstack/svelte-hotkeys': minor
'@tanstack/vue-hotkeys': minor
---

Check one hotkey for `useHotkeys` and the other plural APIs with the new `defineHotkey`, such as `defineHotkey({ hotkey: { default: 'Mod+Y', mac: 'Mod+Shift+Z' }, callback: redo, options: { requireReset: true } })`. It checks the definition as the adapter's single hotkey function checks its arguments, or in Ember by the kind of its hotkey, and returns it unchanged, so it goes in the same array as plain objects. A hotkey object held in a variable is checked, a key that no hotkey object has is a type error, and the callback context and the options follow the kind of the hotkey. Every adapter with a plural API exports it. `AdapterHotkeyDefinitionInput` in `@tanstack/hotkeys/adapter` is the type an adapter gives its parameter.
