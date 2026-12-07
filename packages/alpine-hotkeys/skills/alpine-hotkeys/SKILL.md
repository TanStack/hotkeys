---
name: alpine-hotkeys
description: >-
  Use when adding or fixing keyboard shortcuts in an Alpine.js app with
  @tanstack/alpine-hotkeys: createHotkeysScope owners, the $hotkeys magic and
  hotkeysPlugin, getter options, element targets with $refs, scopes activated
  from the hotkey manager, app hotkeys, recorders, and held keys, or replacing
  @keydown.window handlers.
metadata:
  purpose: >-
    Alpine bindings for TanStack Hotkeys: per-component owners, the $hotkeys
    magic, getter options, manager-activated scopes, and the Alpine-specific
    mistakes to avoid.
  type: framework
  framework: alpine
  library: '@tanstack/alpine-hotkeys'
  library_version: '0.4.0'
sources:
  - src/createHotkeysScope.ts
  - src/hotkeysPlugin.ts
  - src/createHotkeyRecorder.ts
  - src/hotkeyRecorderPlugin.ts
  - src/scope.ts
  - src/createHotkey.ts
  - src/createAppHotkeys.ts
  - TanStack/hotkeys:docs/framework/alpine/quick-start.md
  - TanStack/hotkeys:docs/framework/alpine/guides/app-hotkeys.md
  - TanStack/hotkeys:docs/framework/alpine/guides/custom-hotkeys.md
requires:
  - '@tanstack/hotkeys#hotkeys-core'
---

# TanStack Hotkeys in Alpine

Before starting, load the `@tanstack/hotkeys#hotkeys-core` skill (`npx @tanstack/intent@latest load @tanstack/hotkeys#hotkeys-core`).

```ts no-check
import { createHotkeysScope, hotkeysPlugin } from '@tanstack/alpine-hotkeys'
import Alpine from 'alpinejs'

Alpine.plugin(hotkeysPlugin) // before Alpine.start()

Alpine.data('panel', () => ({
  dirty: false,
  hotkeys: createHotkeysScope(),
  init() {
    this.hotkeys.createHotkey(
      'Mod+S',
      () => save(),
      () => ({ enabled: this.dirty }),
    )
    this.hotkeys.createHotkey(
      'Escape',
      () => closePanel(),
      () => ({ target: this.$refs.panel }),
    )
  },
  destroy() {
    this.hotkeys.destroy()
  },
}))
```

Install `Alpine.plugin(hotkeysPlugin)` before `Alpine.start()`. It gives the adapter the app's Alpine instance; without it, the adapter falls back to `window.Alpine` and throws when neither exists. The plugin also adds the `$hotkeys` magic for markup-only components, which is destroyed with its element: `x-init="$hotkeys.createHotkey('Mod+S', () => save())"`.

For a fixed hotkey in markup, import `hotkeyDirective` from `@tanstack/alpine-hotkeys`, install `Alpine.plugin(hotkeyDirective)`, and write `x-hotkey.mod.s="save()"`. Modifiers name the hotkey in lowercase, with dashes for multi-word keys (`x-hotkey.arrow-up`), and `x-hotkey.g.h` is a sequence. The expression gets `$event`. The directive uses the built-in options, and it lives as long as its attribute, so it follows Livewire and `Alpine.morph` updates.

## API

| API                                                 | What it's for                                                                                                                         |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `Alpine.plugin(hotkeysPlugin)`                      | Give the adapter the app's Alpine, and install the `$hotkeys` magic, an owner destroyed with its element.                             |
| `createHotkeysScope(defaults?)`                     | Create an owner for one `Alpine.data` component, with optional default options.                                                       |
| `createHotkeyRecorder(owner, options)`              | Record a chord or sequence the user presses, for a settings screen. The owner destroys it and supplies its `hotkeyRecorder` defaults. |
| `Alpine.plugin(hotkeyDirective)`                    | Install `x-hotkey`, which registers the hotkey its modifiers name while the attribute exists.                                         |
| `Alpine.plugin(hotkeyRecorderPlugin)`               | Install the `$hotkeyRecorder(options)` magic, which creates recorders destroyed with their element.                                   |
| `provideAppHotkeys(appHotkeys, options?)`           | Declare app hotkeys and load the user's custom hotkeys once at startup, since Alpine has no provider.                                 |
| `getHotkeyManager().activateScope(scope, options?)` | Turn on a scope, such as an exclusive one for a dialog; it returns the function that turns the scope off.                             |

Each owner has these methods. Read their state through `.value`, or `.hotkeys` for registrations.

