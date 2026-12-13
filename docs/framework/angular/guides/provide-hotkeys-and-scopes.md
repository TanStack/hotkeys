---
title: provideHotkeys, Default Options, and Hotkey Scopes in Angular
id: provide-hotkeys-and-scopes
description: Use provideHotkeys in Angular to set default options for hotkeys and recorders, provide app hotkeys, and turn groups of hotkeys on and off with the dialogs, panels, and tabs they belong to.
redirect_from:
  - framework/angular/guides/hotkeys-provider-and-scopes
---

`provideHotkeys` is optional. Without one, every hotkey uses the built-in defaults and belongs to the `'global'` scope, staying active whenever its component exists.

Add `provideHotkeys` when you want to:

- Override default options for hotkeys or recorders across your app or a feature subtree
- Group shortcuts into **scopes** that turn on and off with dialogs, panels, or tabs
- Provide centralized [App (Global) Hotkeys](./app-hotkeys) and user overrides

## Set default options

Pass `defaultOptions` to configure defaults for everything below the provider:

```ts
import { ApplicationConfig } from '@angular/core'
import { provideHotkeys } from '@tanstack/angular-hotkeys'

export const appConfig: ApplicationConfig = {
  providers: [
    provideHotkeys({
      defaultOptions: {
        hotkey: { requireReset: true, timeout: 1500 },
        hotkeyRecorder: { idleTimeoutMs: 2000 },
      },
    }),
  ],
}
```

