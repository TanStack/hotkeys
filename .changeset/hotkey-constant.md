---
'@tanstack/alpine-hotkeys': minor
'@tanstack/angular-hotkeys': minor
'@tanstack/ember-hotkeys': minor
'@tanstack/hotkeys': minor
'@tanstack/lit-hotkeys': patch
'@tanstack/octane-hotkeys': minor
'@tanstack/preact-hotkeys': minor
'@tanstack/react-hotkeys': minor
'@tanstack/solid-hotkeys': minor
'@tanstack/svelte-hotkeys': minor
'@tanstack/vue-hotkeys': minor
---

Add `hotkey` to define a hotkey once as a constant.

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
