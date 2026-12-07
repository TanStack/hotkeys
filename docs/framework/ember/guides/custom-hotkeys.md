---
title: Custom (User) Hotkeys and Rebinding in Ember
id: custom-hotkeys
description: Let users rebind, unbind, reset, and persist custom keyboard shortcuts in Ember with provideAppHotkeys, useCustomHotkeys, and useHotkeyRecorder.
---

This guide builds on [App (Global) Hotkeys](./app-hotkeys). Once your app's shortcuts are declared with `defineAppHotkeys`, TanStack Hotkeys gives you a typed override store, app-wide conflict checking across unrendered routes, and a storage-agnostic utility for letting users customize their bindings.

## Persist custom overrides

TanStack Hotkeys does not force a specific storage backend. Pass saved user overrides into `provideAppHotkeys` with `customHotkeys`, and persist updates from `onCustomHotkeysChange` (using `localStorage`, cookies, a database, or an Ember service):

```ts
// app/app.ts, before the application boots
import { provideAppHotkeys } from '@tanstack/ember-hotkeys'
import type { CustomHotkeys } from '@tanstack/ember-hotkeys'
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
- Unknown IDs or invalid saved strings are ignored safely so old user data never breaks after an app upgrade.

Because the [hotkey recorder](./custom-hotkey-recording) writes the platform's primary modifier as `Mod`, most overrides saved on macOS work on Windows and Linux too. See [Keep recorded shortcuts portable across platforms](./custom-hotkey-recording#keep-recorded-shortcuts-portable-across-platforms) for the ones that don't, such as a recorded `Control` chord.

### Loading async settings and handling sign-out

To apply overrides that load asynchronously (such as from an API after authentication), call `store.setOptions({ customHotkeys })` on the `store` returned by `provideAppHotkeys`. Incoming updates follow predictable rules so async fetches do not clobber edits:

- **New data (async fetch finishes, or the user switches accounts):** replaces current overrides without firing `onCustomHotkeysChange`.
- **Deeply equal data:** ignored, so re-parsing `localStorage` before calling `setOptions` does not wipe in-memory edits.
- **`undefined`:** leaves current overrides untouched while async settings are still loading.
- **`null` or `{}`:** clears overrides without firing `onCustomHotkeysChange` when it differs from the last value you passed. Pass `null` when no one is signed in, then the account's saved value, or `{}` if it has none, once it loads. For user-initiated resets that *should* persist to storage, call `resetCustomHotkeys()` instead.

## Edit and reset bindings with `useCustomHotkeys`

Pair `useCustomHotkeys(this)` with [`useHotkeyRecorder(this, ...)`](./custom-hotkey-recording) to build a shortcut settings row where users can press keys to rebind, press Backspace/Delete to unbind, or click Reset to restore the default:

```gts
import Component from '@glimmer/component'
import { on } from '@ember/modifier'
import {
  useAppHotkeys,
  useCustomHotkeys,
  useFormatForDisplay,
  useHotkeyRecorder,
} from '@tanstack/ember-hotkeys'
import type { AppHotkeyId } from '@tanstack/ember-hotkeys'

interface ShortcutRowSignature {
  Args: { id: AppHotkeyId }
}

export default class ShortcutRow extends Component<ShortcutRowSignature> {
  formatForDisplay = useFormatForDisplay()
  appHotkeys = useAppHotkeys(this)
  custom = useCustomHotkeys(this)

  recorder = useHotkeyRecorder(this, () => ({
    maxSteps: Infinity,
    validate: (hotkey, context) => {
      const conflicts = this.custom.findConflicts(this.args.id, hotkey, context)
      return conflicts.length === 0 || `Used by ${conflicts[0]?.meta?.name}`
    },
    onRecord: (hotkey, context) =>
      this.custom.setCustomHotkey(this.args.id, hotkey, context),
    onClear: () => this.custom.setCustomHotkey(this.args.id, null),
  }))

  get appHotkey() {
    return this.appHotkeys.value[this.args.id]
  }

  get label() {
    if (this.recorder.isRecording) return 'Press keys...'
    const { hotkey } = this.appHotkey
    return (hotkey && this.formatForDisplay(hotkey)) || 'Unassigned'
  }

  reset = () => this.custom.resetCustomHotkey(this.args.id)

