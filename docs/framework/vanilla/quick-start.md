---
title: Quick Start
id: quick-start
description: Add keyboard shortcuts to a page with no framework using TanStack Hotkeys. Register hotkeys, show them in your UI, and group them into scopes.
---

This guide walks through adding keyboard shortcuts with the core `@tanstack/hotkeys` package and plain DOM code. If you have not installed it yet, or want to load it from a CDN, start with [Installation](../../installation).

## Register your first hotkey

Every shortcut on the page goes through one shared `HotkeyManager`. Get it with `getHotkeyManager()` and call `register`:

```ts
import { getHotkeyManager } from '@tanstack/hotkeys'

const manager = getHotkeyManager()

manager.register('Mod+S', () => {
  saveDocument()
})
```

With no extra options, this one call handles the common edge cases for you. `Mod` resolves to Command on macOS and Control on Windows and Linux. Pressing `Mod+S` runs `saveDocument()`, blocks the browser's Save Page dialog, and still works while the user is typing in a text field.

See [Sensible Defaults](../../guides/sensible-defaults) for every built-in rule and how to change it.

## Register several hotkeys

Call `register` once for each shortcut. Each call returns a handle, so keep the handles when you need to remove the shortcuts later:

```ts
import { getHotkeyManager } from '@tanstack/hotkeys'

const manager = getHotkeyManager()

const handles = [
  manager.register('Mod+S', () => saveDocument()),
  manager.register('Mod+Enter', () => publishDocument()),
  manager.register('Mod+D', () => duplicateDocument()),
]

// Later, when the editor goes away
handles.forEach((handle) => handle.unregister())
```

## Register a sequence

Pass an array of chords anywhere a hotkey is accepted to create a multi-step sequence, pressed one key after another:

```ts
manager.register(['G', 'G'], () => {
  window.scrollTo({ top: 0 })
})
```

By default, the user has 1 second between steps. Chords and sequences can be registered side by side:

```ts
manager.register('Mod+K', () => openSearch())
manager.register(['G', 'H'], () => goHome())
manager.register(['G', 'S'], () => goToSettings())
```

## Show shortcuts in your UI

Keep your UI labels in sync with your registered shortcuts by passing the same binding to `formatForDisplay`:

```ts
import { formatForDisplay, getHotkeyManager, hotkey } from '@tanstack/hotkeys'

const saveHotkey = hotkey('Mod+S')

getHotkeyManager().register(saveHotkey, () => saveDocument())

const button = document.querySelector<HTMLButtonElement>('#save')!
const keycap = document.createElement('kbd')
keycap.textContent = formatForDisplay(saveHotkey)
button.append(' ', keycap)
```

This renders `⌘ S` on macOS and `Ctrl+S` on Windows and Linux. `hotkey()` returns the binding unchanged, but type-checks it the same way `register` does, so a typo or an invalid modifier order is a compile error wherever you reuse the constant.

If you render HTML on a server, pass the request's platform to `formatForDisplay` so the server HTML matches the browser. See [SSR & Hydration](./guides/ssr).

## Control when hotkeys run

A registration stays active until you call `unregister()`. Tie it to the life of the UI it belongs to: register when the UI opens and unregister when it closes.

```ts
import { getHotkeyManager } from '@tanstack/hotkeys'

const dialog = document.querySelector<HTMLDialogElement>('#settings')!

function openSettings() {
  dialog.show()
  const closeHotkey = getHotkeyManager().register('Escape', () => dialog.close())
  dialog.addEventListener('close', () => closeHotkey.unregister(), {
    once: true,
  })
}
```

When a shortcut should stay registered but pause under some condition, pass a function as `enabled`. The manager calls it on each key press, so it always reads current state:

```ts
let hasUnsavedChanges = false

getHotkeyManager().register('Mod+S', () => saveDocument(), {
  enabled: () => hasUnsavedChanges,
})
```

The manager reads every other option once. To change one later, call `setOptions` on the handle, which merges the new values into the existing options:

```ts
const handle = getHotkeyManager().register('Mod+S', () => saveDocument())

handle.setOptions({ preventDefault: false })
handle.callback = () => saveDraft() // Swap the callback in place
```

