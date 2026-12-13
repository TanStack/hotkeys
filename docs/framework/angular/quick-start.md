---
title: Quick Start
id: quick-start
description: Add keyboard shortcuts to an Angular app with TanStack Hotkeys. Inject hotkeys, show them in your UI, and group them into scopes with providers.
---

This guide walks through adding keyboard shortcuts to an Angular app. If you have not installed `@tanstack/angular-hotkeys` yet, start with [Installation](../../installation).

## Register your first hotkey

You do not need a provider or global setup to start. Call `injectHotkey` inside the component that owns the action (in an injection context, such as a constructor or field initializer):

```ts
import { Component } from '@angular/core'
import { injectHotkey } from '@tanstack/angular-hotkeys'

@Component({
  selector: 'app-editor',
  template: `<textarea></textarea>`,
})
export class EditorComponent {
  constructor() {
    injectHotkey('Mod+S', () => this.saveDocument())
  }

  saveDocument() {
    // ...
  }
}
```

With no extra options, this single call handles the common edge cases for you. `Mod` resolves to Command on macOS and Control on Windows and Linux. Pressing `Mod+S` runs `saveDocument()`, blocks the browser's Save Page dialog, and still works while the user is typing inside the `<textarea>`. When `EditorComponent` is destroyed, the listener cleans itself up.

In zone.js apps, hotkeys listen outside the Angular zone so regular typing does not trigger change detection on every key. When a hotkey fires, its callback runs inside the zone and marks the component for check, working with `OnPush` and zoneless apps alike. An `async` callback marks the component again when its promise settles. A hotkey injected in a root service has no view to mark, so its callback should write signals that your views read.

See [Sensible Defaults](../../guides/sensible-defaults) for every built-in rule and how to change it.

## Register several hotkeys at once

When a component needs more than one shortcut, register them together with `injectHotkeys`:

```ts
import { Component } from '@angular/core'
import { injectHotkeys } from '@tanstack/angular-hotkeys'

@Component({
  selector: 'app-editor',
  template: `<textarea></textarea>`,
})
export class EditorComponent {
  constructor() {
    injectHotkeys([
      { hotkey: 'Mod+S', callback: () => this.save() },
      { hotkey: 'Mod+Enter', callback: () => this.publish() },
      { hotkey: 'Mod+D', callback: () => this.duplicate() },
    ])
  }
}
```

`injectHotkeys` also accepts a getter function that reads signals, so you can generate shortcuts from dynamic data whose length changes over time.

## Register a sequence

Pass an array of chords anywhere a hotkey is accepted to create a multi-step sequence, pressed one key after another:

```ts
injectHotkey(['G', 'G'], () => this.scrollToTop())
```

By default, the user has 1 second between steps. `injectHotkeys` accepts chords and sequences in the same array:

```ts
injectHotkeys([
  { hotkey: 'Mod+K', callback: () => this.openSearch() },
  { hotkey: ['G', 'H'], callback: () => this.goHome() },
  { hotkey: ['G', 'S'], callback: () => this.goToSettings() },
])
```

## Show shortcuts in your UI

Keep your UI labels in sync with your registered shortcuts by passing the same binding to `injectFormatForDisplay`:

```ts
import { Component } from '@angular/core'
import { injectFormatForDisplay, injectHotkey } from '@tanstack/angular-hotkeys'
import type { HotkeyChord } from '@tanstack/angular-hotkeys'

const saveHotkey: HotkeyChord = 'Mod+S'

@Component({
  selector: 'app-save-button',
  template: `
    <button (click)="save()">
      Save <kbd>{{ formatForDisplay(saveHotkey) }}</kbd>
    </button>
  `,
})
export class SaveButtonComponent {
  readonly saveHotkey = saveHotkey
  readonly formatForDisplay = injectFormatForDisplay()

  constructor() {
    injectHotkey(saveHotkey, () => this.save())
  }

  save() {
    // ...
  }
}
```

This renders `⌘ S` on macOS and `Ctrl+S` on Windows and Linux. Typing the constant as `HotkeyChord` catches typos and invalid modifier order at compile time. Use `Hotkey` if the binding can also be a sequence.

In server-rendered apps such as Angular SSR or Analog, pass the request's platform to `provideHotkeys` so server HTML matches the browser on the first paint. See [SSR & Hydration](./guides/ssr).

## Control when hotkeys run

Hotkeys follow component lifecycles. Put a shortcut inside the component it belongs to so it only exists while that UI is on screen:

```ts
import { Component, output, signal } from '@angular/core'
import { injectHotkey } from '@tanstack/angular-hotkeys'

@Component({
  selector: 'app-settings-dialog',
  template: `<div role="dialog">...</div>`,
})
export class SettingsDialogComponent {
  readonly closed = output()

  constructor() {
    // Active only while the dialog is open
    injectHotkey('Escape', () => this.closed.emit())
  }
}

@Component({
  selector: 'app-root',
  imports: [SettingsDialogComponent],
  template: `
    <button (click)="isOpen.set(true)">Settings</button>
    @if (isOpen()) {
      <app-settings-dialog (closed)="isOpen.set(false)" />
    }
  `,
})
export class AppComponent {
  readonly isOpen = signal(false)
}
```

When a component stays created but its shortcut should pause under certain conditions, pass `enabled` from an options getter so it tracks your signals:

