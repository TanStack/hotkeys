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

`keyLabels` in `formatForDisplay` now labels modifiers too, so an app can localize them, for example `Strg` for Control on a German keyboard:

```ts
formatForDisplay('Mod+Shift+Z', {
  platform: 'windows',
  keyLabels: { Control: 'Strg', Shift: 'Umschalt' },
}) // 'Strg+Umschalt+Z'
```

Modifiers match by their canonical names, `Control`, `Shift`, `Alt`, and `Meta`. `Mod` takes the `Meta` label on macOS and the `Control` label elsewhere. A modifier label replaces the macOS symbol too, so pass different `keyLabels` per platform to keep `⌃` and `⇧` on macOS. Word labels on macOS join with a space unless you also pass `useSymbols: { modifiers: false }` or `separatorToken: '+'`. Before, `keyLabels` entries for modifiers were ignored. `aria-keyshortcuts` output is unchanged.
