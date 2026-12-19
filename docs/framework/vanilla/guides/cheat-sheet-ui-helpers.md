---
title: Cheat Sheets & Command Palettes
id: cheat-sheet-ui-helpers
description: Build a keyboard shortcut cheat sheet, help dialog, or command palette directly from your registered or declared hotkeys so the UI never drifts out of sync.
---

Hand-maintained shortcut tables almost always drift out of sync with real handlers. Instead, build cheat sheets and command palettes directly from the hotkeys TanStack Hotkeys already tracks, formatted with `formatForDisplay` (see [Formatting & Display](./formatting-display)).

The following sources cover the two common setups:

- **`manager.registrations`** holds every current registration from `manager.register`. Use it for smaller apps, context-sensitive help lists, and command palettes that run active actions.
- **`store.getList(...)`** on the `AppHotkeysStore` from `provideAppHotkeys` returns every declared [App (Global) Hotkey](./app-hotkeys), including shortcuts that nothing has registered yet. Use it for app-wide cheat sheets and settings screens.

## Add display metadata with `meta`

Attach `meta` (`name`, plus optional `description` and `group`) to shortcuts you want to display:

```ts
import { getHotkeyManager } from '@tanstack/hotkeys'

const manager = getHotkeyManager()

manager.register('Mod+S', () => save(), {
  meta: { name: 'Save', group: 'File' },
})
manager.register('Mod+Shift+S', () => saveAs(), {
  meta: { name: 'Save as', group: 'File' },
})
manager.register(['G', 'H'], () => goHome(), {
  meta: { name: 'Go home', group: 'Navigation' },
})
```

`meta` has no effect on key matching. You can pass it inline. Keep its fields primitive (`string`, `number`, `boolean`) so cheat sheets update cleanly whenever a label changes.

To add custom fields such as `icon`, augment `HotkeyMeta`:

```ts
export {} // Makes this file a module, so it extends the package instead of replacing it

declare module '@tanstack/hotkeys' {
  interface HotkeyMeta {
    icon?: string
  }
}
```

## List the hotkeys on screen

`manager.registrations` is a TanStack Store-compatible store whose state is a `Map` of internal registrations, keyed by ID. Pass each one to `toHotkeyRegistrationView` to get its public view, which adds `status` and `trigger()` and leaves out the callback. Subscribe to the store to render again as hotkeys register, unregister, or change scopes:

```ts
import {
  formatForDisplay,
  getHotkeyManager,
  toHotkeyRegistrationView,
} from '@tanstack/hotkeys'

const manager = getHotkeyManager()
const list = document.querySelector<HTMLDListElement>('#shortcut-list')!

function getRegistrations() {
  return [...manager.registrations.state.values()].map(toHotkeyRegistrationView)
}

function render() {
  const active = getRegistrations().filter(
    (reg) => reg.options.meta?.name && reg.status === 'active',
  )

  list.replaceChildren(
    ...active.map((reg) => {
      const row = document.createElement('div')
      const name = document.createElement('dt')
      const keys = document.createElement('dd')
      const kbd = document.createElement('kbd')
      name.textContent = reg.options.meta?.name ?? ''
      kbd.textContent = formatForDisplay(reg.hotkey)
      keys.append(kbd)
      row.append(name, keys)
      return row
    }),
  )
}

const subscription = manager.registrations.subscribe(render)
render()

// Later, when the list goes away
subscription.unsubscribe()
```

Filtering by `meta?.name` leaves out unnamed helper shortcuts like a dialog's `Escape`. Each registration's `status` tells you whether it can currently fire:

