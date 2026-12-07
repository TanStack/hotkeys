---
'@tanstack/hotkeys': minor
'@tanstack/react-hotkeys': minor
'@tanstack/preact-hotkeys': minor
'@tanstack/solid-hotkeys': minor
'@tanstack/vue-hotkeys': minor
'@tanstack/svelte-hotkeys': minor
'@tanstack/angular-hotkeys': minor
'@tanstack/lit-hotkeys': minor
'@tanstack/alpine-hotkeys': minor
'@tanstack/ember-hotkeys': minor
'@tanstack/octane-hotkeys': minor
---

Add `findAppHotkeyConflicts`, which checks every pair of app hotkeys for conflicts on Mac, Windows, and Linux. It follows the rules `setCustomHotkey` enforces: scopes that match or are `'global'`, and hotkeys that are equal or where one sequence starts with the other. It checks each platform's hotkey and its alternates. It reads no live registrations and needs no DOM, so one assertion in a unit test covers the whole declaration:

```ts
import { findAppHotkeyConflicts } from '@tanstack/react-hotkeys'

it('declares no conflicting hotkeys', () => {
  expect(findAppHotkeyConflicts(appHotkeys)).toEqual([])
})
```

Each conflict names the platform, the two ids, and the hotkey of each that collides. Pass `{ platforms }` to check fewer platforms. The new `HOTKEY_PLATFORMS` constant lists all three, for code that loops over platforms itself. Pass an `AppHotkeysStore`'s `appHotkeys` to include saved custom hotkeys. It also accepts any record of `{ hotkey, scope }` objects whose `hotkey` is typed as a hotkey. Every adapter re-exports it. A loop over `findConflicts` checked only the platform the tests ran on.
