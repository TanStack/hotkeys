---
name: lit-hotkeys
description: >-
  Use when adding or fixing keyboard shortcuts in Lit web components with
  @tanstack/lit-hotkeys: the @hotkey decorator, HotkeyController with an
  options function, element targets, scopes activated from the hotkey manager,
  app hotkey and recorder controllers, held-key controllers, or replacing
  keydown listeners in connectedCallback.
metadata:
  purpose: >-
    Lit bindings for TanStack Hotkeys: the decorator, reactive controllers,
    manager-activated scopes, and Lit-specific pitfalls to avoid.
  type: framework
  framework: lit
  library: '@tanstack/lit-hotkeys'
  library_version: '0.35.0'
sources:
  - src/decorators/hotkey.ts
  - src/controllers/hotkey.ts
  - src/controllers/app-hotkeys.ts
  - src/controllers/hotkey-recorder.ts
  - TanStack/hotkeys:docs/framework/lit/quick-start.md
  - TanStack/hotkeys:docs/framework/lit/guides/app-hotkeys.md
  - TanStack/hotkeys:docs/framework/lit/guides/custom-hotkeys.md
requires:
  - '@tanstack/hotkeys#hotkeys-core'
---

# TanStack Hotkeys in Lit

## API discovery

Find the public export in `node_modules/@tanstack/lit-hotkeys/dist/index.d.ts`. Read the declaration with its JSDoc. For registration see `controllers/hotkey.d.ts`. For decorators read `decorators/hotkey.d.ts`.

Lit has no provider component and no plural registration API. Every controller registers itself on `host` and exposes `dispose()`.

- **Registration:** `@hotkey(hotkey, options?)` (static class-level options), `new HotkeyController(host, hotkey, callback, options?)` (reactive options function).
- **Scopes & app startup:** `getHotkeyManager().activateScope(scope, options?)` (returns release function), `provideAppHotkeys(appHotkeys, options?)` (call once at startup).
- **Display & layout:** `FormatForDisplayController` (`.format`), `FormatForAriaController` (`.format`; bind with Lit's `ifDefined`), `KeyboardLayoutController` (`.value`). Prefer these controllers over the deprecated plain `formatForDisplay`/`formatForAria` exports inside elements.
- **App catalog & recording:** `AppHotkeysController` (`appHotkeys`, `list`, `customHotkeys`, `setCustomHotkey`, `resetCustomHotkey`, `findConflicts`), `HotkeyRecorderController`.
- **Live inspection & key state:** `HotkeyRegistrationsController` (`.hotkeys`), `HotkeyScopesStateController` (`.value`), `HotkeyHintController` (`.value`), `KeyHoldController` (`.value`; accepts getter for changing key), `KeyLockStateController` (`.value`; use for Caps/Num/Scroll Lock instead of `KeyHoldController`), `HeldKeysController` (`.value`), `HeldKeyCodesController` (`.value`).

Follow `HotkeyOptions` to `@tanstack/hotkeys/dist/hotkey-manager.d.ts` for `ignoreInputs`. With pnpm, resolve core from the adapter. For binding and focus rules load `@tanstack/hotkeys#hotkeys-core`.

## Shortcut registration

Prefer using `@hotkey` and the reactive controllers directly in each custom element. Import everything (including core helpers like `defineAppHotkeys`, `provideAppHotkeys`, `getHotkeyManager`, and `matchesKeyboardEvent`) from `@tanstack/lit-hotkeys`.

```ts no-check
import { HotkeyController, hotkey } from '@tanstack/lit-hotkeys'
import { LitElement, html } from 'lit'
import { customElement, state } from 'lit/decorators.js'

@customElement('my-editor')
export class MyEditor extends LitElement {
  @state() private dirty = false

  @hotkey('Mod+K')
  openSearch() {}

  private saveHotkey = new HotkeyController(
    this,
    'Mod+S',
    () => this.save(),
    () => ({ enabled: this.dirty }),
  )

  save() {}

  render() {
    return html`<textarea @input=${() => (this.dirty = true)}></textarea>`
  }
}
```

## Decorators, controller cleanup and element refs

- **Decorator options are fixed when the class is defined.** Use `new HotkeyController(this, ...)` with an options function whenever options depend on instance state or a `ref` target; the options function reruns after each host update.
- **`@hotkey` works with both standard and legacy decorators.** No tsconfig change is needed for `@hotkey`; match your project's decorator mode for Lit's own `@property`/`@state` (`accessor` fields with standard decorators, `"useDefineForClassFields": false` with `experimentalDecorators`).
- **Remove dynamic controllers with `controller.dispose()`, not `removeController`.** Lit's `removeController` does not call `hostDisconnected`, leaving hotkeys registered even after the host disconnects. Call `dispose()` on every removed controller.
- **Decorating a subclass override replaces the parent's hotkeys.** If `@hotkey` is placed on both a base method and a subclass override, only the subclass's hotkeys register for that method. Omit `@hotkey` on the override to keep the parent's.
- **Trigger a host update when a child renders a `ref` target.** A controller's options function reruns only on host updates, so store child-rendered targets in a reactive property or call `requestUpdate()` on the host.
- **Release every manager scope activation.** Activate a dialog's exclusive scope in `connectedCallback` (`this.release = getHotkeyManager().activateScope(name, { exclusive: true })`) with a unique per-instance name, and call `this.release()` in `disconnectedCallback`.
- **UI component libraries that call `preventDefault()`.** With Material Web, Spectrum Web Components, or FAST menus/selects, pass `ignoreDefaultPrevented: true` on each hotkey (Lit has no shared provider defaults; share an options object if needed).
- **Lit SSR platform.** Pass `() => ({ platform: this.platform })` to `FormatForDisplayController` and set `platform` from `detectPlatform(userAgent)`.

## App hotkeys and guides

- App hotkeys, cheat sheets, command palettes, and user rebinding in Lit -> load `@tanstack/hotkeys#app-hotkeys` and read [App hotkeys in Lit](references/app-hotkeys.md).
- Guides -> `https://tanstack.com/hotkeys/latest/docs/framework/lit/guides/<page>.md` (`hotkeys`, `app-hotkeys`, `choosing-valid-hotkeys`).
