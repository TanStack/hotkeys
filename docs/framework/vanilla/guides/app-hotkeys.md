---
title: App (Global) Hotkeys
id: app-hotkeys
description: Declare every hotkey on your page in one place with defineAppHotkeys so modules share typed bindings and cheat sheets list shortcuts that are not registered yet.
---

App (Global) Hotkeys are optional. Plain `manager.register` calls are all you need until you want a single source of truth for your app's shortcuts, an app-wide cheat sheet, or user-customizable bindings. A registration exists only while the code that owns it is running, so a cheat sheet built from registrations misses the shortcuts of views that have not opened yet, and has no central store to edit them.

App (Global) Hotkeys solve that by separating **declaration** from **handling**. Declare every shortcut's ID, default binding, and metadata once with `defineAppHotkeys`, publish that map at startup with `provideAppHotkeys`, and attach callbacks in the modules that own each action.

## Declare app hotkeys

Create a dedicated module for declarations without importing views or handlers, because this file loads with your app shell:

```ts
// app-hotkeys.ts
import { defineAppHotkeys } from '@tanstack/hotkeys'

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

declare module '@tanstack/hotkeys' {
  interface Register {
    appHotkeys: typeof appHotkeys
  }
}
```

Augmenting the `Register` interface types `AppHotkeyId`, `CustomHotkeys`, and `RegisteredAppHotkeys` with your IDs, so a module that imports only those types still gets autocomplete and type checking. The store that `provideAppHotkeys` returns takes its types from the `appHotkeys` you pass it, with or without `Register`.

Each declaration accepts:

