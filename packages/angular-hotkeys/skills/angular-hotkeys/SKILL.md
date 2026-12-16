---
name: angular-hotkeys
description: >-
  For Angular features that respond to key presses or show keyboard shortcuts in the UI or ARIA attributes,
  including command palettes, shortcut hints on buttons, dialog controls,
  held keys, cheat sheets, shortcut settings, recording, conflicts, saved bindings,
  rebinding, and keydown or keyup listeners.
metadata:
  purpose: >-
    Angular bindings for TanStack Hotkeys: inject functions, signal-driven
    options, provideHotkeys scopes, and Angular-specific pitfalls to avoid.
  type: framework
  framework: angular
  library: '@tanstack/angular-hotkeys'
  library_version: '0.36.0'
sources:
  - src/injectHotkey.ts
  - src/injectHotkeys.ts
  - src/hotkeys-provider.ts
  - src/injectAppHotkeys.ts
  - src/injectHotkeyRecorder.ts
  - TanStack/hotkeys:docs/framework/angular/quick-start.md
  - TanStack/hotkeys:docs/framework/angular/guides/provide-hotkeys-and-scopes.md
requires: []
---

# TanStack Hotkeys in Angular

Use TanStack Angular Hotkeys for keyboard shortcuts and keydown or keyup handlers. If users can rebind shortcuts, read the active binding from the app catalog for both registration and labels.

## API discovery

Find the public export in `node_modules/@tanstack/angular-hotkeys/dist/index.d.ts`. Read the declaration with its JSDoc. For registration see `injectHotkey.d.ts`.

No provider is required for basic registration. State injectors return Angular signals.

- **Registration:** `injectHotkey`, `injectHotkeys` (accept functions that read signals), `defineHotkey` (type-checks standalone items for `injectHotkeys`).
- **Providers & context:** `provideHotkeys(options)` (`defaultOptions`, `scope`, `exclusive`, `enabled`, `suspendCharacterKeys` and `hotkeyHintMode` on app-level provider, `appHotkeys`), `injectHotkeysContext`, `injectDefaultHotkeysOptions`.
- **Labels:** `injectFormatForDisplay`, `injectFormatForAria`.
- **App catalog & recording:** `injectAppHotkeys`, `injectAppHotkeyList`, `injectCustomHotkeys`, `injectHotkeyRecorder`.
- **Live inspection & key state:** `injectHotkeyRegistrations`, `injectHotkeyScopesState`, `injectHotkeyHint`, `injectHotkeyHints` (every hint showing now, for a list of next keys), `injectKeyHold`, `injectKeyLockState` (use for Caps/Num/Scroll Lock instead of `injectKeyHold`), `injectHeldKeys`, `injectHeldKeyCodes`.
- **App-wide preferences:** `injectHotkeyHintMode` (`'off'`, `'matching'`, `'active'`, or `'all'`) and `injectSuspendCharacterKeys`. Each returns a writable signal.

Follow `HotkeyOptions` to `@tanstack/hotkeys/dist/hotkey-manager.d.ts` for `ignoreInputs`. With pnpm, resolve core from the adapter.

## Register and display keyboard shortcuts

Register in the constructor and inject the formatters in field initializers.

- String `injectHotkey('Mod+S', save)`
- Raw object (`RawHotkeyChord`) `injectHotkey({ key: 'S', mod: true }, save)`
- Platform override `injectHotkey({ default: 'Mod+Y', mac: 'Mod+Shift+Z' }, redo)`
- One action, two keys `injectHotkey({ default: 'Space', alternates: ['K'] }, togglePlay)`
- Multiple actions `injectHotkeys(definitions, commonOptions)`

Reuse the registered binding for the visible label and, when appropriate, `aria-keyshortcuts`.

```ts
import { Component, output } from '@angular/core'
import {
  injectFormatForAria,
  injectFormatForDisplay,
  injectHotkey,
  type HotkeyChord,
} from '@tanstack/angular-hotkeys'

@Component({
  selector: 'app-save-button',
  template: `<button
    type="button"
    (click)="save.emit()"
    [attr.aria-keyshortcuts]="formatForAria(binding)"
  >
    Save <kbd>{{ formatForDisplay(binding) }}</kbd>
  </button>`,
})
export class SaveButton {
  readonly save = output<void>()
  readonly binding: HotkeyChord = 'Mod+S'
  readonly formatForDisplay = injectFormatForDisplay()
  readonly formatForAria = injectFormatForAria()

  constructor() {
    injectHotkey(this.binding, () => this.save.emit())
  }
}
```

