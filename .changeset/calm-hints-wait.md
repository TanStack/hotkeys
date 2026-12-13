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

Show shortcut hints for sequences, and wait 250 ms before a hint appears.

A hint for a sequence such as `['G', 'I']` now shows after the user presses its first key and pauses, until the sequence's `timeout` ends. It needs no option and no modifier key.

Every hint now waits 250 ms, so a shortcut pressed at full speed shows none. Pass `delay` to change the wait, or `delay: 0` for the earlier timing:

```ts
const showHint = useHotkeyHint('Mod+S', { delay: 0 })
```

Set `delay`, `exact`, and `platform` for every hint with the provider's new `defaultOptions.hotkeyHint`. Hints also follow the provider's `defaultOptions.platform` now. Tests that hold a modifier and check for a hint right away need `delay: 0` or must advance timers past the delay.

New `useHotkeyHints()` returns every registration whose hint shows right now, such as to list the keys that can follow. The name follows each adapter's convention: `createHotkeyHints` in Solid and Alpine, `getHotkeyHints` in Svelte, `injectHotkeyHints` in Angular, and `HotkeyHintsController` in Lit.