  <template>
    <div>
      <span>{{this.appHotkey.meta.name}}</span>
      <span>{{this.label}}</span>
      <button type="button" {{on 'click' this.recorder.startRecording}}>
        Change
      </button>
      <button type="button" {{on 'click' this.reset}}>Reset</button>
    </div>
  </template>
}
```

When a user saves a new shortcut, every active `{{useHotkey}}` or `{{useHotkeys}}` registration referencing that app hotkey updates immediately, even if the user changed a chord into a multi-step sequence (or vice versa).

| Member | Description |
| --- | --- |
| `value` | Tracked getter returning current overrides differing from declared defaults |
| `setCustomHotkey(id, hotkey, context?)` | Assigns a new hotkey, or unbinds with `null`. Returns conflicting app hotkeys and aborts if any are found. |
| `findConflicts(id, hotkey, context?)` | Returns app hotkeys that collide with assigning `hotkey` to `id`. |
| `resetCustomHotkey(id)` | Restores one app hotkey to its declared default and triggers `onCustomHotkeysChange` |
| `resetCustomHotkeys()` | Restores every app hotkey to its declared default and triggers `onCustomHotkeysChange` |

### Showing modified and default bindings

Each entry returned by `useAppHotkeys(this).value` exposes both its current `hotkey` and its original `defaultHotkey`. When rendering a full settings list with [`useAppHotkeyList(this)`](./cheat-sheet-ui-helpers#list-every-app-hotkey), each item also includes an `isCustom` boolean so you can badge modified rows or show a "Reset" button only where needed.

## App-wide conflict detection

Unlike `useHotkeyRecorder(this, { detectConflicts: true })`, which only inspects currently rendered registrations, `findConflicts` and `setCustomHotkey` scan **every** declaration in `appHotkeys`, rendered or not.

Two app hotkeys conflict when both of these are true:

1. **Their scopes overlap:** they share the same `scope`, or either one is `'global'` or has no declared `scope`. (Declare explicit `scope` names on declarations in `defineAppHotkeys` when two different screens are allowed to reuse the same key.)
2. **Their bindings collide:** they resolve to the same chord, or one is a sequence starting with the other chord or sequence (`G` conflicts with `['G', 'H']`, while `['G', 'H']` and `['G', 'S']` coexist).

Always pass the recorder's `context` argument into `findConflicts(id, hotkey, context)` and `setCustomHotkey(id, hotkey, context)`. That lets conflict detection compare underlying physical keypresses too, catching differently spelled bindings that fire on the same press (such as `Shift+[Slash]` recorded by code colliding with a declared `?`).

### Check every declaration in a test

`findConflicts` checks one hotkey on the current platform. To check all of them, on every platform, call `findAppHotkeyConflicts` in a unit test. It needs no DOM or provider, applies the same rules, and checks each platform's hotkey and its alternates:

```ts
import { findAppHotkeyConflicts } from '@tanstack/ember-hotkeys'
import { appHotkeys } from './app-hotkeys'

it('declares no conflicting hotkeys', () => {
  expect(findAppHotkeyConflicts(appHotkeys)).toEqual([])
})
```

Each conflict names the platform, the two ids, and the hotkey of each that collides, such as `{ platform: 'mac', ids: ['edit.redo', 'view.zoom'], hotkeys: ['Mod+Shift+Z', 'Mod+Shift+Z'] }`. Pass `{ platforms: ['mac'] }` to check fewer platforms, or an [`AppHotkeysStore`](../../../reference/classes/AppHotkeysStore.md)'s `appHotkeys` to include saved custom hotkeys. For shortcuts you keep outside `defineAppHotkeys`, it accepts any record of `{ hotkey, scope }` objects whose `hotkey` is typed as a hotkey, such as `RegisterableHotkey`.

It compares hotkeys as written, like `findConflicts` without a recorder's `context`. A declared `'?'` and `'Shift+[Slash]'` fire on the same press on a US keyboard, but it reports no conflict for them.

## Outside Ember

To read or update custom overrides outside Ember components (such as in a service or route hook), use the `store` returned by `provideAppHotkeys` or [`AppHotkeysStore`](../../../reference/classes/AppHotkeysStore.md) directly.

See the [App Hotkeys example](../examples/app-hotkeys) for declaring, rebinding, resetting, and persisting shortcuts on one page, and the [Kitchen Sink example](../examples/kitchen-sink) for a multi-route settings screen.
