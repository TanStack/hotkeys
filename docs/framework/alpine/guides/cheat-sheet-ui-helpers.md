---
title: Building a Keyboard Shortcut Cheat Sheet in Alpine
id: cheat-sheet-ui-helpers
description: Build a keyboard shortcut cheat sheet or help dialog in Alpine from the hotkeys your app registers or declares, so the list always matches the real hotkeys.
---

A cheat sheet lists the shortcuts users can press. Build it from the same hotkeys that handle the key presses, and it stays correct when a hotkey changes. The helpers in this guide are optional, and each works on its own, so use only the ones your UI needs.

TanStack Hotkeys gives you two lists to build from, both created on an owner from `createHotkeysScope`:

- `createHotkeyRegistrations` returns the hotkeys registered right now, in its `hotkeys` property. It works with plain `createHotkey` and `createHotkeys`, but it only knows about owners that exist.
- `createAppHotkeyList` returns every [app hotkey](./app-hotkeys) you declared, in its `value` property, including hotkeys on pages that haven't rendered, with the status of each.

Start with registrations. Switch to app hotkeys when the cheat sheet should list shortcuts from the whole app, or when users can change them. Label each hotkey with `createFormatForDisplay`, covered in [Formatting & Display](./formatting-display).

## Name your hotkeys

A cheat sheet needs a name for each hotkey. Pass one in `meta`, with an optional description and group:

```ts
this.hotkeys.createHotkeys([
  {
    hotkey: 'Mod+S',
    callback: () => save(),
    options: { meta: { name: 'Save', group: 'File' } },
  },
  {
    hotkey: 'Mod+Shift+S',
    callback: () => saveAs(),
    options: { meta: { name: 'Save as', group: 'File' } },
  },
  {
    hotkey: ['G', 'H'],
    callback: () => goHome(),
    options: { meta: { name: 'Go home', group: 'Navigation' } },
  },
])
```

`meta` doesn't change how a hotkey behaves. Devtools show it too.

`meta` is typed as `HotkeyMeta`. To add fields of your own, such as an icon, extend it with declaration merging:

```ts
declare module '@tanstack/alpine-hotkeys' {
  interface HotkeyMeta {
    icon?: string
  }
}
```

Write `meta` inline without memoizing it. TanStack Hotkeys compares its primitive fields (`string`, `number`, and `boolean`) to decide when cheat sheet lists re-render.

> [!NOTE]
> Don't edit a `meta` object you already passed. Non-primitive fields, such as arrays, nested objects, elements, or functions, update without re-rendering lists on their own. To show a changed one, also change a primitive field, such as `name` or a version key.

## List the hotkeys on screen

`createHotkeyRegistrations` returns every registered hotkey, and updates when hotkeys register, unregister, or change. Show the ones with a name:

```ts
import Alpine from 'alpinejs'
import { createHotkeysScope } from '@tanstack/alpine-hotkeys'

Alpine.data('shortcutList', () => {
  const hotkeys = createHotkeysScope()
  const formatForDisplay = hotkeys.createFormatForDisplay()
  const registrations = hotkeys.createHotkeyRegistrations()

  return {
    formatForDisplay,
    get named() {
      return registrations.hotkeys.filter(
        (reg) => reg.options.meta?.name && reg.status === 'active',
      )
    },
    destroy() {
      hotkeys.destroy()
    },
  }
})
```

```html
<dl x-data="shortcutList">
  <template x-for="reg in named" :key="reg.id">
    <div>
      <dt x-text="reg.options.meta.name"></dt>
      <dd><kbd x-text="formatForDisplay(reg.hotkey)"></kbd></dd>
    </div>
  </template>
</dl>
```

Filtering by name leaves out hotkeys you didn't mean to list, such as a dialog's `Escape`. Filtering by `status` leaves only the hotkeys that are on right now.

