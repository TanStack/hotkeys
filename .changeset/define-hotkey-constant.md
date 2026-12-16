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

Add `defineHotkey` to define a hotkey once as a constant, and rename the adapters' entry helper to `defineHotkeyEntry`.

`defineHotkey` checks a hotkey the way `useHotkey` checks its first argument and returns it unchanged, with its literal type. Use it instead of `as const satisfies PlatformHotkeys`:

```ts
export const SEARCH_HOTKEY = defineHotkey({
  default: 'Mod+K',
  alternates: ['/', { default: null, mac: 'Mod+Shift+F' }],
})

useHotkey(SEARCH_HOTKEY, () => openSearch())
```

A misspelled platform or modifier, an unknown key, and Shift with a symbol in a chord string are type errors. It doesn't accept `null`, `undefined`, or an app hotkey.

**Breaking:** the helper that checks a whole `useHotkeys` entry (`{ hotkey, callback, options }`) is now `defineHotkeyEntry`. Rename calls to `defineHotkey({ hotkey, callback })` to `defineHotkeyEntry({ hotkey, callback })`. Lit has no entry helper, so only gains `defineHotkey`.