For separate keycaps, render each part of `formatForDisplay(binding, { parts: true })` in a `<kbd>`. Include `layoutMap` for physical keys if supplied.

## Keep defaults unless the shortcut needs an override

`Mod+K` works while typing. Keep native text undo and target Enter to the message field.

```ts no-check
injectHotkey('Mod+K', openCommands)
injectHotkey('Mod+Z', undo, { ignoreInputs: true })
injectHotkey('Enter', send, { target: this.messageRef })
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

## Dialog scopes in Angular

```ts
import { Component, InjectionToken, inject, output } from '@angular/core'
import { injectHotkey, provideHotkeys } from '@tanstack/angular-hotkeys'

let nextDialogId = 0
const DIALOG_SCOPE = new InjectionToken<string>('DIALOG_SCOPE')

@Component({
  selector: 'app-dialog',
  providers: [
    { provide: DIALOG_SCOPE, useFactory: () => `dialog-${++nextDialogId}` },
    provideHotkeys({ scope: () => inject(DIALOG_SCOPE), exclusive: true }),
  ],
  template: `<div role="dialog"><ng-content /></div>`,
})
export class DialogComponent {
  readonly closed = output()

  constructor() {
    injectHotkey('Escape', () => this.closed.emit())
  }
}
```

Component `providers` apply to the component itself. Use a per-instance `InjectionToken` so stacked dialog instances get distinct exclusive scopes.

## Injection contexts, signals and providers

- **Pass reactive options as a function.** `{ enabled: this.isDirty() }` reads once in the constructor and never updates. Use `() => ({ enabled: this.isDirty() })`.
- **Pass the `viewChild` signal as `target`, not its value.** `{ target: this.panel() }` evaluates to `undefined` in the constructor so the hotkey waits forever. Pass `{ target: this.panel }` or `() => ({ target: this.panel()?.nativeElement })`.
- **Call `inject*` inside an injection context.** `injectHotkey` throws in `ngOnInit` or event handlers. For runtime lists from signals, call `injectHotkeys(() => this.items().map(...))` in the constructor.
- **Wrap external `injectHotkeys` items in `defineHotkey`.** `injectHotkeys` checks inline definitions; wrap external items in `defineHotkey({ hotkey, callback, options })` so callback context and options stay type-checked.
- **Lazy component providers need an injection to activate.** Angular creates providers lazily; an exclusive `provideHotkeys` on a component that calls neither `injectHotkey` nor `injectFormatForDisplay()` never activates unless the constructor calls `injectHotkeysContext()`.
- **Put scoped `provideHotkeys` in component `providers`, not `Route.providers`.** By default the router keeps route environment injectors after navigation, leaving the scope active on later pages. (On Angular 22.2+, `withAutoCleanupInjectors()` destroys injectors when `shouldDestroyInjector` returns `true`, though stored routes still need `enabled` toggled on `(detach)`/`(attach)`.)
- **Use signals in root/route services.** Callbacks registered in a component mark that component for check (supporting OnPush and zoneless), while root or route services have no component to mark; mutate signals there instead of plain fields.
- **UI libraries that call `preventDefault()`.** With Angular Material, Angular CDK, `spartan/ui`, or `ng-zorro-antd`, set `provideHotkeys({ defaultOptions: { hotkey: { ignoreDefaultPrevented: true } } })`.
- **Tests and SSR platform.** Provide `platform: 'mac'` in test defaults, or `provideHotkeys({ defaultOptions: () => ({ platform: detectPlatform(inject(REQUEST)?.headers.get('user-agent')) }) })` for SSR.

## Devtools

- Devtools (Angular 21+) -> `hotkeysDevtoolsPlugin()` from `@tanstack/angular-hotkeys-devtools` with `provideTanStackDevtools`.
