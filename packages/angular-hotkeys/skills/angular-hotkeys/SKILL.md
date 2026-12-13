---
name: angular-hotkeys
description: >-
  Use when adding or fixing keyboard shortcuts in an Angular app with
  @tanstack/angular-hotkeys: injectHotkey and injectHotkeys in an injection
  context, signal-driven options, viewChild targets, provideHotkeys defaults
  and component scopes, app hotkey injectors, recorders, held-key and hint
  injectors, or replacing @HostListener keydown handlers.
metadata:
  purpose: >-
    Angular bindings for TanStack Hotkeys: inject functions, signal-driven
    options, provideHotkeys scopes, and Angular-specific pitfalls to avoid.
  type: framework
  framework: angular
  library: '@tanstack/angular-hotkeys'
  library_version: '0.35.0'
sources:
  - src/injectHotkey.ts
  - src/injectHotkeys.ts
  - src/hotkeys-provider.ts
  - src/injectAppHotkeys.ts
  - src/injectHotkeyRecorder.ts
  - TanStack/hotkeys:docs/framework/angular/quick-start.md
  - TanStack/hotkeys:docs/framework/angular/guides/provide-hotkeys-and-scopes.md
requires:
  - '@tanstack/hotkeys#hotkeys-core'
---

# TanStack Hotkeys in Angular

## API discovery

Find the public export in `node_modules/@tanstack/angular-hotkeys/dist/index.d.ts`. Read the declaration with its JSDoc. For registration see `injectHotkey.d.ts`.

No provider is required for basic registration. State injectors return Angular signals.

- **Registration:** `injectHotkey`, `injectHotkeys` (accept functions that read signals), `defineHotkey` (type-checks standalone items for `injectHotkeys`).
- **Providers & context:** `provideHotkeys(options)` (`defaultOptions`, `scope`, `exclusive`, `enabled`, `suspendCharacterKeys` on app-level provider, `appHotkeys`), `injectHotkeysContext`, `injectDefaultHotkeysOptions`.
- **Display & layout:** `injectFormatForDisplay`, `injectFormatForAria`, `injectKeyboardLayout` (prefer these over the deprecated plain `formatForDisplay`/`formatForAria` exports in injection contexts).
- **App catalog & recording:** `injectAppHotkeys`, `injectAppHotkeyList`, `injectCustomHotkeys`, `injectHotkeyRecorder`.
- **Live inspection & key state:** `injectHotkeyRegistrations`, `injectHotkeyScopesState`, `injectHotkeyHint`, `injectKeyHold`, `injectKeyLockState` (use for Caps/Num/Scroll Lock instead of `injectKeyHold`), `injectHeldKeys`, `injectHeldKeyCodes`.

Follow `HotkeyOptions` to `@tanstack/hotkeys/dist/hotkey-manager.d.ts` for `ignoreInputs`. With pnpm, resolve core from the adapter. For binding and focus rules load `@tanstack/hotkeys#hotkeys-core`.

## Shortcut registration

Prefer calling the `inject*` functions directly in the component constructor or field initializers (instead of `@HostListener('document:keydown')` or `(keydown.control.s)` bindings). Import everything (including core helpers like `defineAppHotkeys` and `matchesKeyboardEvent`) from `@tanstack/angular-hotkeys`.

```ts
import { Component, ElementRef, signal, viewChild } from '@angular/core'
import { injectHotkey } from '@tanstack/angular-hotkeys'

@Component({
  selector: 'app-panel',
  template: `<div #panel tabindex="0" (input)="isDirty.set(true)">Panel</div>`,
})
export class PanelComponent {
  readonly isDirty = signal(false)
  private readonly panel = viewChild<ElementRef<HTMLDivElement>>('panel')

  constructor() {
    injectHotkey(
      'Mod+S',
      () => this.save(),
      () => ({ enabled: this.isDirty() }),
    )
    // A viewChild signal target registers once the element renders.
    injectHotkey('Escape', () => this.close(), { target: this.panel })
  }

  save() {}
  close() {}
}
```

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

## App hotkeys, guides and devtools

- App hotkeys, cheat sheets, command palettes, and user rebinding in Angular -> load `@tanstack/hotkeys#app-hotkeys` and read [App hotkeys in Angular](references/app-hotkeys.md).
- Guides -> `https://tanstack.com/hotkeys/latest/docs/framework/angular/guides/<page>.md` (`hotkeys`, `provide-hotkeys-and-scopes`, `app-hotkeys`, `choosing-valid-hotkeys`).
- Devtools (Angular 21+) -> `hotkeysDevtoolsPlugin()` from `@tanstack/angular-hotkeys-devtools` with `provideTanStackDevtools`.
