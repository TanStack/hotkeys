---
title: Custom (User) Hotkeys and Rebinding in Angular
id: custom-hotkeys
description: Let users rebind, unbind, reset, and persist custom keyboard shortcuts in Angular with provideHotkeys, injectCustomHotkeys, and injectHotkeyRecorder.
---

This guide builds on [App (Global) Hotkeys](./app-hotkeys). Once your app's shortcuts are declared with `defineAppHotkeys`, TanStack Hotkeys gives you a typed override store, app-wide conflict checking across unrendered routes, and a storage-agnostic API for letting users customize their bindings.

## Persist custom overrides

TanStack Hotkeys does not force a specific storage backend. Pass saved user overrides into `provideHotkeys` with `customHotkeys`, and persist updates from `onCustomHotkeysChange` (using `localStorage`, cookies, a database, or any state store):

```ts
import { ApplicationConfig } from '@angular/core'
import { provideHotkeys } from '@tanstack/angular-hotkeys'
import type { CustomHotkeys } from '@tanstack/angular-hotkeys'
import { appHotkeys } from './app-hotkeys'

// The server has no localStorage to read.
const saved: CustomHotkeys =
  typeof window === 'undefined'
    ? {}
    : JSON.parse(localStorage.getItem('hotkeys') ?? '{}')

export const appConfig: ApplicationConfig = {
  providers: [
    provideHotkeys({
      appHotkeys,
      customHotkeys: saved,
      onCustomHotkeysChange: (custom) =>
        localStorage.setItem('hotkeys', JSON.stringify(custom)),
    }),
  ],
}
```

Pass `customHotkeys` as a getter function (such as `() => inject(UserSettingsService).customHotkeys()`) when saved overrides load asynchronously or react to a signal.

### Why `customHotkeys` stores diffs only

`customHotkeys` contains only entries that differ from your declared defaults:

- An omitted ID uses your declared default. If you update a default shortcut in a future release, users who never customized it receive the new default automatically.
- Setting an ID to `null` explicitly unbinds that action (distinct from omitting it).
- Assigning a custom chord or sequence replaces the entire default for that ID, including any platform overrides or alternates.
- Unknown IDs or invalid saved strings are ignored safely so old user data never breaks after an app upgrade.

Because the [hotkey recorder](./custom-hotkey-recording) writes the platform's primary modifier as `Mod`, most overrides saved on macOS work on Windows and Linux too. See [Keep recorded shortcuts portable across platforms](./custom-hotkey-recording#keep-recorded-shortcuts-portable-across-platforms) for the ones that don't, such as a recorded `Control` chord.

### Loading async settings and handling sign-out

Incoming updates to the `customHotkeys` option follow predictable rules so async fetches and signal updates do not clobber edits:

- **New data (async fetch finishes, or the user switches accounts):** replaces current overrides without firing `onCustomHotkeysChange`.
- **Deeply equal data on update:** ignored, so re-parsing `localStorage` does not wipe in-memory edits.
- **`undefined`:** leaves current overrides untouched while async settings are still loading.
- **`null` or `{}`:** clears overrides without firing `onCustomHotkeysChange` when it differs from the last value you passed. Pass `null` when no one is signed in, then the account's saved value, or `{}` if it has none, once it loads. For user-initiated resets that *should* persist to storage, call `resetCustomHotkeys()` instead.

## Edit and reset bindings with `injectCustomHotkeys`

Pair `injectCustomHotkeys()` with [`injectHotkeyRecorder()`](./custom-hotkey-recording) to build a shortcut settings row where users can press keys to rebind, press Backspace/Delete to unbind, or click Reset to restore the default:

```ts
import { Component, computed, input } from '@angular/core'
import {
  injectAppHotkeys,
  injectCustomHotkeys,
  injectFormatForDisplay,
  injectHotkeyRecorder,
} from '@tanstack/angular-hotkeys'
import type { AppHotkeyId } from '@tanstack/angular-hotkeys'

@Component({
  selector: 'app-shortcut-row',
  template: `
    <div>
      <span>{{ appHotkey().meta?.name }}</span>
      <span>
        @if (recorder.isRecording()) {
          Press keys...
        } @else {
          {{ (appHotkey().hotkey && formatForDisplay(appHotkey().hotkey!)) || 'Unassigned' }}
        }
      </span>
      <button (click)="recorder.startRecording()">Change</button>
      <button (click)="custom.resetCustomHotkey(id())">Reset</button>
    </div>
  `,
})
export class ShortcutRowComponent {
  readonly id = input.required<AppHotkeyId>()
  readonly appHotkeys = injectAppHotkeys()
  readonly appHotkey = computed(() => this.appHotkeys()[this.id()])
  readonly custom = injectCustomHotkeys()
  readonly formatForDisplay = injectFormatForDisplay()

  readonly recorder = injectHotkeyRecorder(() => ({
    maxSteps: Infinity,
    validate: (hotkey, context) => {
      const conflicts = this.custom.findConflicts(this.id(), hotkey, context)
      return conflicts.length === 0 || `Used by ${conflicts[0]?.meta?.name}`
    },
    onRecord: (hotkey, context) =>
      this.custom.setCustomHotkey(this.id(), hotkey, context),
    onClear: () => this.custom.setCustomHotkey(this.id(), null),
  }))
}
```