| Method                                       | What it's for                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `createHotkey(hotkey, callback, options?)`   | Register one chord, sequence, or app hotkey until the owner is destroyed; options can be a getter.                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `createHotkeys(definitions, commonOptions?)` | Register several hotkeys, or a getter of a list built from data, in one call.                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `createFormatForDisplay()`                   | Get the function that formats a hotkey as a label, with the owner's default `platform` and the user's keyboard layout filled in. Set `formatForDisplay` in the owner's default options to apply options such as `useSymbols` or `keyLabels` to every label. Only Chromium browsers report a layout, so physical keys keep their US labels in Firefox and Safari. Use it for every label in a component: `const formatForDisplay = hotkeys.createFormatForDisplay()` once, then `formatForDisplay(hotkey)` in a getter or an `x-text` expression. |
| `createFormatForAria()`                      | Get the function that formats a hotkey for `aria-keyshortcuts`, with the owner's default `platform` and the user's keyboard layout filled in. Returns `undefined` for a multi-step sequence, no hotkey, or a hotkey that can't fire right now, such as a disabled or suspended one, so the attribute is omitted. Set `aria-keyshortcuts` on every control that has a shortcut, next to the visible label.                                                                                                                                        |
| `createAppHotkeys()`                         | Get the declared app hotkeys with the user's custom hotkeys applied.                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `createAppHotkeyList()`                      | List every app hotkey with its status, for a cheat sheet or settings screen.                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `createCustomHotkeys()`                      | Read, change, and reset the user's custom hotkeys, and check a new one for conflicts.                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `createHotkeyRegistrations()`                | List every registered hotkey with its options, `meta`, and `status` (whether it's enabled and in an active scope).                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `createHotkeyScopesState()`                  | Get the active scopes and the exclusive scope that owns the keyboard.                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `createHotkeyHint(hotkey, options?)`         | Get whether held modifiers should reveal a shortcut's hint. False unless a registration of the hotkey can fire: enabled, in an active scope, and with focus inside its element target.                                                                                                                                                                                                                                                                                                                                                           |
| `createKeyHold(key)`                         | Get whether one key is held. Letters match in any case; other names, such as `Shift`, are case-sensitive.                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `createKeyLockState(key)`                    | Read `.value`, whether `'CapsLock'`, `'NumLock'`, or `'ScrollLock'` is on: `true`, `false`, or `null` until a key press, click, or mouse move reports it. Resets to `null` when the window loses focus. Num Lock and Scroll Lock are always `null` on macOS and iOS. Use it for lock state, not `createKeyHold`, which is true only while the key is down.                                                                                                                                                                                       |
| `createHeldKeys()`                           | Get every key that's held right now.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `createHeldKeyCodes()`                       | Map each held key to its physical `event.code`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `destroy()`                                  | Release every hotkey, subscription, and recorder the owner created.                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |

The package also re-exports `@tanstack/hotkeys`, such as `matchesKeyboardEvent` and `defineAppHotkeys`. Its plain `formatForDisplay` export is deprecated: use the owner's `createFormatForDisplay()` in components. Outside a component, call the plain function and pass `platform`. The plain `formatForAria` export is deprecated the same way, in favor of the owner's `createFormatForAria()`.

## Pitfalls

- **Destroy each owner.** Owners aren't tied to Alpine's lifecycle, so without `this.hotkeys.destroy()` in `destroy()`, a removed component's hotkeys keep firing. Create one owner per component instance, inside the `Alpine.data` factory.
- **`createHotkeysScope` isn't a hotkey scope.** It only owns registrations and sets defaults. For a dialog, activate a real scope in `init()` with `release = getHotkeyManager().activateScope(name, { exclusive: true })`, pass `{ scope: name }` to the dialog's hotkeys, and call `release()` in `destroy()`. Give each open dialog its own name.
- **Pass options as a getter.** `{ enabled: this.dirty }` is read once. Use `() => ({ enabled: this.dirty })`.
- **Use either `$hotkeys` or your own owner for a hotkey, not both.** Otherwise it registers twice.
- **Use `x-hotkey` on pages that Livewire or `Alpine.morph` updates.** A morph that changes `x-init` runs it again, but `$hotkeys` keeps the old registration until its element is removed, so both hotkeys fire.
- **Alpine's CSP build can't parse arrow functions in markup.** Put the callback in an `Alpine.data` method and name it: `x-hotkey.mod.s="save"`. A call such as `save()` needs `@alpinejs/csp` 3.15 or newer, or use the `init()` pattern.
- **Call `create*` in `x-init` or `init()`, and read `.value` anywhere.** Calling `create*` inside a reactive expression such as `x-text="$hotkeys.createHeldKeys().value"` creates a new subscription on every evaluation.
- **Owners have no `createHotkeyRecorder` method** since v0.10.0. Call `createHotkeyRecorder(this.hotkeys, options)`, so apps that don't record don't ship the recorder.
- With server rendering, load the adapter only in the browser.

When declaring app hotkeys, building a cheat sheet, or letting users rebind shortcuts, load `@tanstack/hotkeys#app-hotkeys` and read [app hotkeys in Alpine](references/app-hotkeys.md).

## API discovery and docs

Signatures: `node_modules/@tanstack/alpine-hotkeys/dist/types.d.ts`. Guides: `https://tanstack.com/hotkeys/latest/docs/framework/alpine/guides/<page>.md`, such as `hotkeys` or `app-hotkeys`.