- **`'active'`:** enabled and nothing suspends it.
- **`'suspended'`:** enabled, but its [scope](./hotkey-manager#activate-a-scope) is inactive or suspended, or [character keys are suspended](./accessibility#turn-them-off).
- **`'disabled'`:** `enabled` is `false`, or its getter returned `false`.

The store notifies subscribers when registrations or scopes change. A change to the result of an `enabled` getter alone does not notify them.

Each view also includes `id`, `hotkey`, `options`, `target`, `triggerCount`, `trigger()`, and (for platform-object registrations) `platformHotkeys`. Chord views (`kind === 'chord'`) add `parsedChord`. Sequence views (`kind === 'sequence'`) add `parsedSequence` and `matchedStepCount`.

### Deduplicating alternates in a list

When a hotkey declares [alternates](./hotkeys#add-more-hotkeys-for-one-action), each active binding registers as its own entry, and every alternate entry sets `alternateOf` to the primary entry's `id`. To display one row per action, filter first and keep the first entry per `alternateOf ?? id` group:

```ts
const seen = new Set<string>()
const active = getRegistrations().filter((reg) => reg.status === 'active')
const unique = active.filter((reg) => {
  const groupId = reg.alternateOf ?? reg.id
  if (seen.has(groupId)) return false
  seen.add(groupId)
  return true
})
```

Filtering by `status` before deduplicating ensures an active alternate still appears if the primary binding is suspended.

## List every app hotkey

`store.getList(registrations)` returns every declared [App (Global) Hotkey](./app-hotkeys) in declaration order, even when nothing has registered it yet, with one item per ID. Pass it the registration views so it can report each app hotkey's live status, and subscribe to both the app hotkeys store and `manager.registrations`:

```ts
import {
  formatForDisplay,
  getHotkeyManager,
  toHotkeyRegistrationView,
} from '@tanstack/hotkeys'
import { appHotkeysStore } from './main'

const manager = getHotkeyManager()
const list = document.querySelector<HTMLUListElement>('#cheat-sheet')!

function render() {
  const items = appHotkeysStore.getList(
    [...manager.registrations.state.values()].map(toHotkeyRegistrationView),
  )

  list.replaceChildren(
    ...items.map(({ appHotkey, status, isCustom }) => {
      const item = document.createElement('li')
      item.dataset.status = status
      const keys =
        (appHotkey.hotkey && formatForDisplay(appHotkey.hotkey)) ||
        'Unassigned'
      item.textContent = `${appHotkey.meta?.name}: ${keys}${isCustom ? ' (custom)' : ''}`
      return item
    }),
  )
}

const subscriptions = [
  appHotkeysStore.store.subscribe(render),
  manager.registrations.subscribe(render),
]
render()

// Later, when the list goes away
subscriptions.forEach((subscription) => subscription.unsubscribe())
```

| Status | Meaning |
| --- | --- |
| `'active'` | At least one registration is `'active'` |
| `'suspended'` | Enabled registrations exist, but none can fire (scope or character keys suspended) |
| `'disabled'` | Registered, but every registration is disabled |
| `'inactive'` | Has a hotkey assigned, but nothing has registered it yet |
| `'unbound'` | No hotkey assigned (`null`), or none for the current platform |

`getList` matches registrations to app hotkeys by `options.appHotkeyId`, which [`getAppHotkeyRegistrationOptions`](./app-hotkeys#register-app-hotkeys) sets. Each item also includes `registrations`, the views of that app hotkey's live registrations. If your app mixes declared app hotkeys with local hotkeys, combine both lists by filtering out registrations that already have an `appHotkeyId`:

```ts
const localOnly = getRegistrations().filter(
  (reg) => reg.options.appHotkeyId === undefined && reg.options.meta?.name,
)
```

### Group the list by section

Group items by `meta.group` for scannable cheat sheet sections:

```ts
import type { AppHotkeyListItem } from '@tanstack/hotkeys'

function renderGroups(items: Array<AppHotkeyListItem>) {
  const groups = [...new Set(items.map((item) => item.appHotkey.meta?.group))]

  return groups.map((group) => {
    const section = document.createElement('section')
    const heading = document.createElement('h3')
    const list = document.createElement('ul')
    heading.textContent = group ?? 'Other'
    for (const item of items) {
      if (item.appHotkey.meta?.group !== group) continue
      const row = document.createElement('li')
      row.textContent = item.appHotkey.meta?.name ?? item.appHotkey.id
      list.append(row)
    }
    section.append(heading, list)
    return section
  })
}
```

For individual keycap styling, pass `parts: true` to `formatForDisplay(...)`. On RTL pages, add `dir="ltr"` to `<kbd>` or the keycap wrapper (see [Keep labels in order on right-to-left pages](./formatting-display#keep-labels-in-order-on-right-to-left-pages)).

## Open a cheat sheet with a hotkey

Activate an `exclusive` scope while your cheat sheet dialog is open so pressing shortcuts while browsing the list does not trigger actions behind the modal. This example uses the [`registerAppHotkey` helper](./app-hotkeys#register-app-hotkeys):

```ts
import { getHotkeyManager } from '@tanstack/hotkeys'
import { appHotkeys } from './app-hotkeys'
import { appHotkeysStore } from './main'
import { registerAppHotkey } from './register-app-hotkey'

// Declared with defineAppHotkeys:
// 'help.shortcuts': { hotkey: 'Mod+/', meta: { name: 'Keyboard shortcuts', group: 'Help' } }

const dialog = document.querySelector<HTMLDialogElement>('#cheat-sheet-dialog')!

registerAppHotkey(appHotkeysStore, appHotkeys['help.shortcuts'], () =>
  openCheatSheet(),
)

function openCheatSheet() {
  if (dialog.open) return
  dialog.show()

  const releaseScope = getHotkeyManager().activateScope('cheat-sheet', {
    exclusive: true,
  })
  const closeOnEscape = getHotkeyManager().register(
    'Escape',
    () => dialog.close(),
    { scope: 'cheat-sheet' },
  )
  // Register the toggle inside too because exclusive suspends outer hotkeys
  const removeToggle = registerAppHotkey(
    appHotkeysStore,
    appHotkeys['help.shortcuts'],
    () => dialog.close(),
    { scope: 'cheat-sheet' },
  )

  dialog.addEventListener(
    'close',
    () => {
      closeOnEscape.unregister()
      removeToggle()
      releaseScope()
    },
    { once: true },
  )
}
```

While the dialog is open, `store.getList` still lists every shortcut (marking background ones as `'suspended'`). If you bind `?` to open your cheat sheet, remember WCAG 2.1.4 requires a way to turn off or remap single-key shortcuts (see [Accessibility](./accessibility#let-users-turn-off-character-key-shortcuts)).

### Show every shortcut on the page

While a cheat sheet is open, the page behind it can show its shortcuts too, next to the buttons they belong to. Set the [hint mode](./hotkey-hints#always-show-hints-or-turn-them-off) to `'all'` while the dialog is open, and put the earlier mode back when it closes:

```ts
import { setHotkeyHintMode } from '@tanstack/hotkeys'
import type { HotkeyHintMode } from '@tanstack/hotkeys'

// In openCheatSheet, after dialog.show()
let previousMode: HotkeyHintMode = 'matching'
setHotkeyHintMode((mode) => {
  previousMode = mode
  return 'all'
})
dialog.addEventListener('close', () => setHotkeyHintMode(previousMode), {
  once: true,
})
```

`'all'` shows every hint on the page, including hints for hotkeys that the exclusive scope suspends.

## Build a command palette with `trigger()`

Every registration view includes a `trigger()` method that runs its registered callback without a key press. That lets you build a command palette directly from your current hotkeys:

```ts
const palette = document.querySelector<HTMLUListElement>('#palette-commands')!

function renderPalette() {
  const commands = getRegistrations().filter(
    (reg) => reg.options.meta?.name && reg.status !== 'disabled',
  )

  palette.replaceChildren(
    ...commands.map((reg) => {
      const item = document.createElement('li')
      const button = document.createElement('button')
      button.type = 'button'
      button.textContent = reg.options.meta?.name ?? ''
      button.addEventListener('click', () => reg.trigger())
      item.append(button)
      return item
    }),
  )
}

// When the palette opens
const subscription = manager.registrations.subscribe(renderPalette)
renderPalette()

// When the palette closes
subscription.unsubscribe()
```

Subscribe only while the palette is open. The store updates each time a hotkey fires, and every update rebuilds the list.

Notice the filter uses `status !== 'disabled'` instead of `status === 'active'`. A command palette usually opens in its own `exclusive` scope, which marks page hotkeys as `'suspended'`. `trigger()` checks only `enabled` so suspended page actions can still run when chosen from the palette. It returns whether the callback ran, increments `triggerCount`, and, for a sequence, ends its attempt in progress.

By default, `trigger()` passes a synthetic `KeyboardEvent` (with `target: null`) and does not call `preventDefault` or `stopPropagation`. Pass your own event (`reg.trigger(event)`) if your callback inspects it. To run a registration by ID instead, call `manager.trigger(id, event?)` or `handle.trigger(event?)` on the handle that `register` returned.
