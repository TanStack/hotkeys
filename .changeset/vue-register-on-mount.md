---
'@tanstack/vue-hotkeys': minor
---

Register `useHotkey` and `useHotkeys` hotkeys when the component mounts instead of during `setup`. A page that `<Suspense>` is still loading, such as the next page in a Nuxt navigation, no longer fires its hotkeys alongside the page on screen or logs a false "already registered" warning. Child components now register before their parents, as in the React adapter, so `useHotkeyRegistrations()` can list hotkeys in a different order. An error from an invalid registration, such as a duplicate with `conflictBehavior: 'error'`, now comes from the mounted hook.

Keep hotkeys and recorders created in a Pinia store, or another `effectScope` made outside the component, active while `<KeepAlive>` hides the component that first used the store. This doesn't cover the Vue 3.6 prereleases.