```ts
injectHotkey('Mod+S', () => this.save(), () => ({
  enabled: this.hasUnsavedChanges(),
}))
```

### Limit a hotkey to one element

Hotkeys listen on `document` by default so they work regardless of focus. To limit a shortcut to a single region of the page, query the element with `viewChild` and pass that signal as `target`:

```ts
import { Component, ElementRef, viewChild } from '@angular/core'
import { injectHotkey } from '@tanstack/angular-hotkeys'

@Component({
  selector: 'app-panel',
  template: `<div #panel tabindex="0">...</div>`,
})
export class PanelComponent {
  private readonly panel = viewChild<ElementRef<HTMLDivElement>>('panel')

  constructor() {
    // Fires only while the panel or something inside it has focus
    injectHotkey('Escape', () => this.closePanel(), { target: this.panel })
  }
}
```

Because `viewChild` returns a signal, the hotkey registers automatically once the element renders. An element only receives keyboard events while it or a descendant has focus, so add `tabindex="0"` if the container is not natively focusable.

## Add providers and scopes (optional)

Everything above works without a provider. Add `provideHotkeys` when you want to change defaults across your app or group shortcuts into scopes.

To change default options globally, add `provideHotkeys` to your application config:

```ts
import { ApplicationConfig } from '@angular/core'
import { provideHotkeys } from '@tanstack/angular-hotkeys'

export const appConfig: ApplicationConfig = {
  providers: [
    provideHotkeys({ defaultOptions: { hotkey: { timeout: 1500 } } }),
  ],
}
```

To turn a group of shortcuts on and off together, add `provideHotkeys` with a `scope` to a component's `providers`. Adding `exclusive: true` suspends every other scope while that component exists, which keeps modals and confirmation dialogs from triggering background shortcuts:

```ts
import { Component, output } from '@angular/core'
import { injectHotkeys, provideHotkeys } from '@tanstack/angular-hotkeys'

@Component({
  selector: 'app-confirm-dialog',
  providers: [provideHotkeys({ scope: 'confirm-dialog', exclusive: true })],
  template: `<div role="dialog">...</div>`,
})
export class ConfirmDialogComponent {
  readonly confirmed = output()
  readonly cancelled = output()

  constructor() {
    injectHotkeys([
      { hotkey: 'Enter', callback: () => this.confirmed.emit() },
      { hotkey: 'Escape', callback: () => this.cancelled.emit() },
    ])
  }
}
```

While `ConfirmDialogComponent` is open, `Enter` and `Escape` belong exclusively to it, and background shortcuts resume automatically when it closes.

> [!NOTE]
> A component's `providers` apply to the component itself as well as its children, so `ConfirmDialogComponent` can inject its own scoped hotkeys directly.

See [provideHotkeys & Scopes](./guides/provide-hotkeys-and-scopes) for nested scope precedence and toggling scopes with `enabled`.

## Where to go next

Core guides:

- [Hotkeys](./guides/hotkeys): chords, options, dynamic lists, targets, platform overrides, and alternates
- [Sequences](./guides/sequences): multi-key shortcuts, timeouts, and overlapping prefixes
- [provideHotkeys & Scopes](./guides/provide-hotkeys-and-scopes): shared defaults and scoped shortcut groups
- [Choosing Valid Hotkeys](./guides/choosing-valid-hotkeys): why some strings are type errors and which keys browsers reserve

Sensible defaults:

- [Defaults Overview](../../guides/sensible-defaults): what works out of the box and how to override it
- [Inputs & Browser Behavior](../../guides/inputs-and-browser-defaults): text fields, native controls, and `preventDefault`
- [Key Matching & Layouts](../../guides/key-matching-and-layouts): `Mod`, exact modifiers, physical keys, and layout fallbacks

App Hotkeys & UI:

- [App (Global) Hotkeys](./guides/app-hotkeys): declare shortcuts in one place across routes
- [Custom (User) Hotkeys](./guides/custom-hotkeys): let users rebind, reset, and persist custom shortcuts
- [Hotkey Recording](./guides/custom-hotkey-recording): let users record custom shortcuts by pressing keys
- [Formatting & Display](./guides/formatting-display): platform labels, keycaps, RTL pages, and `aria-keyshortcuts`
- [Cheat Sheets & Command Palettes](./guides/cheat-sheet-ui-helpers): list shortcuts and trigger actions from a palette
- [Hotkey Hints](./guides/hotkey-hints): reveal shortcut badges while holding a modifier or partway through a sequence
- [Held Keys](./guides/held-key-state-helpers) & [Lock Keys](./guides/key-lock-state): track live key and lock state
- [Accessibility](./guides/accessibility): screen readers and WCAG 2.1.4 compliance

Advanced & Integration:

- [SSR & Hydration](./guides/ssr): server-render platform labels with Angular SSR and Analog
- [Keyboard Layouts](./guides/keyboard-layouts): type-check keys from international layouts
- [Testing](./guides/testing): reset singletons, pin platforms, and test lock keys
- [Hotkey Manager](./guides/hotkey-manager): register hotkeys and use core utilities outside Angular
- [UI Libraries & Overlays](../../guides/ui-libraries-and-overlays): coordinate with Angular CDK, Material, overlays, and editors
- [Devtools](../../devtools): inspect registered hotkeys, scopes, and held keys live
