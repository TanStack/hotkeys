---
title: Cheat Sheets & Command Palettes in Alpine
id: cheat-sheet-ui-helpers
description: Build a keyboard shortcut cheat sheet, help dialog, or command palette in Alpine directly from your registered or declared hotkeys so the UI never drifts out of sync.
---

Hand-maintained shortcut tables almost always drift out of sync with real handlers. Instead, build cheat sheets and command palettes directly from the hotkeys TanStack Hotkeys already tracks, formatted with `createFormatForDisplay` (see [Formatting & Display](./formatting-display)).

Two helpers on an owner from `createHotkeysScope` cover the two common setups:

- **`createHotkeyRegistrations()`** returns currently mounted registrations (in `.hotkeys`) from `createHotkey` and `createHotkeys`. Use it for smaller apps, context-sensitive help lists, and command palettes that run active actions.
- **`createAppHotkeyList()`** returns every declared [App (Global) Hotkey](./app-hotkeys) (in `.value`), including shortcuts on views that have not mounted yet. Use it for app-wide cheat sheets and settings screens.

## Add display metadata with `meta`

Attach `meta` (`name`, plus optional `description` and `group`) to shortcuts you want to display:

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

`meta` has no effect on key matching. Keep its fields primitive (`string`, `number`, `boolean`) so cheat sheets update cleanly whenever a label changes.

To add custom fields such as `icon`, augment `HotkeyMeta`:

```ts
export {} // Makes this file a module, so it extends the package instead of replacing it

declare module '@tanstack/alpine-hotkeys' {
  interface HotkeyMeta {
    icon?: string
  }
}
```

## List the hotkeys on screen

`createHotkeyRegistrations()` subscribes to mounted registrations and updates automatically as components mount, unmount, or change scopes:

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

Filtering by `meta?.name` leaves out unnamed helper shortcuts like a dialog's `Escape`. Each registration's `status` tells you whether it can currently fire:

