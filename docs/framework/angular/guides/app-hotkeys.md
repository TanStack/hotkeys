---
title: App (Global) Hotkeys in Angular
id: app-hotkeys
description: Declare every hotkey in your Angular app in one place with defineAppHotkeys so components share typed bindings and cheat sheets list shortcuts across unrendered routes.
---

App (Global) Hotkeys are optional. Plain `injectHotkey` calls are all you need until you want a single source of truth for your app's shortcuts, an app-wide cheat sheet, or user-customizable bindings. Because component-level registrations only exist while their components live, a cheat sheet built purely from active registrations misses shortcuts on unloaded routes and has no central store to edit them.

App (Global) Hotkeys solve that by separating **declaration** from **handling**. Declare every shortcut's ID, default binding, and metadata once with `defineAppHotkeys`, pass that map to `provideHotkeys`, and attach callbacks in the components that own each action.

## Declare app hotkeys

Create a dedicated module for declarations without importing components or handlers, because this file loads with your app shell:

```ts
// app-hotkeys.ts
import { defineAppHotkeys } from '@tanstack/angular-hotkeys'

export const appHotkeys = defineAppHotkeys({
  'doc.save': { hotkey: 'Mod+S', meta: { name: 'Save', group: 'Document' } },
  'doc.find': {
    hotkey: 'Mod+F',
    meta: { name: 'Find', group: 'Document' },
    scope: 'editor',
  },
  'nav.home': {
    hotkey: ['G', 'H'],
    meta: { name: 'Go home', group: 'Navigation' },
    options: { timeout: 800 },
  },
  'palette.open': { hotkey: null, meta: { name: 'Command palette' } },
})

declare module '@tanstack/angular-hotkeys' {
  interface Register {
    appHotkeys: typeof appHotkeys
  }
}
```

Augmenting the `Register` interface enables autocomplete and type checking across `injectAppHotkeys()`, `injectCustomHotkeys()`, and `CustomHotkeys`.

Each declaration accepts:

- **Stable IDs.** Object keys like `'doc.save'` are your storage contract. Keep them stable if you plan to persist user overrides.
- **Default binding (`hotkey`).** Pass a chord, a sequence, `null` (unassigned until the user sets one), or a [platform/alternates object](./hotkeys#platform-specific-hotkeys-and-alternates) such as `{ default: 'Mod+Y', mac: 'Mod+Shift+Z' }` or `{ default: 'Space', alternates: ['K'] }`.
- **Behavior options (`options`).** Accepts shared behavior options (`capture`, `conflictBehavior`, `eventType`, `ignoreInputs`, `preventDefault`, `stopPropagation`, plus `requireReset` for chords or `timeout` for sequences). Options mismatched to the default's kind are type errors. Pass runtime-specific options like `target` and `enabled` at the call site instead.
- **Scope (`scope`).** Overrides whichever provider scope the hotkey registers under. Declarations in different named scopes are allowed to share the same key.
- **Metadata (`meta`).** Accepts `name`, `description`, `group`, or any custom properties you added via [declaration merging](./hotkeys#extending-meta-with-custom-properties).

> [!NOTE]
> `defineAppHotkeys` declarations that include anything besides `hotkey`, such as `options`, `meta`, or `scope`, require TypeScript 6.0 or later.

## Provide app hotkeys

Pass your declarations to the root `provideHotkeys` in your application config:

```ts
import { ApplicationConfig } from '@angular/core'
import { provideHotkeys } from '@tanstack/angular-hotkeys'
import { appHotkeys } from './app-hotkeys'

export const appConfig: ApplicationConfig = {
  providers: [provideHotkeys({ appHotkeys })],
}
```

## Register app hotkeys

Pass an entry from `injectAppHotkeys()` (a signal) or a direct import of `appHotkeys` anywhere `injectHotkey` or `injectHotkeys` accepts a hotkey:

```ts
import { Component, signal } from '@angular/core'
import { injectAppHotkeys, injectHotkey } from '@tanstack/angular-hotkeys'

@Component({ selector: 'app-editor', template: `<textarea></textarea>` })
export class EditorComponent {
  readonly appHotkeys = injectAppHotkeys()
  readonly isDirty = signal(false)

  constructor() {
    injectHotkey(
      () => this.appHotkeys()['doc.save'],
      () => this.save(),
      () => ({ enabled: this.isDirty() }),
    )
  }
}
```

Inside `provideHotkeys`, both `injectAppHotkeys()` and direct imports (such as `injectHotkey(appHotkeys['doc.save'], () => this.save())`) resolve to the user's current custom binding (if any) and update active registrations immediately whenever a shortcut is rebound, even when switching between a chord and a sequence. Outside a provider, direct imports fall back to declared defaults, while `injectAppHotkeys()` requires `provideHotkeys` with `appHotkeys`.

You can mix app hotkeys with regular local hotkeys in `injectHotkeys`:

```ts
injectHotkeys(() => [
  { hotkey: this.appHotkeys()['doc.save'], callback: () => this.save() },
  { hotkey: this.appHotkeys()['nav.home'], callback: () => this.goHome() },
  { hotkey: 'Escape', callback: () => this.close() },
])
```

- **Option merging:** options merge in order from provider `defaultOptions`, then declared `options`, then call-site options.
- **Call-site `meta`:** `meta` comes from the declaration by default. Passing `meta` at the call site merges over it for that registration only (for example, labeling a shared `list.focus-search` hotkey as `'Search tables'` on one page). Registration lists show the merged metadata, while app hotkey lists and settings keep the declared metadata.

## List every app hotkey

Call `injectAppHotkeyList()` to render an app-wide cheat sheet or settings table. It returns a signal of every declared app hotkey in declaration order (even for routes that have not rendered yet), along with its live status (`'active'`, `'suspended'`, `'disabled'`, `'inactive'`, or `'unbound'`) and `isCustom` flag. See [List every app hotkey](./cheat-sheet-ui-helpers#list-every-app-hotkey).

## Let users customize shortcuts

Once your shortcuts are declared with `defineAppHotkeys`, you can let users rebind, unbind, reset, and persist their own overrides with `customHotkeys`, `onCustomHotkeysChange`, and `injectCustomHotkeys()`. See [Custom (User) Hotkeys](./custom-hotkeys) for the full persistence, conflict-checking, and settings-screen guide.

## Split declarations across files

In larger apps, you can keep hotkey declarations alongside each feature and spread them into one root object:

```ts
// features/editor/hotkeys.ts
import { defineAppHotkeys } from '@tanstack/angular-hotkeys'

export const editorHotkeys = defineAppHotkeys({
  'editor.format': { hotkey: 'Mod+Shift+F', meta: { name: 'Format document' } },
})
```

```ts
// app-hotkeys.ts
import { defineAppHotkeys } from '@tanstack/angular-hotkeys'
import { editorHotkeys } from './features/editor/hotkeys'

export const appHotkeys = defineAppHotkeys({
  ...editorHotkeys,
  'palette.open': { hotkey: null, meta: { name: 'Command palette' } },
})
```

Each feature file still type-checks its own declarations, and spread entries keep their IDs and chord/sequence types. Register and pass only the combined object to `provideHotkeys` and `Register`, and keep IDs unique across files (a later spread overwrites an earlier key of the same name).

For imperative access outside Angular components, see [`AppHotkeysStore`](../../../reference/classes/AppHotkeysStore.md). Try the [App Hotkeys example](../examples/app-hotkeys) for a complete single-page setup, and the [Kitchen Sink example](../examples/kitchen-sink) for app hotkeys spanning multiple routes.
