---
title: Custom (User) Hotkeys and Rebinding in Vue
id: custom-hotkeys
description: Let users rebind, unbind, reset, and persist custom keyboard shortcuts in Vue with HotkeysProvider, useCustomHotkeys, and useHotkeyRecorder.
---

This guide builds on [App (Global) Hotkeys](./app-hotkeys). Once your app's shortcuts are declared with `defineAppHotkeys`, TanStack Hotkeys gives you a typed override store, app-wide conflict checking across unmounted routes, and a storage-agnostic composable for letting users customize their bindings.

## Persist custom overrides

TanStack Hotkeys does not force a specific storage backend. Pass saved user overrides into `HotkeysProvider` with `:custom-hotkeys`, and persist updates from `@custom-hotkeys-change` (using `localStorage`, cookies, a database, or any state store). With `provideHotkeysContext`, pass `customHotkeys` and `onCustomHotkeysChange` instead:

```vue
<!-- App.vue -->
<script setup lang="ts">
import { HotkeysProvider } from '@tanstack/vue-hotkeys'
import type { CustomHotkeys } from '@tanstack/vue-hotkeys'
import { appHotkeys } from './app-hotkeys'

const saved: CustomHotkeys = JSON.parse(localStorage.getItem('hotkeys') ?? '{}')
const save = (custom: CustomHotkeys) =>
  localStorage.setItem('hotkeys', JSON.stringify(custom))
</script>

<template>
  <HotkeysProvider
    :app-hotkeys="appHotkeys"
    :custom-hotkeys="saved"
    @custom-hotkeys-change="save"
  >
    <AppContent />
  </HotkeysProvider>
</template>
```

### Why `customHotkeys` stores diffs only

`customHotkeys` contains only entries that differ from your declared defaults:

- An omitted ID uses your declared default. If you update a default shortcut in a future release, users who never customized it receive the new default automatically.
- Setting an ID to `null` explicitly unbinds that action (distinct from omitting it).
- Assigning a custom chord or sequence replaces the entire default for that ID, including any platform overrides or alternates.
- Unknown IDs or invalid saved strings are ignored safely so old user data never breaks after an app upgrade.

Because the [hotkey recorder](./custom-hotkey-recording) writes the platform's primary modifier as `Mod`, most overrides saved on macOS work on Windows and Linux too. See [Keep recorded shortcuts portable across platforms](./custom-hotkey-recording#keep-recorded-shortcuts-portable-across-platforms) for the ones that don't, such as a recorded `Control` chord.

### Loading async settings and handling sign-out

Incoming updates to the `customHotkeys` prop follow predictable rules so async fetches and re-renders do not clobber edits:

- **New data (async fetch finishes, or the user switches accounts):** replaces current overrides without emitting `custom-hotkeys-change`.
- **Deeply equal data on re-render:** ignored, so re-parsing `localStorage` on update does not wipe in-memory edits.
- **`undefined`:** leaves current overrides untouched while async settings are still loading.
- **`null` or `{}`:** clears overrides without emitting `custom-hotkeys-change` when it differs from the last value you passed. Pass `null` when no one is signed in, then the account's saved value, or `{}` if it has none, once it loads. For user-initiated resets that *should* persist to storage, call `resetCustomHotkeys()` instead.

## Edit and reset bindings with `useCustomHotkeys`

Pair `useCustomHotkeys()` with [`useHotkeyRecorder()`](./custom-hotkey-recording) to build a shortcut settings row where users can press keys to rebind, press Backspace/Delete to unbind, or click Reset to restore the default:

```vue
<script setup lang="ts">
import { computed } from 'vue'
import {
  useAppHotkeys,
  useCustomHotkeys,
  useFormatForDisplay,
  useHotkeyRecorder,
} from '@tanstack/vue-hotkeys'
import type { AppHotkeyId } from '@tanstack/vue-hotkeys'

const props = defineProps<{ id: AppHotkeyId }>()

const formatForDisplay = useFormatForDisplay()
const appHotkeys = useAppHotkeys()
const appHotkey = computed(() => appHotkeys.value[props.id])
const { setCustomHotkey, resetCustomHotkey, findConflicts } = useCustomHotkeys()

const { isRecording, startRecording } = useHotkeyRecorder({
  maxSteps: Infinity,
  validate: (hotkey, context) => {
    const conflicts = findConflicts(props.id, hotkey, context)
    return conflicts.length === 0 || `Used by ${conflicts[0]?.meta?.name}`
  },
  onRecord: (hotkey, context) => setCustomHotkey(props.id, hotkey, context),
  onClear: () => setCustomHotkey(props.id, null),
})
</script>

<template>
  <div>
    <span>{{ appHotkey.meta?.name }}</span>
    <span>
      {{
        isRecording
          ? 'Press keys...'
          : (appHotkey.hotkey && formatForDisplay(appHotkey.hotkey)) ||
            'Unassigned'
      }}
    </span>
    <button @click="startRecording">Change</button>
    <button @click="resetCustomHotkey(id)">Reset</button>
  </div>
</template>
```