`status` is `'active'` when the hotkey is enabled and nothing suspends it, `'suspended'` when its [scope](./hotkey-manager#activate-a-scope) is inactive or suspended by an exclusive scope or it is a document-level character key shortcut while [character keys are suspended](./accessibility#turn-them-off), and `'disabled'` when `enabled` is `false`, or its getter returned `false` when the list last updated. `createHotkeyRegistrations` updates when scopes change, so the list stays current.

Each registration view has an `id`, the `hotkey`, a `status`, its `options` (including `meta`, `enabled`, and `scope`), its `target`, a `triggerCount`, and [`trigger()`](#run-hotkeys-from-a-command-palette). Narrow with `kind`: chord views add `parsedChord`, and sequence views add `parsedSequence` and `matchedStepCount`, the number of steps the user has pressed so far. [Show sequences in your UI](./sequences#show-sequences-in-your-ui) uses it to show which keys the user has pressed. A view registered with a [hotkey per platform](./hotkeys#give-each-platform-its-own-hotkey) has `platformHotkeys`, the object it came from, and `hotkey` is the entry for the platform. A hotkey with [alternates](./hotkeys#add-more-hotkeys-for-one-action) gives one entry for each hotkey that registers on the platform, and those entries share one `platformHotkeys` object. To show one row for the action, keep the first entry for each `platformHotkeys` object, after any filter of your own such as by `status`. That way an alternate that can still fire stands in for a first hotkey that is suspended. Every entry after the first that registered also has `isAlternate: true`.

A hotkey that several components register, such as one per list row, appears once for each registration.

Registrations exist only while their owners exist, so this list can't show shortcuts from other pages. To list those, declare them as app hotkeys.


## Run hotkeys from a command palette

Each entry has `trigger()`, which runs the registered callback without a key press, so a command palette can list the mounted hotkeys and run the one a user picks. The callback gets the same context as a key press, and a `keydown` event for the hotkey (a `keyup` for a hotkey registered with `eventType: 'keyup'`) that is never dispatched, so its `target` is `null`. Pass your own event, such as `trigger(event)`, to use that one instead.

`trigger()` checks only `enabled` and returns whether the callback ran. It runs a hotkey whose scope is suspended, because a palette usually owns the keyboard while it is open, and it doesn't apply `preventDefault` or `stopPropagation` to the event. It counts toward `triggerCount` and ends a sequence's attempt in progress.

Filter the palette's list with `status !== 'disabled'`, not `status === 'active'`: a palette that opens its own exclusive scope suspends the other hotkeys, and `trigger()` still runs them. A hotkey with an `enabled` getter shows the status from the list's last update, so the palette can hide a command whose getter has since turned true.

## List every app hotkey

`createAppHotkeyList` returns every app hotkey in declaration order, whether or not anything has registered it. Each item has the `appHotkey`, with its current `hotkey` and its `meta`, plus a `status` and `isCustom`, which is `true` when the user changed the hotkey:

```ts
Alpine.data('cheatSheet', () => {
  const hotkeys = createHotkeysScope()
  const formatForDisplay = hotkeys.createFormatForDisplay()
  const items = hotkeys.createAppHotkeyList()

  return {
    formatForDisplay,
    get items() {
      return items.value
    },
    destroy() {
      hotkeys.destroy()
    },
  }
})
```

```html
<ul x-data="cheatSheet">
  <template x-for="item in items" :key="item.appHotkey.id">
    <li :data-status="item.status">
      <span x-text="item.appHotkey.meta?.name"></span>:
      <span x-text="(item.appHotkey.hotkey && formatForDisplay(item.appHotkey.hotkey)) || 'Unassigned'"></span>
      <span x-show="item.isCustom">(custom)</span>
    </li>
  </template>
</ul>
```

| Status | Meaning |
| --- | --- |
| `'active'` | At least one registration reports `'active'` |
| `'suspended'` | Has an enabled registration, but none can fire: its scope is inactive, or character keys are suspended |
| `'disabled'` | Registered, but every registration has `enabled: false` |
| `'inactive'` | Has a hotkey, but nothing has registered it |
| `'unbound'` | No hotkey assigned, or none for the platform |

`createAppHotkeyList` needs app hotkeys published with `provideAppHotkeys`. An app hotkey that many components register appears once, and its `registrations` array holds each live registration.

To also list hotkeys that aren't app hotkeys, combine both lists. Registrations of app hotkeys have `options.appHotkeyId` set, so skip those:

```ts
get undeclared() {
  return registrations.hotkeys.filter(
    (reg) => reg.options.appHotkeyId === undefined && reg.options.meta?.name,
  )
},
```

## Group the list

Group rows by `meta.group`:

```ts
get groups() {
  const groups = [...new Set(items.value.map((item) => item.appHotkey.meta?.group))]
  return groups.map((group) => ({
    name: group ?? 'Other',
    items: items.value.filter((item) => item.appHotkey.meta?.group === group),
  }))
},
```

```html
<template x-for="group in groups" :key="group.name">
  <section>
    <h3 x-text="group.name"></h3>
    <ul>
      <template x-for="item in group.items" :key="item.appHotkey.id">
        <li>...</li>
      </template>
    </ul>
  </section>
</template>
```

To show keycaps, pass `parts: true` to the function from `createFormatForDisplay` and render each part in its own `<kbd>`. See [Render individual keycaps](./formatting-display#render-individual-keycaps).

On a page with `dir="rtl"`, set `dir="ltr"` on the `<kbd>` that holds a label, or on the element that wraps the keycaps, so the browser keeps the keys in order. See [Keep labels in order on right-to-left pages](./formatting-display#keep-labels-in-order-on-right-to-left-pages).

## Open the cheat sheet with a hotkey

Register a hotkey that opens the cheat sheet, and give the cheat sheet an exclusive scope. While it's open, the page's hotkeys pause, so a user who presses a shortcut while reading about it doesn't run it behind the dialog:

```ts
import Alpine from 'alpinejs'
import { createHotkeysScope, getHotkeyManager } from '@tanstack/alpine-hotkeys'

// Declared with defineAppHotkeys:
// 'help.shortcuts': { hotkey: 'Mod+/', meta: { name: 'Keyboard shortcuts', group: 'Help' } }

Alpine.data('app', () => ({
  isOpen: false,
  hotkeys: createHotkeysScope(),
  releaseScope: null as null | (() => void),
  init() {
    const appHotkeys = this.hotkeys.createAppHotkeys()

    this.hotkeys.createHotkey(
      () => appHotkeys.value['help.shortcuts'],
      () => this.open(),
    )
    this.hotkeys.createHotkeys(() => [
      { hotkey: 'Escape', callback: () => this.close() },
      // The page's registration pauses while the cheat sheet is open, so close from here
      { hotkey: appHotkeys.value['help.shortcuts'], callback: () => this.close() },
    ], { scope: 'cheat-sheet' })
  },
  open() {
    this.isOpen = true
    this.releaseScope = getHotkeyManager().activateScope('cheat-sheet', {
      exclusive: true,
    })
  },
  close() {
    this.isOpen = false
    this.releaseScope?.()
  },
  destroy() {
    this.releaseScope?.()
    this.hotkeys.destroy()
  },
}))
```

```html
<div x-data="app">
  <main>...</main>
  <div x-show="isOpen" role="dialog" aria-label="Keyboard shortcuts">
    <ul x-data="cheatSheet">...</ul>
  </div>
</div>
```

- The hotkey that opened the cheat sheet pauses with the rest of the page, so register it in the cheat sheet's scope too, as above, to close the cheat sheet with the same keys.
- `createAppHotkeyList` still lists every app hotkey. While the cheat sheet is open, the ones registered outside it report `'suspended'`, because they can't fire until it closes.
- To keep the page's hotkeys working while the cheat sheet is open, leave out `exclusive`. The cheat sheet's own hotkeys still win, because its scope activated most recently. See [Activate a scope](./hotkey-manager#activate-a-scope).

`?` is a common key for opening a cheat sheet. It's a single-key shortcut, so users need a way to turn it off or remap it. See [Single-key shortcuts need an off switch](../../../guides/sensible-defaults.md#single-key-shortcuts-need-an-off-switch).

The [Kitchen Sink example](../examples/kitchen-sink) has a shortcut list built from live registrations.
