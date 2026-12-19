---
title: Custom (User) Hotkeys and Rebinding
id: custom-hotkeys
description: Let users rebind, unbind, reset, and persist custom keyboard shortcuts with provideAppHotkeys, AppHotkeysStore, and HotkeyRecorder.
---

This guide builds on [App (Global) Hotkeys](./app-hotkeys). Once your app's shortcuts are declared with `defineAppHotkeys`, TanStack Hotkeys gives you a typed override store, app-wide conflict checking that includes app hotkeys nothing has registered yet, and a storage-agnostic way to let users customize their bindings.

## Persist custom overrides

TanStack Hotkeys does not force a specific storage backend. Pass saved user overrides into `provideAppHotkeys` with `customHotkeys`, and persist updates from `onCustomHotkeysChange` (using `localStorage`, cookies, a database, or any state store):

```ts
// main.ts
import { provideAppHotkeys } from '@tanstack/hotkeys'
import type { CustomHotkeys } from '@tanstack/hotkeys'
import { appHotkeys } from './app-hotkeys'

const saved: CustomHotkeys = JSON.parse(localStorage.getItem('hotkeys') ?? '{}')

export const { store: appHotkeysStore } = provideAppHotkeys(appHotkeys, {
  customHotkeys: saved,
  onCustomHotkeysChange: (custom) =>
    localStorage.setItem('hotkeys', JSON.stringify(custom)),
})
```

### Why `customHotkeys` stores diffs only

`customHotkeys` contains only entries that differ from your declared defaults:

- An omitted ID uses your declared default. If you update a default shortcut in a future release, users who never customized it receive the new default automatically.
- Setting an ID to `null` explicitly unbinds that action (distinct from omitting it).
- Assigning a custom chord or sequence replaces the entire default for that ID, including any platform overrides or alternates.
- The store ignores unknown IDs and invalid saved strings, so old user data never breaks after an app upgrade.

Because the [hotkey recorder](./custom-hotkey-recording) writes the platform's primary modifier as `Mod`, most overrides saved on macOS work on Windows and Linux too. See [Keep recorded shortcuts portable across platforms](./custom-hotkey-recording#keep-recorded-shortcuts-portable-across-platforms) for the ones that don't, such as a recorded `Control` chord.

### Loading async settings and handling sign-out

To apply saved data that loads asynchronously (such as from an API) or changes when switching accounts, call `store.setOptions({ customHotkeys })` on the store returned by `provideAppHotkeys`. Incoming updates follow predictable rules so async fetches do not clobber edits:

- **New data (async fetch finishes, or the user switches accounts):** replaces current overrides without firing `onCustomHotkeysChange`.
- **Deeply equal data:** ignored, so re-parsing `localStorage` does not wipe in-memory edits.
- **`undefined`:** leaves current overrides untouched while async settings are still loading.
- **`null` or `{}`:** clears overrides without firing `onCustomHotkeysChange` when it differs from the last value you passed. Pass `null` when no one is signed in, then the account's saved value, or `{}` if it has none, once it loads. For user-initiated resets that _should_ persist to storage, call `resetCustomHotkeys()` instead.

```ts
import { appHotkeysStore } from './main'

let latestSession = 0

async function onSignIn(userId: string) {
  const session = ++latestSession
  // Drop the previous account's shortcuts while the new ones load
  appHotkeysStore.setOptions({ customHotkeys: null })
  const response = await fetch(`/api/users/${userId}/hotkeys`)
  const customHotkeys = await response.json()
  // Ignore the response if the user signed out or switched accounts meanwhile
  if (session === latestSession) appHotkeysStore.setOptions({ customHotkeys })
}

function onSignOut() {
  latestSession++
  appHotkeysStore.setOptions({ customHotkeys: null })
}
```

## Edit and reset bindings with `AppHotkeysStore`

Pair the store with a [`HotkeyRecorder`](./custom-hotkey-recording) to build a shortcut settings row where users can press keys to rebind, press Backspace or Delete to unbind, or click Reset to restore the default:

```ts
import { HotkeyRecorder, formatForDisplay } from '@tanstack/hotkeys'
import type { AppHotkeyId } from '@tanstack/hotkeys'
import { appHotkeysStore } from './main'

export function createShortcutRow(id: AppHotkeyId) {
  const row = document.createElement('div')
  const name = document.createElement('span')
  const binding = document.createElement('kbd')
  const change = document.createElement('button')
  const reset = document.createElement('button')
  const error = document.createElement('span')
  error.setAttribute('role', 'status')
  change.textContent = 'Change'
  reset.textContent = 'Reset'
  row.append(name, binding, change, reset, error)

  const recorder = new HotkeyRecorder({
    maxSteps: Infinity,
    validate: (hotkey, context) => {
      const conflicts = appHotkeysStore.findConflicts(id, hotkey, context)
      return conflicts.length === 0 || `Used by ${conflicts[0]?.meta?.name}`
    },
    onRecord: (hotkey, context) =>
      appHotkeysStore.setCustomHotkey(id, hotkey, context),
    onClear: () => appHotkeysStore.setCustomHotkey(id, null),
    // Recording continues, so the user can press Backspace and try other keys
    onReject: (rejection) => {
      error.textContent =
        (rejection.reason === 'validation' && rejection.message) ||
        'That shortcut cannot be used'
    },
  })

  const render = () => {
    const appHotkey = appHotkeysStore.get(id)
    const { isRecording, steps } = recorder.store.state
    error.textContent = ''
    name.textContent = appHotkey?.meta?.name ?? id
    binding.textContent = isRecording
      ? steps.length > 0
        ? formatForDisplay(steps)
        : 'Press keys...'
      : (appHotkey?.hotkey && formatForDisplay(appHotkey.hotkey)) ||
        'Unassigned'
  }

  change.addEventListener('click', () => recorder.start())
  reset.addEventListener('click', () => appHotkeysStore.resetCustomHotkey(id))
  const subscriptions = [
    appHotkeysStore.store.subscribe(render),
    recorder.store.subscribe(render),
  ]
  render()

  const destroy = () => {
    subscriptions.forEach((subscription) => subscription.unsubscribe())
    recorder.destroy()
    row.remove()
  }
  return { row, destroy }
}
```