When a user saves a new shortcut, every active `useHotkey(() => appHotkeys.value[id], ...)` registration updates immediately, even if the user changed a chord into a multi-step sequence (or vice versa).

| Member | Description |
| --- | --- |
| `customHotkeys` | `ComputedRef<CustomHotkeys>` of current overrides differing from declared defaults |
| `setCustomHotkey(id, hotkey, context?)` | Assigns a new hotkey, or unbinds with `null`. Returns conflicting app hotkeys and aborts if any are found. |
| `findConflicts(id, hotkey, context?)` | Returns app hotkeys that collide with assigning `hotkey` to `id`. |
| `resetCustomHotkey(id)` | Restores one app hotkey to its declared default and emits `custom-hotkeys-change` |
| `resetCustomHotkeys()` | Restores every app hotkey to its declared default and emits `custom-hotkeys-change` |

### Showing modified and default bindings

Each entry returned by `useAppHotkeys()` exposes both its current `hotkey` and its original `defaultHotkey`. When rendering a full settings list with [`useAppHotkeyList()`](./cheat-sheet-ui-helpers#list-every-app-hotkey), each item also includes an `isCustom` boolean so you can badge modified rows or show a "Reset" button only where needed.

## App-wide conflict detection

Unlike `useHotkeyRecorder({ detectConflicts: true })`, which only inspects currently mounted registrations, `findConflicts` and `setCustomHotkey` scan **every** declaration in `appHotkeys`, mounted or not.

Two app hotkeys conflict when both of these are true:

1. **Their scopes overlap:** they share the same `scope`, or either one is `'global'` or has no declared `scope`. (Declare explicit `scope` names on declarations in `defineAppHotkeys` when two different screens are allowed to reuse the same key.)
2. **Their bindings collide:** they resolve to the same chord, or one is a sequence starting with the other chord or sequence (`G` conflicts with `['G', 'H']`, while `['G', 'H']` and `['G', 'S']` coexist).

Always pass the recorder's `context` argument into `findConflicts(id, hotkey, context)` and `setCustomHotkey(id, hotkey, context)`. That lets conflict detection compare underlying physical keypresses too, catching differently spelled bindings that fire on the same press (such as `Shift+[Slash]` recorded by code colliding with a declared `?`).

### Check every declaration in a test

`findConflicts` checks one hotkey on the current platform. To check all of them, on every platform, call `findAppHotkeyConflicts` in a unit test. It needs no DOM or provider, applies the same rules, and checks each platform's hotkey and its alternates:

```ts
import { findAppHotkeyConflicts } from '@tanstack/vue-hotkeys'
import { appHotkeys } from './app-hotkeys'

it('declares no conflicting hotkeys', () => {
  expect(findAppHotkeyConflicts(appHotkeys)).toEqual([])
})
```

Each conflict names the platform, the two ids, and the hotkey of each that collides, such as `{ platform: 'mac', ids: ['edit.redo', 'view.zoom'], hotkeys: ['Mod+Shift+Z', 'Mod+Shift+Z'] }`. Pass `{ platforms: ['mac'] }` to check fewer platforms, or an [`AppHotkeysStore`](../../../reference/classes/AppHotkeysStore.md)'s `appHotkeys` to include saved custom hotkeys. For shortcuts you keep outside `defineAppHotkeys`, it accepts any record of `{ hotkey, scope }` objects whose `hotkey` is typed as a hotkey, such as `RegisterableHotkey`.

It compares hotkeys as written, like `findConflicts` without a recorder's `context`. A declared `'?'` and `'Shift+[Slash]'` fire on the same press on a US keyboard, but it reports no conflict for them.

## Outside Vue

To read or update custom overrides outside Vue components, use [`AppHotkeysStore`](../../../reference/classes/AppHotkeysStore.md) directly.

See the [App Hotkeys example](../examples/app-hotkeys) for declaring, rebinding, resetting, and persisting shortcuts on one page, and the [Kitchen Sink example](../examples/kitchen-sink) for a multi-route settings screen.
