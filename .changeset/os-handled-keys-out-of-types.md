---
'@tanstack/hotkeys': minor
'@tanstack/alpine-hotkeys': minor
'@tanstack/angular-hotkeys': minor
'@tanstack/ember-hotkeys': minor
'@tanstack/lit-hotkeys': minor
'@tanstack/octane-hotkeys': minor
'@tanstack/preact-hotkeys': minor
'@tanstack/react-hotkeys': minor
'@tanstack/solid-hotkeys': minor
'@tanstack/svelte-hotkeys': minor
'@tanstack/vue-hotkeys': minor
---

Breaking: hotkey string types no longer accept keys that the operating system or the keyboard firmware handles before a page sees them:

- `PrintScreen` and `[PrintScreen]`. Desktops take it for screenshots, and Windows reports only its release, so a chord with it can't fire there.
- `Fn`, `FnLock`, `[Fn]`, and `[FnLock]`. The keyboard firmware handles them.
- `Super`, `Hyper`, `[Super]`, and `[Hyper]`. These are modifier keys, and browsers report the Super key as `Meta`.
- `Power`, `WakeUp`, `Eject`, and their codes, and `Standby` with its code, `[Sleep]`. The operating system handles them.

Only the types changed, and the bundle is unchanged. `NamedKey` is now written as two exported unions, `SharedNamedKey` and `LogicalOnlyNamedKey`, instead of being derived from internal arrays. A saved or untyped string such as `'PrintScreen'` still matches at runtime as before.