- **`hotkey`:** sets defaults for every `injectHotkey` and `injectHotkeys` below the provider (`requireReset` applies to chords, `timeout` applies to sequences). Call-site options always override provider defaults.
- **`hotkeyRecorder`:** sets defaults for every `injectHotkeyRecorder` below the provider.
- **`hotkeyHint`:** sets defaults, such as `delay`, for every `injectHotkeyHint` and `injectHotkeyHints` below the provider (see [Hotkey Hints](./hotkey-hints#change-the-delay)).
- **`formatForDisplay`:** sets defaults, such as `useSymbols`, `keyLabels`, or `alternatesSeparator`, for every label from `injectFormatForDisplay` below the provider (see [Formatting & Display](./formatting-display#customize-symbols-separators-and-key-labels)).
- **`keyboardLayout: false`:** stops display formatters from querying the browser's keyboard layout map (see [Formatting & Display](./formatting-display#label-physical-keys-for-the-users-keyboard)).

Nested `provideHotkeys` entries in a component's `providers` merge their `defaultOptions` on top of their parent's, so a feature subtree can customize one setting without replacing the root configuration.

## Group hotkeys into scopes

Real apps reuse keys all the time. `Escape` should close the active dialog instead of the sidebar behind it, and `Mod+S` inside a comment drawer should post the comment instead of saving the document. Rather than threading `enabled` signals through dozens of registrations, add a scoped `provideHotkeys` to the component's `providers`.

Every `injectHotkey` and `injectHotkeys` call inherits the `scope` of its nearest scoped provider (including the component's own `providers`). Registrations outside any scoped provider belong to `'global'`, which is always active:

```ts
import { Component } from '@angular/core'
import { injectHotkey, provideHotkeys } from '@tanstack/angular-hotkeys'

@Component({
  selector: 'app-editor',
  providers: [provideHotkeys({ scope: 'editor' })],
  template: `<div>...</div>`,
})
export class EditorComponent {
  constructor() {
    // Automatically belongs to the 'editor' scope
    injectHotkey('Mod+B', () => this.toggleBold())
  }
}
```

Keep these rules in mind:

- **Providers without `scope` inherit.** A nested provider that only sets `defaultOptions` stays in its parent's scope.
- **Scopes are identified by name.** Two live providers with `scope: 'editor'` share the `'editor'` scope, which remains active until both are destroyed. Give independent regions unique scope names so they toggle separately.
- **Angular creates providers lazily.** A scope activates when something under the provider first injects it (such as `injectHotkey` or `injectFormatForDisplay`). If a scoped component has no hotkeys or labels of its own, such as an exclusive loading overlay, call `injectHotkeysContext()` in its constructor to activate the scope immediately:

```ts
import { Component } from '@angular/core'
import { injectHotkeysContext, provideHotkeys } from '@tanstack/angular-hotkeys'

@Component({
  selector: 'app-loading-overlay',
  providers: [provideHotkeys({ scope: 'loading', exclusive: true })],
  template: `<div>Loading...</div>`,
})
export class LoadingOverlayComponent {
  constructor() {
    // Activates the scope so background shortcuts pause while this overlay exists
    injectHotkeysContext()
  }
}
```

### Scopes for a route's page

Put a page's scope in its component's `providers`, not in `Route.providers`. By default, the router keeps a route's injector alive after navigation, so a scope placed in `Route.providers` stays active on the next page (and an exclusive one would keep every other hotkey suspended):

```ts
// Don't: the 'edit' scope outlives the page
const routes: Routes = [
  {
    path: 'edit',
    component: EditPageComponent,
    providers: [provideHotkeys({ scope: 'edit', exclusive: true })],
  },
]

// Do: the scope ends when the page component is destroyed
@Component({
  selector: 'app-edit-page',
  providers: [provideHotkeys({ scope: 'edit', exclusive: true })],
  template: `...`,
})
export class EditPageComponent {
  constructor() {
    injectHotkey('Escape', () => this.cancel())
  }
}
```

If a scope must live in `Route.providers` on Angular 22.2+, add [`withAutoCleanupInjectors()`](https://angular.dev/api/router/withAutoCleanupInjectors) to `provideRouter` so route injectors destroy on navigation (custom `RouteReuseStrategy` implementations must also implement `shouldDestroyInjector` and `retrieveStoredRouteHandles()`).

## Scopes and targets

Scopes and [`target`](./hotkeys#hotkey-targets) both restrict when a hotkey fires, but they watch different signals:

| | Scope | Target |
| --- | --- | --- |
| Controls | Whether the hotkey is active | Which DOM events reach the hotkey |
| Driven by | Live and enabled providers | Keyboard focus location |
| Follows | Angular injector tree (including overlays) | DOM hierarchy |
| Configured via | `provideHotkeys({ scope })` or `scope` option | `target` option |
| Best for | Dialogs, panels, tabs, views | Focusable widgets (lists, code editors) |

You can combine both on the same shortcut:

```ts
@Component({
  selector: 'app-editor',
  providers: [provideHotkeys({ scope: 'editor' })],
  template: `<nav #outline tabindex="0">...</nav>`,
})
export class EditorComponent {
  private readonly outline = viewChild<ElementRef<HTMLElement>>('outline')

  constructor() {
    // Active anywhere while the 'editor' scope is active
    injectHotkey('Mod+B', () => this.toggleBold())

    // Active in 'editor' AND only while focus is inside the outline
    injectHotkey('Delete', () => this.deleteHeading(), { target: this.outline })
  }
}
```

## Nested scopes win

When two active scopes bind the same chord on the same target (or a sequence that completes in both), only the highest-precedence scope runs:

1. A nested scope beats its parent scopes.
2. Sibling scopes resolve by activation order, so the most recently activated scope wins.

```ts
@Component({
  selector: 'app-comment-box',
  providers: [provideHotkeys({ scope: 'comments' })],
  template: `<textarea></textarea>`,
})
export class CommentBoxComponent {
  constructor() {
    // Wins while live because 'comments' is nested inside 'document'
    injectHotkey('Mod+S', () => this.postComment())
  }
}

@Component({
  selector: 'app-document',
  providers: [provideHotkeys({ scope: 'document' })],
  imports: [CommentBoxComponent],
  template: `<app-comment-box />`,
})
export class DocumentViewComponent {
  constructor() {
    injectHotkey('Mod+S', () => this.saveDocument())
  }
}
```

When `CommentBoxComponent` is destroyed, `Mod+S` immediately returns to saving the document. Because registrations in different scopes do not collide, `conflictBehavior` never warns about them. Element-targeted hotkeys still fire before `document` hotkeys when focus is inside that element, as long as their scope is active.

## Turn a scope off with `enabled`

Pass `enabled` to pause a scope without destroying its component tree. This fits tabs, split views, and background panels that need to preserve DOM state.

`scope`, `exclusive`, and `enabled` accept getters that run in the providing component's injection context, so they can `inject()` that component and read its signals:

```ts
@Component({
  selector: 'app-folder',
  providers: [
    provideHotkeys({
      scope: () => inject(FolderComponent).name(),
      enabled: () => inject(FolderComponent).current(),
    }),
  ],
  template: `...`,
})
export class FolderComponent {
  readonly name = input.required<string>()
  readonly current = input(false)

  constructor() {
    // Only the active folder pane handles Alt+N
    injectHotkey('Alt+N', () => this.addItem())
  }
}
```

```html
@for (name of folders; track name) {
  <app-folder [name]="name" [current]="current() === name" />
}
```

`FolderComponent` does not need to wire `enabled` onto every shortcut. Disabling a provider cascades downward to every nested scope inside it (even if that provider sets no `scope` of its own, though `'global'` itself can never be disabled). Hotkeys in paused scopes stay visible in devtools and report `'suspended'` in [`injectAppHotkeyList`](./cheat-sheet-ui-helpers#list-every-app-hotkey).

### Pages kept alive by route reuse

A custom `RouteReuseStrategy` (or Ionic's page stack) detaches a page instead of destroying it, leaving its scope and hotkeys active. Give the page a scope and bind `enabled` to an `attached` signal updated via `<router-outlet>`'s `(attach)` and `(detach)` outputs (or Ionic's `ionViewWillEnter` and `ionViewWillLeave` hooks):

```ts
@Component({
  selector: 'app-inbox',
  providers: [
    provideHotkeys({
      scope: 'inbox',
      enabled: () => inject(InboxComponent).attached(),
    }),
  ],
  template: `...`,
})
export class InboxComponent {
  readonly attached = signal(true)

  constructor() {
    injectHotkey('C', () => this.compose())
  }
}

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  template: `
    <router-outlet
      (attach)="setAttached($event, true)"
      (detach)="setAttached($event, false)"
    />
  `,
})
export class AppComponent {
  setAttached(page: unknown, attached: boolean) {
    if (page instanceof InboxComponent) page.attached.set(attached)
  }
}
```

## Exclusive scopes

An `exclusive` scope suspends every other scope, including `'global'`, while active. Use it for modals, command palettes, and confirmation dialogs that should own the keyboard until dismissed:

```ts
@Component({
  selector: 'app-edit-dialog',
  providers: [provideHotkeys({ scope: 'edit-dialog', exclusive: true })],
  template: `<div role="dialog">...</div>`,
})
export class EditDialogComponent {
  constructor() {
    injectHotkeys([
      { hotkey: 'Escape', callback: () => this.close() },
      { hotkey: 'Mod+S', callback: () => this.saveAndClose() },
    ])
  }
}
```

While the dialog is open, `Mod+S` saves the dialog and background shortcuts pause. Because Angular dependency injection follows the injector tree rather than the DOM, dialog components rendered in an overlay keep their scope, and nested scopes inside the dialog keep working.

### Allow specific scopes alongside an exclusive one

Pass `exclusive: { allow: [...] }` to keep selected scopes active while an exclusive scope is open:

```ts
provideHotkeys({
  scope: 'edit-dialog',
  exclusive: { allow: ['global', 'command-palette'] },
})
```

Allowed scopes still follow normal precedence (for example, a command palette opened on top of the dialog gets `Escape` first) and only run if active. Getters may return a new `allow` array each time; providers compare it by value so an equal array does not reactivate the scope.

### Stacked exclusive scopes

If a second exclusive scope opens on top of the first (such as a confirmation dialog inside an edit dialog), the higher-precedence exclusive scope takes over and only its `allow` list applies. Give each exclusive dialog a distinct `scope` name, because activating the same exclusive scope twice logs a dev warning.

## Override the scope on one hotkey

Pass `scope` to an individual registration when one shortcut should break out of its surrounding provider:

```ts
// Stays in 'global' even when this component renders inside a feature scope
injectHotkey('Mod+K', () => this.openPalette(), { scope: 'global' })
```

A hotkey can name any scope, though it fires only while a `provideHotkeys` provider or `manager.activateScope` has that scope active.

## Provide App (Global) Hotkeys

Pass your declared [App (Global) Hotkeys](./app-hotkeys) along with any saved [Custom (User) Hotkeys](./custom-hotkeys) overrides and change handler to the root `provideHotkeys` in your application config:

```ts
import { ApplicationConfig } from '@angular/core'
import { provideHotkeys } from '@tanstack/angular-hotkeys'
import { appHotkeys } from './app-hotkeys'

export const appConfig: ApplicationConfig = {
  providers: [
    provideHotkeys({
      appHotkeys,
      customHotkeys: savedHotkeys,
      onCustomHotkeysChange: saveHotkeys,
    }),
  ],
}
```

Nested providers inherit `appHotkeys` and `customHotkeys` from above, so configure them once at the root.

### Scopes with App (Global) Hotkeys

An app hotkey declaration can specify a `scope`, which overrides the provider where it registers:

```ts
export const appHotkeys = defineAppHotkeys({
  'doc.save': { hotkey: 'Mod+S', meta: { name: 'Save' }, scope: 'document' },
  'comment.post': { hotkey: 'Mod+S', meta: { name: 'Post comment' }, scope: 'comments' },
  'palette.open': { hotkey: 'Mod+K', meta: { name: 'Command palette' }, scope: 'global' },
})
```

Declarations without a `scope` inherit the provider's scope when created. Because [app-wide conflict checks](./custom-hotkeys#app-wide-conflict-detection) (`findConflicts` and `setCustomHotkey`) allow different named scopes to share keys while treating `'global'` and unscoped declarations as conflicting with everything, declare `scope` on any app hotkeys meant to reuse the same key.

## Set app-wide preferences

These settings apply to the whole app, whichever provider sets them, so set them on your root `provideHotkeys`:

- **`suspendCharacterKeys`** pauses document-level single-key shortcuts (`K`, `['G', 'H']`) for users who turn them off. `onSuspendCharacterKeysChange` runs when `injectSuspendCharacterKeys` changes it. See [Accessibility](./accessibility#let-users-turn-off-character-key-shortcuts).
- **`hotkeyHintMode`** decides when hints show. `onHotkeyHintModeChange` runs when `injectHotkeyHintMode` changes it. See [Hotkey Hints](./hotkey-hints#always-show-hints-or-turn-them-off).

## Inspecting and managing scopes outside Angular

- Use the [Devtools](../../../devtools) to inspect active, suspended, allowed, and exclusive scopes live.
- Read live scope state inside Angular with `injectHotkeyScopesState` or activate scopes for non-Angular overlays with `manager.activateScope`. See [Activate a scope](./hotkey-manager#activate-a-scope).
- See the [Scopes example](../examples/scopes) for nested, `enabled`, and `exclusive` scopes working together.
