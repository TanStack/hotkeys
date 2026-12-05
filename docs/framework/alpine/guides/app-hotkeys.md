---
title: App Hotkeys and Custom Shortcuts in Alpine
id: app-hotkeys
description: Declare every hotkey in your Alpine app in one place, list them in cheat sheets, and let users change them and save their choices.
---

App hotkeys are optional. Plain `createHotkey` is enough until the app needs a cheat sheet for every hotkey or a screen where users change hotkeys. It registers a hotkey only while its component exists, so a cheat sheet built from live registrations misses hotkeys on pages that haven't rendered yet, and a settings screen has no single place to change them.

App hotkeys solve both. Declare every hotkey in one place, publish the declarations with `provideAppHotkeys`, and attach callbacks where the work happens. Users can then customize any hotkey, and the app decides how to save their choices.

A declaration holds a hotkey's id, default hotkey, metadata, and options. It never holds a callback. `createHotkey` and `createHotkeys` still attach the callbacks.

## Declare app hotkeys

Use `defineAppHotkeys` in a module that contains only declarations. Keep it free of components and handlers, because it loads with your app shell:

```ts
// app-hotkeys.ts
import { defineAppHotkeys } from '@tanstack/alpine-hotkeys'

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

declare module '@tanstack/alpine-hotkeys' {
  interface Register {
    appHotkeys: typeof appHotkeys
  }
}
```