When a user saves a new shortcut, every active `injectHotkey(() => this.appHotkeys()[id], ...)` registration updates immediately, even if the user changed a chord into a multi-step sequence (or vice versa).

| Member | Description |
| --- | --- |
| `customHotkeys` | Signal of current overrides differing from declared defaults |
| `setCustomHotkey(id, hotkey, context?)` | Assigns a new hotkey, or unbinds with `null`. Returns conflicting app hotkeys and aborts if any are found. |
| `findConflicts(id, hotkey, context?)` | Returns app hotkeys that collide with assigning `hotkey` to `id`. |
| `resetCustomHotkey(id)` | Restores one app hotkey to its declared default and triggers `onCustomHotkeysChange` |
| `resetCustomHotkeys()` | Restores every app hotkey to its declared default and triggers `onCustomHotkeysChange` |

### Showing modified and default bindings

Each entry returned by `injectAppHotkeys()` exposes both its current `hotkey` and its original `defaultHotkey`. When rendering a full settings list with [`injectAppHotkeyList()`](./cheat-sheet-ui-helpers#list-every-app-hotkey), each item also includes an `isCustom` boolean so you can badge modified rows or show a "Reset" button only where needed.

## App-wide conflict detection

Unlike `injectHotkeyRecorder({ detectConflicts: true })`, which only inspects currently live registrations, `findConflicts` and `setCustomHotkey` scan **every** declaration in `appHotkeys`, whether its component is rendered or not.

Two app hotkeys conflict when both of these are true:

1. **Their scopes overlap:** they share the same `scope`, or either one is `'global'` or has no declared `scope`. (Declare explicit `scope` names on declarations in `defineAppHotkeys` when two different screens are allowed to reuse the same key.)
2. **Their bindings collide:** they resolve to the same chord, or one is a sequence starting with the other chord or sequence (`G` conflicts with `['G', 'H']`, while `['G', 'H']` and `['G', 'S']` coexist).

Always pass the recorder's `context` argument into `findConflicts(id, hotkey, context)` and `setCustomHotkey(id, hotkey, context)`. That lets conflict detection compare underlying physical keypresses too, catching differently spelled bindings that fire on the same press (such as `Shift+[Slash]` recorded by code colliding with a declared `?`).

### Check every declaration in a test

`findConflicts` checks one hotkey on the current platform. To check all of them, on every platform, call `findAppHotkeyConflicts` in a unit test. It needs no DOM or provider, applies the same rules, and checks each platform's hotkey and its alternates:

```ts
import { findAppHotkeyConflicts } from '@tanstack/angular-hotkeys'
import { appHotkeys } from './app-hotkeys'

it('declares no conflicting hotkeys', () => {
  expect(findAppHotkeyConflicts(appHotkeys)).toEqual([])
})
```

Each conflict names the platform, the two ids, and the hotkey of each that collides, such as `{ platform: 'mac', ids: ['edit.redo', 'view.zoom'], hotkeys: ['Mod+Shift+Z', 'Mod+Shift+Z'] }`. Pass `{ platforms: ['mac'] }` to check fewer platforms, or an [`AppHotkeysStore`](../../../reference/classes/AppHotkeysStore.md)'s `appHotkeys` to include saved custom hotkeys. For shortcuts you keep outside `defineAppHotkeys`, it accepts any record of `{ hotkey, scope }` objects whose `hotkey` is typed as a hotkey, such as `RegisterableHotkey`.

It compares hotkeys as written, like `findConflicts` without a recorder's `context`. A declared `'?'` and `'Shift+[Slash]'` fire on the same press on a US keyboard, but it reports no conflict for them.

## Outside Angular

To read or update custom overrides outside Angular components, use [`AppHotkeysStore`](../../../reference/classes/AppHotkeysStore.md) directly.

See the [App Hotkeys example](../examples/app-hotkeys) for declaring, rebinding, resetting, and persisting shortcuts on one page, and the [Kitchen Sink example](../examples/kitchen-sink) for a multi-route settings screen.
