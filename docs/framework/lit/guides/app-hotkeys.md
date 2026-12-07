---
title: App (Global) Hotkeys in Lit
id: app-hotkeys
description: Declare every hotkey in your Lit app in one place with defineAppHotkeys so elements share typed bindings and cheat sheets list shortcuts across unmounted views.
---

App (Global) Hotkeys are optional. Plain `@hotkey` decorators and `HotkeyController` instances are all you need until you want a single source of truth for your app's shortcuts, an app-wide cheat sheet, or user-customizable bindings. Because element-level decorators and controllers only exist while their elements are connected, a cheat sheet built purely from active registrations misses shortcuts on unloaded views and has no central store to edit them.

App (Global) Hotkeys solve that by separating **declaration** from **handling**. Declare every shortcut's ID, default binding, and metadata once with `defineAppHotkeys`, publish that map at startup with `provideAppHotkeys`, and attach callbacks in the elements that own each action.

## Declare app hotkeys

Create a dedicated module for declarations without importing elements or handlers, because this file loads with your app shell:

```ts
// app-hotkeys.ts
import { defineAppHotkeys } from '@tanstack/lit-hotkeys'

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

declare module '@tanstack/lit-hotkeys' {
  interface Register {
    appHotkeys: typeof appHotkeys
  }
}
```

Augmenting the `Register` interface enables autocomplete and type checking across `AppHotkeysController`, `AppHotkeyId`, and `CustomHotkeys`.

Each declaration accepts:

- **Stable IDs.** Object keys like `'doc.save'` are your storage contract. Keep them stable if you plan to persist user overrides.
- **Default binding (`hotkey`).** Pass a chord, a sequence, `null` (unassigned until the user sets one), or a [platform/alternates object](./hotkeys#platform-specific-hotkeys-and-alternates) such as `{ default: 'Mod+Y', mac: 'Mod+Shift+Z' }` or `{ default: 'Space', alternates: ['K'] }`.
- **Behavior options (`options`).** Accepts shared behavior options (`capture`, `conflictBehavior`, `eventType`, `ignoreInputs`, `preventDefault`, `stopPropagation`, plus `requireReset` for chords or `timeout` for sequences). Options mismatched to the default's kind are type errors. Pass runtime-specific options like `target` and `enabled` at the call site instead.
- **Scope (`scope`).** Names the [scope](./hotkey-manager#activate-a-scope) this hotkey fires in, such as `'editor'`. Declarations in different named scopes are allowed to share the same key.
- **Metadata (`meta`).** Accepts `name`, `description`, `group`, or any custom properties you added via [declaration merging](./hotkeys#extending-meta-with-custom-properties).

> [!NOTE]
> `defineAppHotkeys` declarations that include anything besides `hotkey`, such as `options`, `meta`, or `scope`, require TypeScript 6.0 or later.

## Provide app hotkeys

Lit has no provider component. Publish your declarations once at startup with `provideAppHotkeys` before your elements render:

```ts
// main.ts
import { provideAppHotkeys } from '@tanstack/lit-hotkeys'
import { appHotkeys } from './app-hotkeys'

provideAppHotkeys(appHotkeys)
```

`provideAppHotkeys` creates the shared `AppHotkeysStore` and publishes it for `@hotkey`, `HotkeyController`, `AppHotkeysController`, `HotkeyHintController`, and devtools. Call it once at startup, since each call creates and publishes a new store. It returns `{ store, dispose }`.

## Register app hotkeys

Pass an entry from `appHotkeys` (or `AppHotkeysController.appHotkeys`) anywhere `@hotkey` or `HotkeyController` accepts a hotkey:

```ts
import { LitElement } from 'lit'
import { customElement, property } from 'lit/decorators.js'
import { HotkeyController, hotkey } from '@tanstack/lit-hotkeys'
import { appHotkeys } from './app-hotkeys'

@customElement('my-editor')
class MyEditor extends LitElement {
  @property({ type: Boolean }) dirty = false

  @hotkey(appHotkeys['nav.home'])
  goHome() {
    navigateHome()
  }

  private saveHotkey = new HotkeyController(
    this,
    appHotkeys['doc.save'],
    () => this.save(),
    () => ({ enabled: this.dirty }),
  )

  save() {
    saveDocument()
  }
}
```

Controllers and decorators look up the published store automatically, so even a direct import of `appHotkeys` follows the user's current custom binding and updates active registrations immediately whenever a shortcut is rebound, even when switching between a chord and a sequence. Without `provideAppHotkeys`, direct imports fall back to declared defaults, while `AppHotkeysController` requires `provideAppHotkeys` to have been called.

- **Option merging:** declared `options` apply first, then call-site options override them. Call-site options are typed by the declared default's kind (`timeout` is accepted for `nav.home`, while `requireReset` is accepted for `doc.save`).
- **Call-site `meta`:** `meta` comes from the declaration by default. Passing `meta` at the call site merges over it for that registration only (for example, labeling a shared `list.focus-search` hotkey as `'Search tables'` on one view). Registration lists show the merged metadata, while `AppHotkeysController.list` and settings keep the declared metadata.

## List every app hotkey

Read `AppHotkeysController.list` to render an app-wide cheat sheet or settings table. It returns every declared app hotkey in declaration order (even for views that have not connected yet), along with its live status (`'active'`, `'suspended'`, `'disabled'`, `'inactive'`, or `'unbound'`) and `isCustom` flag. See [List every app hotkey](./cheat-sheet-ui-helpers#list-every-app-hotkey).

## Let users customize shortcuts

Once your shortcuts are declared with `defineAppHotkeys`, you can let users rebind, unbind, reset, and persist their own overrides with `provideAppHotkeys` and `AppHotkeysController`. See [Custom (User) Hotkeys](./custom-hotkeys) for the full persistence, conflict-checking, and settings-screen guide.

## Split declarations across files

In larger apps, you can keep hotkey declarations alongside each feature and spread them into one root object:

```ts
// features/editor/hotkeys.ts
import { defineAppHotkeys } from '@tanstack/lit-hotkeys'

export const editorHotkeys = defineAppHotkeys({
  'editor.format': { hotkey: 'Mod+Shift+F', meta: { name: 'Format document' } },
})
```

```ts
// app-hotkeys.ts
import { defineAppHotkeys } from '@tanstack/lit-hotkeys'
import { editorHotkeys } from './features/editor/hotkeys'

export const appHotkeys = defineAppHotkeys({
  ...editorHotkeys,
  'palette.open': { hotkey: null, meta: { name: 'Command palette' } },
})
```

Each feature file still type-checks its own declarations, and spread entries keep their IDs and chord/sequence types. Register and pass only the combined object to `provideAppHotkeys` and `Register`, and keep IDs unique across files (a later spread overwrites an earlier key of the same name).

For imperative access outside Lit elements, use the `store` returned by `provideAppHotkeys` or see [`AppHotkeysStore`](../../../reference/classes/AppHotkeysStore.md). Try the [App Hotkeys example](../examples/app-hotkeys) for a complete single-page setup, and the [Kitchen Sink example](../examples/kitchen-sink) for app hotkeys spanning multiple views.
