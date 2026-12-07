---
'@tanstack/hotkeys': minor
'@tanstack/react-hotkeys': minor
'@tanstack/preact-hotkeys': minor
'@tanstack/octane-hotkeys': minor
'@tanstack/solid-hotkeys': minor
'@tanstack/vue-hotkeys': minor
'@tanstack/svelte-hotkeys': minor
'@tanstack/angular-hotkeys': minor
'@tanstack/alpine-hotkeys': minor
'@tanstack/ember-hotkeys': minor
---

Add a `formatForDisplay` default option to every hotkeys provider and scope, so `useSymbols`, `keyLabels`, the separators, and `isolate` can be set once for every label instead of at each call:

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
