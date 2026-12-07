---
name: ember-hotkeys
description: >-
  Use when adding or fixing keyboard shortcuts in an Ember app with
  @tanstack/ember-hotkeys: the useHotkey and useHotkeys template helpers,
  onHotkey and onHotkeys element modifiers, createHotkeysScope defaults,
  scopes activated from the hotkey manager, app hotkeys, recorders, and held
  keys in strict-mode .gts components, or replacing keydown event listeners.
metadata:
  purpose: >-
    Ember bindings for TanStack Hotkeys: template helpers, element modifiers,
    owner-bound state readers, manager-activated scopes, and Ember-specific
    pitfalls to avoid.
  type: framework
  framework: ember
  library: '@tanstack/ember-hotkeys'
  library_version: '0.21.0'
sources:
  - src/useHotkey.ts
  - src/useHotkeys.ts
  - src/onHotkey.ts
  - src/onHotkeys.ts
  - src/createHotkeysScope.ts
  - src/useHotkeyRecorder.ts
  - src/useAppHotkeys.ts
  - TanStack/hotkeys:docs/framework/ember/quick-start.md
  - TanStack/hotkeys:docs/framework/ember/guides/app-hotkeys.md
  - TanStack/hotkeys:docs/framework/ember/guides/custom-hotkeys.md
requires:
  - '@tanstack/hotkeys#hotkeys-core'
---

# TanStack Hotkeys in Ember

Before starting, load `@tanstack/hotkeys#hotkeys-core` (`npx @tanstack/intent@latest load @tanstack/hotkeys#hotkeys-core`) for direct-usage guidance, defaults (`preventDefault`, `stopPropagation`, `ignoreInputs`), valid hotkey rules, scopes, and testing.

Requires Ember 4.12+ (examples use strict-mode `.gts` components). Prefer using the template helpers and modifiers directly in each component for the best TypeScript inference and type safety. Import everything (including core helpers like `defineAppHotkeys`, `provideAppHotkeys`, `getHotkeyManager`, and `matchesKeyboardEvent`) from `@tanstack/ember-hotkeys`.

```gts
import Component from '@glimmer/component'
import { tracked } from '@glimmer/tracking'
import { array } from '@ember/helper'
import { onHotkey, useHotkey } from '@tanstack/ember-hotkeys'

export default class Editor extends Component {
  @tracked dirty = false
  save = () => saveDocument()
  close = () => closePanel()
  scrollToTop = () => window.scrollTo({ top: 0 })

  <template>
    {{useHotkey "Mod+S" this.save enabled=this.dirty}}
    {{useHotkey (array "G" "G") this.scrollToTop}}
    <div tabindex="0" {{onHotkey "Escape" this.close}}>Panel</div>
  </template>
}
```

## Ember API

Helpers are template helpers, not plain JS functions. State readers take the component (`this`) as owner and expose `.value` (or `.hotkeys` for registrations).

- **Template helpers & element modifiers:** `{{useHotkey}}`, `{{useHotkeys}}` (document), `{{onHotkey}}`, `{{onHotkeys}}` (element-scoped modifiers), `defineHotkey` (type-checks standalone items for `useHotkeys`/`onHotkeys`).
- **Shared defaults & startup:** `createHotkeysScope(defaults?)` (returns default-configured `useHotkey`/`useHotkeys`/`onHotkey`/`onHotkeys`), `provideAppHotkeys(appHotkeys, options?)` (call before app boot), `getHotkeyManager().activateScope(scope, options?)` (returns release function).
- **Display & layout:** `useFormatForDisplay(scope?)`, `useFormatForAria(scope?)`, `useKeyboardLayout(this, scope?)` (prefer these over the deprecated plain `formatForDisplay`/`formatForAria` exports in components).
- **App catalog & recording:** `useAppHotkeys(this)`, `useAppHotkeyList(this)`, `useCustomHotkeys(this)`, `useHotkeyRecorder(this, options, scope?)` (standalone function, not on `createHotkeysScope`).
- **Live inspection & key state:** `useHotkeyRegistrations(this)` (`.hotkeys`), `useHotkeyScopesState(this)`, `useHotkeyHint(this, hotkey, options?)`, `useKeyHold(this, key)`, `useKeyLockState(this, key)` (use for Caps/Num/Scroll Lock instead of `useKeyHold`), `useHeldKeys(this)`, `useHeldKeyCodes(this)`.

## Ember-specific pitfalls

- **Bind callbacks with arrow-function fields or `@action`.** Helpers invoke callbacks without the component as `this`, so plain methods throw on keypress.
- **Build sequences in templates with `array`.** `{{useHotkey "G G" ...}}` registers a single key literally named `"G G"`; use `{{useHotkey (array "G" "G") ...}}`.
- **`createHotkeysScope` is not a hotkey scope.** It only shares default options for its helpers. For a dialog, call `const release = getHotkeyManager().activateScope(name, { exclusive: true })` in the constructor, register cleanup with `registerDestructor(this, release)`, and pass `scope=name` to the dialog's hotkeys. Use a unique name per open dialog.
- **Read dotted app hotkey IDs through class getters.** Glimmer templates cannot index IDs containing dots directly.
- **Wrap external `useHotkeys`/`onHotkeys` items in `defineHotkey`.** Call `defineHotkey({ hotkey, callback, options })` for items defined outside inline arrays.
- **UI libraries that call `preventDefault()`.** With `ember-headlessui` menus, pass `ignoreDefaultPrevented: true` via `createHotkeysScope({ hotkey: { ignoreDefaultPrevented: true } })`.
- **FastBoot SSR platform.** Pass `platform: detectPlatform(userAgent)` to `createHotkeysScope` from FastBoot's request header, then pass that scope to `useFormatForDisplay(this.hotkeys)`.

## Further references and API discovery

- App hotkeys, cheat sheets, command palettes, and user rebinding in Ember -> load `@tanstack/hotkeys#app-hotkeys` and read [App hotkeys in Ember](references/app-hotkeys.md).
- Exact signatures and option types -> `node_modules/@tanstack/ember-hotkeys/dist/*.d.ts` (state shapes in `types.d.ts`).
- Guides -> `https://tanstack.com/hotkeys/latest/docs/framework/ember/guides/<page>.md` (`hotkeys`, `app-hotkeys`, `choosing-valid-hotkeys`).
