---
name: alpine-hotkeys
description: >-
  For Alpine features that respond to key presses or show keyboard shortcuts in the UI or ARIA attributes,
  including command palettes, shortcut hints on buttons, dialog controls,
  held keys, cheat sheets, shortcut settings, recording, conflicts, saved bindings,
  rebinding, and keydown or keyup listeners.
metadata:
  purpose: >-
    Alpine bindings for TanStack Hotkeys: per-component owners, the $hotkeys
    magic, x-hotkey directive, getter options, manager-activated scopes, and
    Alpine-specific pitfalls to avoid.
  type: framework
  framework: alpine
  library: '@tanstack/alpine-hotkeys'
  library_version: '0.26.0'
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
requires: []
---

# TanStack Hotkeys in Alpine

Use TanStack Alpine Hotkeys for keyboard shortcuts and keydown or keyup handlers. If users can rebind shortcuts, read the active binding from the app catalog for both registration and labels.

## API discovery

Find the public export in `node_modules/@tanstack/alpine-hotkeys/dist/index.d.ts`. Read the declaration with its JSDoc. For registration see `types.d.ts`.

Top-level plugins and helpers:

- **Plugins:** `Alpine.plugin(hotkeysPlugin)` (registers Alpine + `$hotkeys` magic), `Alpine.plugin(hotkeyDirective)` (`x-hotkey`), `Alpine.plugin(hotkeyRecorderPlugin)` (`$hotkeyRecorder(options)` magic).
- **Owners & helpers:** `createHotkeysScope(defaults?)` (per-component owner with optional default options), `createHotkeyRecorder(owner, options)` (standalone recorder function, not an owner method), `defineHotkey` (type-checks standalone items for `createHotkeys`).
- **Scopes & app startup:** `getHotkeyManager().activateScope(scope, options?)` (returns release function), `provideAppHotkeys(appHotkeys, options?)` (call once at startup).

Owner methods (`this.hotkeys.*` or `$hotkeys.*`; read reactive state via `.value`, or `.hotkeys` for registrations):

- **Registration:** `createHotkey`, `createHotkeys`, `destroy`.
- **Labels:** `createFormatForDisplay`, `createFormatForAria`.
- **App catalog:** `createAppHotkeys`, `createAppHotkeyList`, `createCustomHotkeys`.
- **Live inspection & key state:** `createHotkeyRegistrations`, `createHotkeyScopesState`, `createHotkeyHint`, `createHotkeyHints` (every hint showing now, for a list of next keys), `createKeyHold`, `createKeyLockState` (use for Caps/Num/Scroll Lock instead of `createKeyHold`), `createHeldKeys`, `createHeldKeyCodes`.
- **App-wide preferences:** `createHotkeyHintMode` (`'off'`, `'matching'`, `'active'`, or `'all'`) and `createSuspendCharacterKeys`. Assign `.value` to change one, and save it yourself.

Follow `HotkeyOptions` to `@tanstack/hotkeys/dist/hotkey-manager.d.ts` for `ignoreInputs`. With pnpm, resolve core from the adapter.

## Register and display keyboard shortcuts

Create one owner per Alpine component and destroy it when the component leaves the DOM.

- String `hotkeys.createHotkey('Mod+S', save)`
- Raw object (`RawHotkeyChord`) `hotkeys.createHotkey({ key: 'S', mod: true }, save)`
- Platform override `hotkeys.createHotkey({ default: 'Mod+Y', mac: 'Mod+Shift+Z' }, redo)`
- One action, two keys `hotkeys.createHotkey({ default: 'Space', alternates: ['K'] }, togglePlay)`
- Multiple actions `hotkeys.createHotkeys(definitions, commonOptions)`

Reuse the registered binding for the visible label and, when appropriate, `aria-keyshortcuts`.

```ts
import {
  createHotkeysScope,
  hotkeysPlugin,
  type HotkeyChord,
} from '@tanstack/alpine-hotkeys'
import Alpine from 'alpinejs'

Alpine.plugin(hotkeysPlugin)
const binding: HotkeyChord = 'Mod+S'

Alpine.data('saveButton', () => {
  const hotkeys = createHotkeysScope()
  return {
    binding,
    formatForDisplay: hotkeys.createFormatForDisplay(),
    formatForAria: hotkeys.createFormatForAria(),
    save() {
      this.$dispatch('save')
    },
    init() {
      hotkeys.createHotkey(binding, () => this.save())
    },
    destroy() {
      hotkeys.destroy()
    },
  }
})
```

```html
<button
  type="button"
  x-data="saveButton"
  @click="save()"
  :aria-keyshortcuts="formatForAria(binding)"
>
  Save <kbd x-text="formatForDisplay(binding)"></kbd>
</button>
```

For separate keycaps, render each part of `formatForDisplay(binding, { parts: true })` in a `<kbd>`. Include `layoutMap` for physical keys if supplied.