- **`'active'`:** enabled and nothing suspends it.
- **`'suspended'`:** enabled, but its [scope](./hotkey-manager#activate-a-scope) is inactive/suspended or [character keys are suspended](./accessibility#turn-them-off).
- **`'disabled'`:** `enabled` is `false`.

Each entry also includes `id`, `hotkey`, `options`, `target`, `triggerCount`, `trigger()`, and (for platform-object registrations) `platformHotkeys`. Chord entries (`kind === 'chord'`) add `parsedChord`; sequence entries (`kind === 'sequence'`) add `parsedSequence` and `matchedStepCount`.

### Deduplicating alternates in a list

When a hotkey declares [alternates](./hotkeys#add-more-hotkeys-for-one-action), each active binding registers as its own entry, and every alternate entry sets `alternateOf` to the primary entry's `id`. To display one row per action, filter first and keep the first entry per `alternateOf ?? id` group:

```ts
const seen = new Set<string>()
const active = registrations.hotkeys.filter((reg) => reg.status === 'active')
const unique = active.filter((reg) => {
  const groupId = reg.alternateOf ?? reg.id
  if (seen.has(groupId)) return false
  seen.add(groupId)
  return true
})
```

Filtering by `status` before deduplicating ensures an active alternate still appears if the primary binding is suspended.

## List every app hotkey

`createAppHotkeyList()` returns every declared [App (Global) Hotkey](./app-hotkeys) in declaration order, even when nothing has mounted it yet, deduplicated to one item per ID:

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
      <span
        x-text="(item.appHotkey.hotkey && formatForDisplay(item.appHotkey.hotkey)) || 'Unassigned'"
      ></span>
      <span x-show="item.isCustom">(custom)</span>
    </li>
  </template>
</ul>
```

| Status | Meaning |
| --- | --- |
| `'active'` | At least one registration is `'active'` |
| `'suspended'` | Enabled registrations exist, but none can fire (scope or character keys suspended) |
| `'disabled'` | Registered, but every registration has `enabled: false` |
| `'inactive'` | Has a hotkey assigned, but no component has mounted it yet |
| `'unbound'` | No hotkey assigned (`null`), or none for the current platform |

`createAppHotkeyList()` reads declarations published with `provideAppHotkeys`. If your app mixes declared app hotkeys with local component hotkeys, combine both lists by filtering out registrations that already have an `appHotkeyId`:

```ts
get localOnly() {
  return registrations.hotkeys.filter(
    (reg) => reg.options.appHotkeyId === undefined && reg.options.meta?.name,
  )
},
```

### Group the list by section

Group items by `meta.group` for scannable cheat sheet sections:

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

For individual keycap styling, pass `parts: true` to `formatForDisplay`. On RTL pages, add `dir="ltr"` to `<kbd>` or the keycap wrapper (see [Keep labels in order on right-to-left pages](./formatting-display#keep-labels-in-order-on-right-to-left-pages)).

## Open a cheat sheet with a hotkey

Activate an `exclusive` scope while your cheat sheet dialog is open so pressing shortcuts while browsing the list does not trigger actions behind the modal:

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
    this.hotkeys.createHotkeys(
      () => [
        { hotkey: 'Escape', callback: () => this.close() },
        // Register the toggle inside too because exclusive suspends outer hotkeys
        { hotkey: appHotkeys.value['help.shortcuts'], callback: () => this.close() },
      ],
      { scope: 'cheat-sheet' },
    )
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

While the dialog is open, `createAppHotkeyList()` still lists every shortcut (marking background ones as `'suspended'`). If you bind `?` to open your cheat sheet, remember WCAG 2.1.4 requires a way to turn off or remap single-key shortcuts (see [Accessibility](./accessibility#let-users-turn-off-character-key-shortcuts)).

### Show every shortcut on the page

While a cheat sheet is open, the page behind it can show its shortcuts too, next to the buttons they belong to. Set the [hint mode](./hotkey-hints#always-show-hints-or-turn-them-off) to `'all'` while the dialog is open, and put the earlier mode back when it closes:

```ts
Alpine.data('app', () => {
  const hotkeys = createHotkeysScope()
  const hintMode = hotkeys.createHotkeyHintMode()
  let previousMode = hintMode.value

  return {
    isOpen: false,
    open() {
      this.isOpen = true
      previousMode = hintMode.value
      hintMode.value = 'all'
    },
    close() {
      this.isOpen = false
      hintMode.value = previousMode
    },
    destroy() {
      if (this.isOpen) this.close()
      hotkeys.destroy()
    },
  }
})
```

`'all'` shows every `createHotkeyHint` on the page, including hotkeys that the exclusive scope suspends.

## Build a command palette with `trigger()`

Every entry from `createHotkeyRegistrations()` includes a `trigger()` method that runs its registered callback programmatically without a keypress. That lets you build a command palette directly from your mounted hotkeys:

```ts
Alpine.data('paletteCommands', () => {
  const hotkeys = createHotkeysScope()
  const registrations = hotkeys.createHotkeyRegistrations()

  return {
    get commands() {
      return registrations.hotkeys.filter(
        (reg) => reg.options.meta?.name && reg.status !== 'disabled',
      )
    },
    destroy() {
      hotkeys.destroy()
    },
  }
})
```

```html
<ul x-data="paletteCommands">
  <template x-for="reg in commands" :key="reg.id">
    <li>
      <button type="button" @click="reg.trigger()" x-text="reg.options.meta.name"></button>
    </li>
  </template>
</ul>
```

Notice the filter uses `status !== 'disabled'` instead of `status === 'active'`. A command palette usually opens in its own `exclusive` scope, which marks page hotkeys as `'suspended'`. `trigger()` checks only `enabled` so suspended page actions can still run when chosen from the palette, returns whether the callback ran, increments `triggerCount`, and, for a sequence, ends its attempt in progress.

By default, `trigger()` passes a synthetic `KeyboardEvent` (with `target: null`) and does not call `preventDefault` or `stopPropagation`. Pass your own event (`reg.trigger(event)`) if your callback inspects it.

See the [Kitchen Sink example](../examples/kitchen-sink) for a complete shortcut list with live statuses.
