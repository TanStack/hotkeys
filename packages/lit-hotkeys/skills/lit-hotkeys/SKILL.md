---
name: lit-hotkeys
description: >-
  For Lit features that respond to key presses or show keyboard shortcuts in the UI or ARIA attributes,
  including command palettes, shortcut hints on buttons, dialog controls,
  held keys, cheat sheets, shortcut settings, recording, conflicts, saved bindings,
  rebinding, and keydown or keyup listeners.
metadata:
  purpose: >-
    Lit bindings for TanStack Hotkeys: the decorator, reactive controllers,
    manager-activated scopes, and Lit-specific pitfalls to avoid.
  type: framework
  framework: lit
  library: '@tanstack/lit-hotkeys'
  library_version: '0.36.0'
sources:
  - src/decorators/hotkey.ts
  - src/controllers/hotkey.ts
  - src/controllers/app-hotkeys.ts
  - src/controllers/hotkey-recorder.ts
  - TanStack/hotkeys:docs/framework/lit/quick-start.md
  - TanStack/hotkeys:docs/framework/lit/guides/app-hotkeys.md
  - TanStack/hotkeys:docs/framework/lit/guides/custom-hotkeys.md
requires: []
---

# TanStack Hotkeys in Lit

Use TanStack Lit Hotkeys for keyboard shortcuts and keydown or keyup handlers. If users can rebind shortcuts, read the active binding from the app catalog for both registration and labels.

## API discovery

Find the public export in `node_modules/@tanstack/lit-hotkeys/dist/index.d.ts`. Read the declaration with its JSDoc. For registration see `controllers/hotkey.d.ts`. For decorators read `decorators/hotkey.d.ts`.

Lit has no provider component. Every controller registers itself on `host` and exposes `dispose()`.

- **Registration:** `@hotkey(hotkey, options?)` (static class-level options), `new HotkeyController(host, hotkey, callback, options?)` (reactive options function). `hotkey` from this package is the decorator. For the constant helper, import `hotkey` from `@tanstack/hotkeys` with core installed as a direct dependency.
- **Scopes & app startup:** `getHotkeyManager().activateScope(scope, options?)` (returns release function), `provideAppHotkeys(appHotkeys, options?)` (call once at startup).
- **Labels:** `FormatForDisplayController` (`.format`), `FormatForAriaController`.
- **App catalog & recording:** `AppHotkeysController` (`appHotkeys`, `list`, `customHotkeys`, `setCustomHotkey`, `resetCustomHotkey`, `findConflicts`), `HotkeyRecorderController`.
- **Live inspection & key state:** `HotkeyRegistrationsController` (`.hotkeys`), `HotkeyScopesStateController` (`.value`), `HotkeyHintController` (`.value`), `HotkeyHintsController` (`.hotkeys`: every hint showing now, for a list of next keys), `KeyHoldController` (`.value`; accepts getter for changing key), `KeyLockStateController` (`.value`; use for Caps/Num/Scroll Lock instead of `KeyHoldController`), `HeldKeysController` (`.value`), `HeldKeyCodesController` (`.value`).
- **App-wide preferences:** `HotkeyHintModeController` (`'off'`, `'matching'`, `'active'`, or `'all'`) and `SuspendCharacterKeysController`. Assign `.value` to change one, and save it yourself.

Follow `HotkeyOptions` to `@tanstack/hotkeys/dist/hotkey-manager.d.ts` for `ignoreInputs`. With pnpm, resolve core from the adapter.

## Register and display keyboard shortcuts

Create the controllers once per element.

- String `new HotkeyController(this, 'Mod+S', save)`
- Raw object (`RawHotkeyChord`) `new HotkeyController(this, { key: 'S', mod: true }, save)`
- Platform override `new HotkeyController(this, { default: 'Mod+Y', mac: 'Mod+Shift+Z' }, redo)`
- One action, two keys `new HotkeyController(this, { default: 'Space', alternates: ['K'] }, togglePlay)`
- For multiple actions, create one `HotkeyController` per binding. Lit has no plural API.

Reuse the registered binding for the visible label and, when appropriate, `aria-keyshortcuts`. Use `ifDefined` to omit an unavailable ARIA value.

```ts no-check
import {
  FormatForAriaController,
  FormatForDisplayController,
  HotkeyController,
  type HotkeyChord,
} from '@tanstack/lit-hotkeys'
import { LitElement, html } from 'lit'
import { ifDefined } from 'lit/directives/if-defined.js'

const binding: HotkeyChord = 'Mod+S'

export class SaveButton extends LitElement {
  private formatForDisplay = new FormatForDisplayController(this)
  private formatForAria = new FormatForAriaController(this)
  private save = () => this.dispatchEvent(new CustomEvent('save'))

  constructor() {
    super()
    new HotkeyController(this, binding, this.save)
  }

  render() {
    return html`<button
      type="button"
      @click=${this.save}
      aria-keyshortcuts=${ifDefined(this.formatForAria.format(binding))}
    >
      Save <kbd>${this.formatForDisplay.format(binding)}</kbd>
    </button>`
  }
}
```

For separate keycaps, render each part of `this.formatForDisplay.format(binding, { parts: true })` in a `<kbd>`. Include `layoutMap` for physical keys if supplied.

## Keep defaults unless the shortcut needs an override

`Mod+K` works while typing. Keep native text undo and target Enter to the message field.

```ts no-check
new HotkeyController(this, 'Mod+K', openCommands)
new HotkeyController(this, 'Mod+Z', undo, { ignoreInputs: true })
new HotkeyController(this, 'Enter', send, () => ({
  target: this.messageRef.value,
}))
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

## Decorators, controller cleanup and element refs

- **Decorator options are fixed when the class is defined.** Use `new HotkeyController(this, ...)` with an options function whenever options depend on instance state or a `ref` target; the options function reruns after each host update.
- **`@hotkey` works with both standard and legacy decorators.** No tsconfig change is needed for `@hotkey`; match your project's decorator mode for Lit's own `@property`/`@state` (`accessor` fields with standard decorators, `"useDefineForClassFields": false` with `experimentalDecorators`).
- **Remove dynamic controllers with `controller.dispose()`, not `removeController`.** Lit's `removeController` does not call `hostDisconnected`, leaving hotkeys registered even after the host disconnects. Call `dispose()` on every removed controller.
- **Decorating a subclass override replaces the parent's hotkeys.** If `@hotkey` is placed on both a base method and a subclass override, only the subclass's hotkeys register for that method. Omit `@hotkey` on the override to keep the parent's.
- **Trigger a host update when a child renders a `ref` target.** A controller's options function reruns only on host updates, so store child-rendered targets in a reactive property or call `requestUpdate()` on the host.
- **Release every manager scope activation.** Activate a dialog's exclusive scope in `connectedCallback` (`this.release = getHotkeyManager().activateScope(name, { exclusive: true })`) with a unique per-instance name, and call `this.release()` in `disconnectedCallback`.
- **UI component libraries that call `preventDefault()`.** With Material Web, Spectrum Web Components, or FAST menus/selects, pass `ignoreDefaultPrevented: true` on each hotkey (Lit has no shared provider defaults; share an options object if needed).
- **Lit SSR platform.** Pass `() => ({ platform: this.platform })` to `FormatForDisplayController` and set `platform` from `detectPlatform(userAgent)`.