- **Stable IDs.** Object keys like `'doc.save'` are your storage contract. Keep them stable if you plan to persist user overrides.
- **Default binding (`hotkey`).** Pass a chord, a sequence, `null` (unassigned until the user sets one), or a [platform/alternates object](./hotkeys#platform-specific-hotkeys-and-alternates) such as `{ default: 'Mod+Y', mac: 'Mod+Shift+Z' }` or `{ default: 'Space', alternates: ['K'] }`.
- **Behavior options (`options`).** Accepts shared behavior options (`capture`, `conflictBehavior`, `eventType`, `ignoreInputs`, `preventDefault`, `stopPropagation`, plus `requireReset` for chords or `timeout` for sequences). Options mismatched to the default's kind are type errors. Pass runtime-specific options like `target` and `enabled` at the call site instead.
- **Scope (`scope`).** Names the [scope](./hotkey-manager#activate-a-scope) this hotkey fires in, such as `'editor'`. Declarations in different named scopes are allowed to share the same key.
- **Metadata (`meta`).** Accepts `name`, `description`, `group`, or any custom properties you added via [declaration merging](./hotkeys#extending-meta-with-custom-properties).

> [!NOTE]
> `defineAppHotkeys` declarations that include anything besides `hotkey`, such as `options`, `meta`, or `scope`, require TypeScript 6.0 or later.

## Provide app hotkeys

Publish your declarations once at startup with `provideAppHotkeys`, before any module registers an app hotkey:

```ts
// main.ts
import { provideAppHotkeys } from '@tanstack/hotkeys'
import { appHotkeys } from './app-hotkeys'

export const { store: appHotkeysStore } = provideAppHotkeys(appHotkeys)
```

`provideAppHotkeys` creates an `AppHotkeysStore` and publishes it on the hotkey manager, where devtools read it. The published store is `getHotkeyManager().appHotkeys.state`. `provideAppHotkeys` returns `{ store, dispose }`. Call it once at startup, since each call creates and publishes a new store. `dispose()` unpublishes the store if it is still the published one.

The store holds the effective app hotkeys, which are your declarations with the user's custom bindings applied:

| Member | Description |
| --- | --- |
| `appHotkeys` | Effective app hotkeys, keyed by ID |
| `get(id)` | The effective app hotkey for an ID, or `undefined` for an unknown ID |
| `getList(registrations)` | Every app hotkey with its live `status` and `isCustom` flag. See [List every app hotkey](./cheat-sheet-ui-helpers#list-every-app-hotkey). |
| `store` | The TanStack Store-compatible store behind it. Its state is `{ appHotkeys, customHotkeys }`. |

The store also edits custom bindings. See [Custom (User) Hotkeys](./custom-hotkeys).

## Register app hotkeys

`manager.register` does not accept an app hotkey. It takes a plain chord, sequence, or hotkey object, so you register the app hotkey's effective `hotkey` with options from `getAppHotkeyRegistrationOptions`. Those options are the declared `options`, `scope`, and `meta`, plus `appHotkeyId`, which links the registration to its app hotkey in cheat sheets and settings lists.

A user can rebind an app hotkey at any time, so the registration has to follow the store. The following helper registers an app hotkey, registers it again whenever its binding changes, and returns a function that removes it:

```ts
// register-app-hotkey.ts
import {
  getAppHotkeyRegistrationOptions,
  getHotkeyManager,
  resolveAppHotkey,
} from '@tanstack/hotkeys'
import type {
  AppHotkey,
  AppHotkeysStore,
  HotkeyCallback,
  HotkeyOptions,
  HotkeyRegistrationHandle,
} from '@tanstack/hotkeys'

export function registerAppHotkey(
  store: AppHotkeysStore,
  appHotkey: AppHotkey,
  callback: HotkeyCallback,
  options: HotkeyOptions = {},
): () => void {
  let current: AppHotkey | undefined
  let handle: HotkeyRegistrationHandle | undefined

  const sync = () => {
    // The store's version of the app hotkey, with the user's binding
    const next = resolveAppHotkey(appHotkey, store)
    if (next === current) return
    current = next
    handle?.unregister()
    const declared = getAppHotkeyRegistrationOptions(next)
    handle = next.hotkey
      ? getHotkeyManager().register(next.hotkey, callback, {
          ...declared,
          ...options,
          meta: options.meta
            ? { ...declared.meta, ...options.meta }
            : declared.meta,
        })
      : undefined // Unbound: register nothing until the user assigns a hotkey
  }

  sync()
  const subscription = store.store.subscribe(sync)
  return () => {
    subscription.unsubscribe()
    handle?.unregister()
  }
}
```

`resolveAppHotkey` returns the store's entry for the app hotkey's ID, or the declaration itself when the store does not declare it. The store keeps an entry's identity until its binding changes, so `next === current` skips the other store updates. The helper registers again even when the user turns a chord into a sequence, or a sequence into a chord.

Pass an entry from `appHotkeys` to the helper. It follows the user's binding even though the entry you import holds the declared default:

```ts
import { appHotkeys } from './app-hotkeys'
import { appHotkeysStore } from './main'
import { registerAppHotkey } from './register-app-hotkey'

let dirty = false

const removeHome = registerAppHotkey(
  appHotkeysStore,
  appHotkeys['nav.home'],
  () => navigateHome(),
)
const removeSave = registerAppHotkey(
  appHotkeysStore,
  appHotkeys['doc.save'],
  () => saveDocument(),
  { enabled: () => dirty },
)

// Later, when the editor goes away
removeHome()
removeSave()
```

- **Option merging:** declared `options` apply first, then call-site options override them. The helper's call-site options are the options shared by chords and sequences, because the user can change the binding's kind.
- **Call-site `meta`:** `meta` comes from the declaration by default. Passing `meta` at the call site merges over it for that registration only (for example, labeling a shared `list.focus-search` hotkey as `'Search tables'` on one view). Registration lists show the merged metadata, while `store.appHotkeys` and `getList` keep the declared metadata.

A registration made with `manager.register` alone keeps the binding it had when it registered. Rebinding the app hotkey in the store does not change it.

## List every app hotkey

Call `store.getList(registrations)` to render an app-wide cheat sheet or settings table. It returns every declared app hotkey in declaration order, including app hotkeys that nothing has registered yet, along with its live status (`'active'`, `'suspended'`, `'disabled'`, `'inactive'`, or `'unbound'`) and `isCustom` flag. See [List every app hotkey](./cheat-sheet-ui-helpers#list-every-app-hotkey).

## Let users customize shortcuts

Once your shortcuts are declared with `defineAppHotkeys`, you can let users rebind, unbind, reset, and persist their own overrides through the store. See [Custom (User) Hotkeys](./custom-hotkeys) for persistence, conflict checking, and a settings row.

## Split declarations across files

In larger apps, you can keep hotkey declarations alongside each feature and spread them into one root object:

```ts
// features/editor/hotkeys.ts
import { defineAppHotkeys } from '@tanstack/hotkeys'

export const editorHotkeys = defineAppHotkeys({
  'editor.format': { hotkey: 'Mod+Shift+F', meta: { name: 'Format document' } },
})
```

```ts
// app-hotkeys.ts
import { defineAppHotkeys } from '@tanstack/hotkeys'
import { editorHotkeys } from './features/editor/hotkeys'

export const appHotkeys = defineAppHotkeys({
  ...editorHotkeys,
  'palette.open': { hotkey: null, meta: { name: 'Command palette' } },
})
```

Each feature file still type-checks its own declarations, and spread entries keep their IDs and chord or sequence types. Pass only the combined object to `provideAppHotkeys` and `Register`, and keep IDs unique across files. A later spread overwrites an earlier key of the same name.

See the [`AppHotkeysStore` reference](../../../reference/classes/AppHotkeysStore.md) for every member of the store.
