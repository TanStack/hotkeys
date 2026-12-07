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

The adapter's display formatter, such as `useFormatForDisplay()`, applies these defaults. Options passed to a call win, and a call's `keyLabels` merge over the provider's key by key. Other options, including a `useSymbols` object, replace the provider's value. `alternatesSeparator` now also accepts `null`, which shows only the first hotkey, so one call can turn off a separator the provider sets. Nested providers merge their `formatForDisplay` defaults over their parent's the same way. In React, Preact, and Octane, the formatter keeps its identity while the defaults are equal, even when `defaultOptions` is an inline object. Lit has no provider, so its formatter is unchanged.
