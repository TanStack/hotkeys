---
'@tanstack/octane-hotkeys': minor
---

Breaking: `useHotkeyRegistrations()` in `@tanstack/octane-hotkeys` returns the array of registrations, like the React and Preact hooks, instead of `{ hotkeys }`. Replace `const { hotkeys } = useHotkeyRegistrations()` with `const hotkeys = useHotkeyRegistrations()`, and `useHotkeyRegistrations().hotkeys` with `useHotkeyRegistrations()`.

Type the result as `Array<HotkeyRegistrationView>`. `HotkeyRegistrationsResult` still exports from core, with the `{ hotkeys }` shape.