When a user saves a new shortcut, every app hotkey registered through the [`registerAppHotkey` helper](./app-hotkeys#register-app-hotkeys) registers again with the new binding, even if the user changed a chord into a multi-step sequence (or the other way around).

| Member | Description |
| --- | --- |
| `appHotkeys` | Effective app hotkeys, typed by the declarations you passed in |
| `get(id)` | The effective app hotkey for an ID, or `undefined` for an unknown ID |
| `getList(registrations)` | Every app hotkey with its live `status` and `isCustom` flag, in declaration order |
| `customHotkeys` | Current overrides differing from declared defaults |
| `setCustomHotkey(id, hotkey, context?)` | Assigns a new hotkey, or unbinds with `null`. Returns conflicting app hotkeys and changes nothing if it finds any. |
| `findConflicts(id, hotkey, context?)` | Returns app hotkeys that collide with assigning `hotkey` to `id` |
| `resetCustomHotkey(id)` | Restores one app hotkey to its declared default and calls `onCustomHotkeysChange` |
| `resetCustomHotkeys()` | Restores every app hotkey to its declared default and calls `onCustomHotkeysChange` |
| `setOptions(options)` | Replaces saved `customHotkeys`, or changes `onCustomHotkeysChange` or `platform` |
| `store` | The TanStack Store-compatible store behind it. Subscribe to it to render again after a change. |

`setCustomHotkey` also changes nothing for an unknown ID or a value that is not a valid hotkey, such as `''`, and returns an empty array for both.

### Showing modified and default bindings

Each entry on `store.appHotkeys` exposes both its current `hotkey` and its original `defaultHotkey`. When rendering a full settings list with [`store.getList`](./cheat-sheet-ui-helpers#list-every-app-hotkey), each item also includes an `isCustom` boolean so you can badge modified rows or show a Reset button only where needed. For a single entry, `isCustomHotkey(appHotkey)` returns the same flag.

## App-wide conflict detection

Unlike `new HotkeyRecorder({ detectConflicts: true })`, which only inspects current registrations, `findConflicts` and `setCustomHotkey` scan **every** declaration in `appHotkeys`, registered or not.

Two app hotkeys conflict when both of these are true:

1. **Their scopes overlap:** they share the same `scope`, or either one is `'global'` or has no declared `scope`. (Declare explicit `scope` names on declarations in `defineAppHotkeys` when two different views are allowed to reuse the same key.)
2. **Their bindings collide:** they resolve to the same chord, or one is a sequence starting with the other chord or sequence (`G` conflicts with `['G', 'H']`, while `['G', 'H']` and `['G', 'S']` coexist).

Always pass the recorder's `context` argument into `findConflicts(id, hotkey, context)` and `setCustomHotkey(id, hotkey, context)`. That lets conflict detection compare underlying physical keypresses too, catching differently spelled bindings that fire on the same press (such as `Shift+[Slash]` recorded by code colliding with a declared `?`).

### Check every declaration in a test

`findConflicts` checks one hotkey on the current platform. To check all of them, on every platform, call `findAppHotkeyConflicts` in a unit test. It needs no DOM or store, applies the same rules, and checks each platform's hotkey and its alternates:

```ts
import { findAppHotkeyConflicts } from '@tanstack/hotkeys'
import { appHotkeys } from './app-hotkeys'

it('declares no conflicting hotkeys', () => {
  expect(findAppHotkeyConflicts(appHotkeys)).toEqual([])
})
```

Each conflict names the platform, the two IDs, and the hotkey of each that collides, such as `{ platform: 'mac', ids: ['edit.redo', 'view.zoom'], hotkeys: ['Mod+Shift+Z', 'Mod+Shift+Z'] }`. Pass `{ platforms: ['mac'] }` to check fewer platforms, or the store's `appHotkeys` to include saved custom hotkeys. For shortcuts you keep outside `defineAppHotkeys`, it accepts any record of `{ hotkey, scope }` objects whose `hotkey` is typed as a hotkey, such as `RegisterableHotkey`.

It compares hotkeys as written, like `findConflicts` without a recorder's `context`. A declared `'?'` and `'Shift+[Slash]'` fire on the same press on a US keyboard, but it reports no conflict for them.

See the [`AppHotkeysStore` reference](../../../reference/classes/AppHotkeysStore.md) for full type definitions.