- The object key is the app hotkey's id. Treat ids as a stable contract, because saved custom hotkeys use them as keys.
- `hotkey` is the default: a chord, a sequence, or `null` for an action without a default. An unbound app hotkey registers nothing until the user assigns one. To give each platform its own default, pass an object such as `{ default: 'Mod+Y', mac: 'Mod+Shift+Z' }`. See [Give each platform its own hotkey](./hotkeys#give-each-platform-its-own-hotkey). The object can also list [alternates](./hotkeys#add-more-hotkeys-for-one-action), such as `{ default: 'Space', alternates: ['K'] }`. Until the user sets a custom hotkey, the app hotkey's `hotkey` is the object, even where the entry for the platform is `null`, and `formatForDisplay` returns `''` where the platform has no hotkey. A custom hotkey is one chord or sequence that replaces the whole object, alternates included, so it applies on every platform. To find an unassigned action, read `status === 'unbound'` from the app hotkey list.
- `options` describe the hotkey itself: `capture`, `conflictBehavior`, `eventType`, `ignoreInputs`, `preventDefault`, `stopPropagation`, plus `requireReset` for a chord default or `timeout` for a sequence default. [Hotkey options](./hotkeys#hotkey-options) describes each one. Options that don't match the default's kind are type errors. Pass `target` and `enabled` where you register the hotkey.
- `scope` names the scope the hotkey fires in, such as `'editor'`. Hotkeys outside the default `'global'` scope fire only while their scope is active. Alpine has no provider to activate scopes, so activate them on the hotkey manager. See [Activate a scope](./hotkey-manager#activate-a-scope). App hotkeys in different scopes may share a hotkey.

The `Register` augmentation types `createAppHotkeys()`, the ids accepted by `createCustomHotkeys()`, and the `CustomHotkeys` type.

### Split declarations across files

A large app can declare its hotkeys next to the features that own them. Call `defineAppHotkeys` in each file, then spread the results into the one object you register:

```ts
// features/editor/hotkeys.ts
import { defineAppHotkeys } from '@tanstack/alpine-hotkeys'

export const editorHotkeys = defineAppHotkeys({
  'editor.format': { hotkey: 'Mod+Shift+F', meta: { name: 'Format document' } },
})
```

```ts
// app-hotkeys.ts
import { defineAppHotkeys } from '@tanstack/alpine-hotkeys'
import { editorHotkeys } from './features/editor/hotkeys'

export const appHotkeys = defineAppHotkeys({
  ...editorHotkeys,
  'palette.open': { hotkey: null, meta: { name: 'Command palette' } },
})
```

Each file's call checks its own declarations, so a mismatched option is a type error in that file. Spread-in entries keep their id and the kind of their default. Register and provide only the combined object, since a file's own object lists only that file's hotkeys. A later spread replaces an entry with the same id without an error, so keep ids unique across files.

## Provide app hotkeys

Publish the declarations with `provideAppHotkeys` before Alpine starts:

```ts
// main.ts, before Alpine.start()
import { provideAppHotkeys } from '@tanstack/alpine-hotkeys'
import { appHotkeys } from './app-hotkeys'

provideAppHotkeys(appHotkeys)
```

Alpine has no provider component. `provideAppHotkeys` creates the shared `AppHotkeysStore` and publishes it for every owner and for devtools. Call it once at startup. It returns `{ store, dispose }`.

## Register app hotkeys

Pass an app hotkey wherever you pass a hotkey. Read it from `createAppHotkeys().value` inside a getter, so the registration follows changes, or import it directly:

```ts
Alpine.data('editor', () => ({
  dirty: false,
  hotkeys: createHotkeysScope(),
  init() {
    const appHotkeys = this.hotkeys.createAppHotkeys()

    this.hotkeys.createHotkey(
      () => appHotkeys.value['doc.save'],
      () => this.save(),
      () => ({ enabled: this.dirty }),
    )
  },
  destroy() {
    this.hotkeys.destroy()
  },
}))
```

Both forms use the effective hotkey for that id, so a user's custom hotkey applies even to a direct import, such as `this.hotkeys.createHotkey(appHotkeys['doc.save'], save)`. Without `provideAppHotkeys`, the declared default is used.

The registration takes `meta` and `options` from the declaration. Options merge in this order: the owner's defaults, then declared options, then call-site options. `meta` comes from the declaration. Call-site `meta` adds to it for that registration only, such as a page-specific `name` for a shared hotkey: registration lists show the merged meta, and app hotkey lists keep the declared one. Call-site options are typed by the declared default's kind, so `timeout` is accepted for `nav.home` but not for `doc.save`.

When a component registers several hotkeys, pass app hotkeys to `createHotkeys` in the same field, and mix in plain hotkeys as needed:

```ts
this.hotkeys.createHotkeys(() => [
  { hotkey: appHotkeys.value['doc.save'], callback: () => this.save() },
  { hotkey: appHotkeys.value['nav.home'], callback: () => this.goHome() },
  { hotkey: 'Escape', callback: () => this.close() },
])
```

When the user changes a hotkey, registered app hotkeys move to the new hotkey immediately, even if it changes from a chord to a sequence.

## List app hotkeys

`createAppHotkeyList` returns every app hotkey, with its current hotkey and whether anything has registered it. Use it to build a cheat sheet that includes pages that haven't rendered. See [List every app hotkey](./cheat-sheet-ui-helpers#list-every-app-hotkey).

## Customize and persist hotkeys

TanStack Hotkeys does not store anything. Pass the user's saved custom hotkeys to `provideAppHotkeys` and save them when they change:

```ts
import { provideAppHotkeys } from '@tanstack/alpine-hotkeys'

provideAppHotkeys(appHotkeys, {
  customHotkeys: JSON.parse(localStorage.getItem('hotkeys') ?? '{}'),
  onCustomHotkeysChange: (custom) =>
    localStorage.setItem('hotkeys', JSON.stringify(custom)),
})
```

- `customHotkeys` holds only the hotkeys that differ from the declared defaults, keyed by id. `null` means the user unbound that hotkey. Saving differences means users who never changed a hotkey get new defaults when the app changes them.
- `onCustomHotkeysChange` receives the complete custom hotkeys after every change, ready to save. Storage can be anything: local storage, a server, or a user profile.

To apply saved data that loads later, such as from a server, call `store.setOptions({ customHotkeys })` on the store that `provideAppHotkeys` returns. The store treats the new value like this:

- **Changed values.** Replaces the current custom hotkeys without calling `onCustomHotkeysChange`, such as when async settings finish loading or the user switches accounts.
- **Deeply equal data.** Ignored, so in-memory edits stay intact even when the app parses `localStorage` again before each call.
- **`undefined`.** Leaves the current custom hotkeys unchanged, such as while async settings are still loading.
- **`null`.** Clears all custom hotkeys without calling `onCustomHotkeysChange` when it differs from the last non-`undefined` value passed in, which is useful on sign-out. If the last non-`undefined` value was already `null` and the user made in-memory edits, recreate the store with `provideAppHotkeys` (or pass `{}`) instead. Calling `resetCustomHotkeys()` triggers `onCustomHotkeysChange` and is intended for user-initiated resets.
- **Unknown ids or invalid hotkeys.** Ignored, so saved data that outlives the code that wrote it can't crash the app.

The [hotkey recorder](./custom-hotkey-recording) records `Mod` rather than platform-specific modifiers, so a hotkey saved on one platform works on others.

### Change hotkeys

`createCustomHotkeys` reads and changes the user's custom hotkeys. Pair it with a [recorder](./custom-hotkey-recording), so users press the hotkey they want:

```ts
import Alpine from 'alpinejs'
import { createHotkeyRecorder, createHotkeysScope } from '@tanstack/alpine-hotkeys'
import type { AppHotkeyId } from '@tanstack/alpine-hotkeys'

Alpine.data('shortcutRow', (id: AppHotkeyId) => {
  const hotkeys = createHotkeysScope()
  const formatForDisplay = hotkeys.createFormatForDisplay()
  const appHotkeys = hotkeys.createAppHotkeys()
  const custom = hotkeys.createCustomHotkeys()
  const recorder = createHotkeyRecorder(hotkeys, {
    maxSteps: Infinity,
    validate: (hotkey, context) => {
      const conflicts = custom.findConflicts(id, hotkey, context)
      return conflicts.length === 0 || `Used by ${conflicts[0]?.meta?.name}`
    },
    onRecord: (hotkey, context) => custom.setCustomHotkey(id, hotkey, context),
    onClear: () => custom.setCustomHotkey(id, null),
  })

  return {
    recorder,
    get name() {
      return appHotkeys.value[id].meta?.name
    },
    get label() {
      const { hotkey } = appHotkeys.value[id]
      return (hotkey && formatForDisplay(hotkey)) || 'Unassigned'
    },
    reset() {
      custom.resetCustomHotkey(id)
    },
    destroy() {
      hotkeys.destroy()
    },
  }
})
```

```html
<div x-data="shortcutRow('doc.save')">
  <span x-text="name"></span>: <span x-text="label"></span>
  <button @click="recorder.startRecording()">Change</button>
  <button @click="reset()">Reset</button>
</div>
```

Pass the recorder's `context` to `findConflicts` and `setCustomHotkey`. It holds the key press that made the recording, so the check also finds an app hotkey that is written differently but fires for the same press. On a US keyboard, `Shift+[Slash]`, recorded by code or saved by an earlier version, and a declared `?` are one key press, and only the key press shows that.

| Member | Description |
| --- | --- |
| `value` | The hotkeys that differ from the defaults |
| `setCustomHotkey(id, hotkey, context?)` | Sets a hotkey, or unbinds with `null`. Returns any conflicting app hotkeys, and changes nothing when there are any. Takes the recorder's `context`, as `findConflicts` does. |
| `findConflicts(id, hotkey, context?)` | App hotkeys that would collide if `id` used `hotkey`. With the recorder's `context`, also checks with the key press that recorded it. |
| `resetCustomHotkey(id)` | Restores one default |
| `resetCustomHotkeys()` | Restores every default |

Two app hotkeys conflict when their scopes match or either is in `'global'`, including app hotkeys with no declared scope, and their hotkeys collide: equal chords, or one sequence starts with the other, including a sequence whose first step equals a chord. Conflicts are checked across every declaration, whether or not it is registered.

Each app hotkey's `defaultHotkey` holds its declared default, and `isCustom` in `createAppHotkeyList` reports whether the effective hotkey differs from it.

`provideAppHotkeys` returns the `AppHotkeysStore` it creates. See the [`AppHotkeysStore` reference](../../../reference/classes/AppHotkeysStore.md) to use it directly.

See the [App Hotkeys example](../examples/app-hotkeys) for declaring, registering, running, listing, and changing app hotkeys on one page.