Install `Alpine.plugin(hotkeysPlugin)` before `Alpine.start()` (otherwise it falls back to `window.Alpine` and throws if absent). It also registers the `$hotkeys` magic for markup-only components (`x-init="$hotkeys.createHotkey('Mod+S', () => save())"`), destroyed automatically with its element.

For static markup hotkeys, install `Alpine.plugin(hotkeyDirective)` and write `x-hotkey.mod.s="save()"` (lowercase modifiers, dashes for multi-word keys like `x-hotkey.arrow-up`, `x-hotkey.g.h` for sequences; `$event` is in scope).

## Keep defaults unless the shortcut needs an override

`Mod+K` works while typing. Keep native text undo and target Enter to the message field.

```ts no-check
hotkeys.createHotkey('Mod+K', openCommands)
hotkeys.createHotkey('Mod+Z', undo, { ignoreInputs: true })
hotkeys.createHotkey('Enter', send, { target: this.$refs.message })
```

<!-- shared-guidance:start -->

Keep native typing and button activation. For focused controls, sequences and browser actions, read [Input handling and browser defaults](references/inputs-and-browser-defaults.md).

## Choosing and displaying shortcuts

Use `hotkey(...)` for reusable typed constants. Register sequences as arrays of steps. Overlapping prefixes can fire both actions. Validate user strings with `validateHotkey`.

- `Mod` means Command on macOS and Control elsewhere. Use `?` for Shift+/ and `Mod+?` for Mod+Shift+/. Both `Shift+/` and `Shift+?` are invalid. `Shift+A` follows the letter (`event.key`). Reserve `Shift+[KeyA]` for a required physical position (`event.code`). For layouts, reserved keys and alternates, read [Choosing valid hotkeys](references/choosing-hotkeys.md).
- For global character shortcuts, check whether users can disable or remap them. Flag missing WCAG 2.1.4 controls and suggest `suspendCharacterKeys` or remapping. Keep new settings UI within scope. For labels, keycaps and ARIA, read [Display and accessibility](references/display-and-accessibility.md).

## Activation and testing

- Keep a shortcut registered only while its action exists. Use `enabled` for temporary changes, `target` for focus and a scope to switch a group together. Named scopes can still handle Escape in unrelated ARIA dialogs. For nested dialogs, unique scopes and focus loss, read [Scopes and overlays](references/scopes-and-overlays.md).
- Chords repeat by default. Use `requireReset: true` for one toggle per press. For release events, platform checks and sequence timers, read [Testing hotkeys](references/testing.md).

## Command palettes, cheat sheets and rebinding

- Build a live palette from mounted registrations. For settings that include closed pages, use `defineAppHotkeys` with stable IDs and register the whole action object. See [Provider setup and examples](references/app-hotkeys.md).
- Replace saved overrides on each change so resets persist. For suspended commands, alternates and persistence, read [Catalogs and mounted commands](references/catalog.md).
- Forward the recorder context when checking and saving bindings. For validation, conflicts and retry, read [Recording a shortcut](references/recording.md).

<!-- shared-guidance:end -->

## Component ownership, cleanup and reactive options

- **Always call `destroy()` on `createHotkeysScope()` owners.** Owners are not tied to Alpine's lifecycle; create one per component inside the `Alpine.data` factory and call `this.hotkeys.destroy()` in `destroy()`.
- **`createHotkeysScope` is an owner, not a hotkey scope.** For a dialog, activate a real exclusive scope in `init()` (`release = getHotkeyManager().activateScope(name, { exclusive: true })`), pass `{ scope: name }` on the dialog's hotkeys, and call `release()` in `destroy()`. Give each open dialog a unique name.
- **Pass reactive options as a getter.** `{ enabled: this.dirty }` reads once; use `() => ({ enabled: this.dirty })`.
- **Wrap external `createHotkeys` items in `defineHotkey`.** `createHotkeys` checks inline definitions; wrap external items in `defineHotkey({ hotkey, callback, options })`.
- **Do not mix `$hotkeys` and your own owner for the same hotkey** (it registers twice).
- **Call `create*` in `init()` or `x-init`, never inside reactive expressions.** Calling `$hotkeys.createHeldKeys().value` inside `x-text` creates a new subscription on every evaluation.
- **Use `x-hotkey` with Livewire or `Alpine.morph`.** Morphing `x-init` re-runs it while `$hotkeys` keeps the previous registration until element removal; `x-hotkey` follows the attribute lifecycle cleanly.
- **Alpine CSP build.** `@alpinejs/csp` cannot parse arrow functions in markup; reference an `Alpine.data` method (`x-hotkey.mod.s="save"`). Calling `save()` requires `@alpinejs/csp` 3.15+, or use `init()`.
- **SSR:** load `@tanstack/alpine-hotkeys` only in the browser.