### Limit a hotkey to one element

Hotkeys listen on `document` by default so they work wherever focus is. To limit a shortcut to one region of the page, pass that element as `target`:

```ts
const panel = document.querySelector<HTMLElement>('#panel')

// Fires only while the panel or something inside it has focus
getHotkeyManager().register('Escape', () => closePanel(), { target: panel })
```

An element only receives keyboard events while it or a descendant has focus, so add `tabindex="0"` if the container is not natively focusable. If `querySelector` finds nothing and returns `null`, `register` registers nothing and returns an inactive handle.

## Add scopes (optional)

Everything above belongs to the `'global'` scope. To turn a group of shortcuts on and off together, assign a `scope` to those hotkeys and activate it with `manager.activateScope`. Adding `exclusive: true` suspends every other scope while it is active, which keeps modals and confirmation dialogs from triggering background shortcuts:

```ts
import { getHotkeyManager } from '@tanstack/hotkeys'

function openConfirmDialog(dialog: HTMLDialogElement) {
  const manager = getHotkeyManager()
  dialog.show()

  const releaseScope = manager.activateScope('confirm-dialog', {
    exclusive: true,
  })
  const handles = [
    manager.register('Enter', () => confirmAction(), { scope: 'confirm-dialog' }),
    manager.register('Escape', () => dialog.close(), {
      scope: 'confirm-dialog',
    }),
  ]

  dialog.addEventListener(
    'close',
    () => {
      handles.forEach((handle) => handle.unregister())
      releaseScope()
    },
    { once: true },
  )
}
```

While the dialog is open, `Enter` and `Escape` belong to it alone. Background shortcuts resume when it closes and the scope is released.

`activateScope` returns a release function, and a scope stays active until every activation of it is released. See [Activate a scope](./guides/hotkey-manager#activate-a-scope) for scope precedence, nested exclusive scopes, and reading active scope state.

## Where to go next

Core guides:

- [Hotkeys](./guides/hotkeys): chords, options, handles, targets, platform overrides, and alternates
- [Sequences](./guides/sequences): multi-key shortcuts, timeouts, and overlapping prefixes
- [Choosing Valid Hotkeys](./guides/choosing-valid-hotkeys): why some strings are type errors and which keys browsers reserve

Sensible defaults:

- [Defaults Overview](../../guides/sensible-defaults): what works out of the box and how to override it
- [Inputs & Browser Behavior](../../guides/inputs-and-browser-defaults): text fields, native controls, and `preventDefault`
- [Key Matching & Layouts](../../guides/key-matching-and-layouts): `Mod`, exact modifiers, physical keys, and layout fallbacks

App Hotkeys & UI:

- [App (Global) Hotkeys](./guides/app-hotkeys): declare shortcuts in one place across pages
- [Custom (User) Hotkeys](./guides/custom-hotkeys): let users rebind, reset, and persist custom shortcuts
- [Hotkey Recording](./guides/custom-hotkey-recording): let users record custom shortcuts by pressing keys
- [Formatting & Display](./guides/formatting-display): platform labels, keycaps, RTL pages, and `aria-keyshortcuts`
- [Cheat Sheets & Command Palettes](./guides/cheat-sheet-ui-helpers): list shortcuts and trigger actions from a palette
- [Hotkey Hints](./guides/hotkey-hints): reveal shortcut badges while holding a modifier or partway through a sequence
- [Held Keys](./guides/held-key-state-helpers) & [Lock Keys](./guides/key-lock-state): track live key and lock state
- [Accessibility](./guides/accessibility): screen readers and WCAG 2.1.4 compliance

Advanced & Integration:

- [SSR & Hydration](./guides/ssr): render platform labels on a server
- [Keyboard Layouts](./guides/keyboard-layouts): type-check keys from international layouts
- [Testing](./guides/testing): reset singletons, pin platforms, and test lock keys
- [Hotkey Manager](./guides/hotkey-manager): inspect registrations, activate scopes, and use the core string utilities
- [UI Libraries & Overlays](../../guides/ui-libraries-and-overlays): coordinate with component libraries, native `<dialog>`, and editors
