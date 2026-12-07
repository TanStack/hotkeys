---
name: alpine-hotkeys
description: >-
  Use when adding or fixing keyboard shortcuts in an Alpine.js app with
  @tanstack/alpine-hotkeys: createHotkeysScope owners, the $hotkeys magic and
  hotkeysPlugin, x-hotkey directive, getter options, element targets with $refs,
  scopes activated from the hotkey manager, app hotkeys, recorders, and held
  keys, or replacing @keydown.window handlers.
metadata:
  purpose: >-
    Alpine bindings for TanStack Hotkeys: per-component owners, the $hotkeys
    magic, x-hotkey directive, getter options, manager-activated scopes, and
    Alpine-specific pitfalls to avoid.
  type: framework
  framework: alpine
  library: '@tanstack/alpine-hotkeys'
  library_version: '0.22.0'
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

Before starting, load `@tanstack/hotkeys#hotkeys-core` (`npx @tanstack/intent@latest load @tanstack/hotkeys#hotkeys-core`) for direct-usage guidance, defaults (`preventDefault`, `stopPropagation`, `ignoreInputs`), valid hotkey rules, scopes, and testing.

Prefer calling the Alpine owner methods or `x-hotkey` directly in each component for the best TypeScript inference and type safety. Import everything (including core helpers like `defineAppHotkeys`, `provideAppHotkeys`, `getHotkeyManager`, and `matchesKeyboardEvent`) from `@tanstack/alpine-hotkeys`.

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

Install `Alpine.plugin(hotkeysPlugin)` before `Alpine.start()` (otherwise it falls back to `window.Alpine` and throws if absent). It also registers the `$hotkeys` magic for markup-only components (`x-init="$hotkeys.createHotkey('Mod+S', () => save())"`), destroyed automatically with its element.

For static markup hotkeys, install `Alpine.plugin(hotkeyDirective)` and write `x-hotkey.mod.s="save()"` (lowercase modifiers, dashes for multi-word keys like `x-hotkey.arrow-up`, `x-hotkey.g.h` for sequences; `$event` is in scope).

## Alpine API

Top-level plugins and helpers:

- **Plugins:** `Alpine.plugin(hotkeysPlugin)` (registers Alpine + `$hotkeys` magic), `Alpine.plugin(hotkeyDirective)` (`x-hotkey`), `Alpine.plugin(hotkeyRecorderPlugin)` (`$hotkeyRecorder(options)` magic).
- **Owners & helpers:** `createHotkeysScope(defaults?)` (per-component owner with optional default options), `createHotkeyRecorder(owner, options)` (standalone recorder function, not an owner method), `defineHotkey` (type-checks standalone items for `createHotkeys`).
- **Scopes & app startup:** `getHotkeyManager().activateScope(scope, options?)` (returns release function), `provideAppHotkeys(appHotkeys, options?)` (call once at startup).

Owner methods (`this.hotkeys.*` or `$hotkeys.*`; read reactive state via `.value`, or `.hotkeys` for registrations):

- **Registration:** `createHotkey`, `createHotkeys`, `destroy`.
- **Display & layout:** `createFormatForDisplay`, `createFormatForAria`, `createKeyboardLayout` (prefer these owner methods over the deprecated plain `formatForDisplay`/`formatForAria` exports in components).
- **App catalog:** `createAppHotkeys`, `createAppHotkeyList`, `createCustomHotkeys`.
- **Live inspection & key state:** `createHotkeyRegistrations`, `createHotkeyScopesState`, `createHotkeyHint`, `createKeyHold`, `createKeyLockState` (use for Caps/Num/Scroll Lock instead of `createKeyHold`), `createHeldKeys`, `createHeldKeyCodes`.

## Alpine-specific pitfalls

- **Always call `destroy()` on `createHotkeysScope()` owners.** Owners are not tied to Alpine's lifecycle; create one per component inside the `Alpine.data` factory and call `this.hotkeys.destroy()` in `destroy()`.
- **`createHotkeysScope` is an owner, not a hotkey scope.** For a dialog, activate a real exclusive scope in `init()` (`release = getHotkeyManager().activateScope(name, { exclusive: true })`), pass `{ scope: name }` on the dialog's hotkeys, and call `release()` in `destroy()`. Give each open dialog a unique name.
- **Pass reactive options as a getter.** `{ enabled: this.dirty }` reads once; use `() => ({ enabled: this.dirty })`.
- **Wrap external `createHotkeys` items in `defineHotkey`.** `createHotkeys` checks inline definitions; wrap external items in `defineHotkey({ hotkey, callback, options })`.
- **Do not mix `$hotkeys` and your own owner for the same hotkey** (it registers twice).
- **Call `create*` in `init()` or `x-init`, never inside reactive expressions.** Calling `$hotkeys.createHeldKeys().value` inside `x-text` creates a new subscription on every evaluation.
- **Use `x-hotkey` with Livewire or `Alpine.morph`.** Morphing `x-init` re-runs it while `$hotkeys` keeps the previous registration until element removal; `x-hotkey` follows the attribute lifecycle cleanly.
- **Alpine CSP build.** `@alpinejs/csp` cannot parse arrow functions in markup; reference an `Alpine.data` method (`x-hotkey.mod.s="save"`). Calling `save()` requires `@alpinejs/csp` 3.15+, or use `init()`.
- **SSR:** load `@tanstack/alpine-hotkeys` only in the browser.

## Further references and API discovery

- App hotkeys, cheat sheets, command palettes, and user rebinding in Alpine -> load `@tanstack/hotkeys#app-hotkeys` and read [App hotkeys in Alpine](references/app-hotkeys.md).
- Exact signatures and option types -> `node_modules/@tanstack/alpine-hotkeys/dist/types.d.ts`.
- Guides -> `https://tanstack.com/hotkeys/latest/docs/framework/alpine/guides/<page>.md` (`hotkeys`, `app-hotkeys`, `choosing-valid-hotkeys`).
