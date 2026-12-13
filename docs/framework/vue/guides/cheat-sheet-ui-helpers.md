---
title: Cheat Sheets & Command Palettes in Vue
id: cheat-sheet-ui-helpers
description: Build a keyboard shortcut cheat sheet, help dialog, or command palette in Vue directly from your registered or declared hotkeys so the UI never drifts out of sync.
---

Hand-maintained shortcut tables almost always drift out of sync with real handlers. Instead, build cheat sheets and command palettes directly from the hotkeys TanStack Hotkeys already tracks, formatted with `useFormatForDisplay` (see [Formatting & Display](./formatting-display)).

Two composables cover the two common setups:

- **`useHotkeyRegistrations()`** returns a readonly ref of currently mounted registrations from `useHotkey` and `useHotkeys`. Use it for smaller apps, context-sensitive help lists, and command palettes that run active actions.
- **`useAppHotkeyList()`** returns a computed ref of every declared [App (Global) Hotkey](./app-hotkeys), including shortcuts on routes that have not mounted yet. Use it for app-wide cheat sheets and settings screens.

## Add display metadata with `meta`

Attach `meta` (`name`, plus optional `description` and `group`) to shortcuts you want to display:

```ts
useHotkeys([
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
    callback: () => router.push('/'),
    options: { meta: { name: 'Go home', group: 'Navigation' } },
  },
])
```

`meta` has no effect on key matching. You can pass it inline without memoizing, and keep its fields primitive (`string`, `number`, `boolean`) so cheat sheets update cleanly whenever a label changes.

To add custom fields such as `icon`, augment `HotkeyMeta`:

```ts
export {} // Makes this file a module, so it extends the package instead of replacing it

declare module '@tanstack/vue-hotkeys' {
  interface HotkeyMeta {
    icon?: string
  }
}
```

## List the hotkeys on screen

`useHotkeyRegistrations()` subscribes to mounted registrations and updates automatically as components mount, unmount, or change scopes:

```vue
<script setup lang="ts">
import { computed } from 'vue'
import {
  useFormatForDisplay,
  useHotkeyRegistrations,
} from '@tanstack/vue-hotkeys'

const formatForDisplay = useFormatForDisplay()
const registrations = useHotkeyRegistrations()

const activeNamed = computed(() =>
  registrations.value.filter(
    (reg) => reg.options.meta?.name && reg.status === 'active',
  ),
)
</script>

<template>
  <dl>
    <div v-for="reg in activeNamed" :key="reg.id">
      <dt>{{ reg.options.meta?.name }}</dt>
      <dd>
        <kbd>{{ formatForDisplay(reg.hotkey) }}</kbd>
      </dd>
    </div>
  </dl>
</template>
```

Filtering by `meta?.name` leaves out unnamed helper shortcuts like a dialog's `Escape`. Each registration's `status` tells you whether it can currently fire:

- **`'active'`:** enabled and nothing suspends it.
- **`'suspended'`:** enabled, but its [scope](./hotkeys-provider-and-scopes) is inactive/suspended or [character keys are suspended](./accessibility#turn-them-off).
- **`'disabled'`:** `enabled` is `false`.

Each entry also includes `id`, `hotkey`, `options`, `target`, `triggerCount`, `trigger()`, and (for platform-object registrations) `platformHotkeys`. Chord entries (`kind === 'chord'`) add `parsedChord`; sequence entries (`kind === 'sequence'`) add `parsedSequence` and `matchedStepCount`.

### Deduplicating alternates in a list

When a hotkey declares [alternates](./hotkeys#add-more-hotkeys-for-one-action), each active binding registers as its own entry, and every alternate entry sets `alternateOf` to the primary entry's `id`. To display one row per action, filter first and keep the first entry per `alternateOf ?? id` group:

```ts
const unique = computed(() => {
  const seen = new Set<string>()
  return activeNamed.value.filter((reg) => {
    const groupId = reg.alternateOf ?? reg.id
    if (seen.has(groupId)) return false
    seen.add(groupId)
    return true
  })
})
```

Filtering by `status` before deduplicating ensures an active alternate still appears if the primary binding is suspended.

## List every app hotkey

`useAppHotkeyList()` returns every declared [App (Global) Hotkey](./app-hotkeys) in declaration order, even when nothing has mounted it yet, deduplicated to one item per ID:

```vue
<script setup lang="ts">
import { useAppHotkeyList, useFormatForDisplay } from '@tanstack/vue-hotkeys'

const formatForDisplay = useFormatForDisplay()
const items = useAppHotkeyList()
</script>

<template>
  <ul>
    <li
      v-for="{ appHotkey, status, isCustom } in items"
      :key="appHotkey.id"
      :data-status="status"
    >
      {{ appHotkey.meta?.name }}:
      {{
        (appHotkey.hotkey && formatForDisplay(appHotkey.hotkey)) || 'Unassigned'
      }}
      <span v-if="isCustom">(custom)</span>
    </li>
  </ul>
</template>
```

| Status | Meaning |
| --- | --- |
| `'active'` | At least one registration is `'active'` |
| `'suspended'` | Enabled registrations exist, but none can fire (scope or character keys suspended) |
| `'disabled'` | Registered, but every registration has `enabled: false` |
| `'inactive'` | Has a hotkey assigned, but no component has mounted it yet |
| `'unbound'` | No hotkey assigned (`null`), or none for the current platform |

`useAppHotkeyList` reads declarations from `HotkeysProvider`. If your app mixes declared app hotkeys with local component hotkeys, combine both lists by filtering out registrations that already have an `appHotkeyId`:

```ts
const registrations = useHotkeyRegistrations()
const localOnly = computed(() =>
  registrations.value.filter(
    (reg) => reg.options.appHotkeyId === undefined && reg.options.meta?.name,
  ),
)
```

### Group the list by section

Group items by `meta.group` for scannable cheat sheet sections:

```vue
<script setup lang="ts">
import { computed } from 'vue'
import { useAppHotkeyList } from '@tanstack/vue-hotkeys'

const items = useAppHotkeyList()
const groups = computed(() => [
  ...new Set(items.value.map((item) => item.appHotkey.meta?.group)),
])
</script>

<template>
  <section v-for="group in groups" :key="group ?? 'other'">
    <h3>{{ group ?? 'Other' }}</h3>
    <ul>
      <li
        v-for="{ appHotkey } in items.filter(
          (item) => item.appHotkey.meta?.group === group,
        )"
        :key="appHotkey.id"
      >
        ...
      </li>
    </ul>
  </section>
</template>
```

For individual keycap styling, pass `parts: true` to `formatForDisplay`. On RTL pages, add `dir="ltr"` to `<kbd>` or the keycap wrapper (see [Keep labels in order on right-to-left pages](./formatting-display#keep-labels-in-order-on-right-to-left-pages)).

## Open a cheat sheet with a hotkey

Wrap your cheat sheet dialog in an `exclusive` scope so pressing shortcuts while browsing the list does not trigger actions behind the modal:

```vue
<!-- App.vue -->
<script setup lang="ts">
import { ref } from 'vue'
import {
  HotkeysProvider,
  useAppHotkeys,
  useHotkey,
} from '@tanstack/vue-hotkeys'

// Declared with defineAppHotkeys:
// 'help.shortcuts': { hotkey: 'Mod+/', meta: { name: 'Keyboard shortcuts', group: 'Help' } }

const appHotkeys = useAppHotkeys()
const isOpen = ref(false)

useHotkey(() => appHotkeys.value['help.shortcuts'], () => (isOpen.value = true))
</script>

<template>
  <Main />
  <HotkeysProvider v-if="isOpen" scope="cheat-sheet" exclusive>
    <CheatSheetDialog @close="isOpen = false" />
  </HotkeysProvider>
</template>
```

```vue
<!-- CheatSheetDialog.vue -->
<script setup lang="ts">
import { useAppHotkeys, useHotkeys } from '@tanstack/vue-hotkeys'

const emit = defineEmits<{ close: [] }>()
const appHotkeys = useAppHotkeys()

useHotkeys(() => [
  { hotkey: 'Escape', callback: () => emit('close') },
  // Register the toggle inside too because exclusive suspends outer hotkeys
  { hotkey: appHotkeys.value['help.shortcuts'], callback: () => emit('close') },
])
</script>

<template>
  <div role="dialog" aria-label="Keyboard shortcuts">
    <CheatSheet />
  </div>
</template>
```

While the dialog is open, `useAppHotkeyList` still lists every shortcut (marking background ones as `'suspended'`). If you bind `?` to open your cheat sheet, remember WCAG 2.1.4 requires a way to turn off or remap single-key shortcuts (see [Accessibility](./accessibility#let-users-turn-off-character-key-shortcuts)).

### Show every shortcut on the page

While a cheat sheet is open, the page behind it can show its shortcuts too, next to the buttons they belong to. Set the [hint mode](./hotkey-hints#always-show-hints-or-turn-them-off) to `'all'` on the dialog's provider:

```vue
<HotkeysProvider
  v-if="isOpen"
  scope="cheat-sheet"
  exclusive
  hotkey-hint-mode="all"
>
  <CheatSheetDialog @close="isOpen = false" />
</HotkeysProvider>
```

`'all'` shows every `useHotkeyHint` on the page, including hotkeys that the exclusive scope suspends. When the dialog closes, the earlier mode applies again.

## Build a command palette with `trigger()`

Every entry from `useHotkeyRegistrations()` includes a `trigger()` method that runs its registered callback programmatically without a keypress. That lets you build a command palette directly from your mounted hotkeys:

```vue
<script setup lang="ts">
import { computed } from 'vue'
import { useHotkeyRegistrations } from '@tanstack/vue-hotkeys'

const registrations = useHotkeyRegistrations()
const commands = computed(() =>
  registrations.value.filter(
    (reg) => reg.options.meta?.name && reg.status !== 'disabled',
  ),
)
</script>

<template>
  <ul>
    <li v-for="reg in commands" :key="reg.id">
      <button type="button" @click="reg.trigger()">
        {{ reg.options.meta?.name }}
      </button>
    </li>
  </ul>
</template>
```

Notice the filter uses `status !== 'disabled'` instead of `status === 'active'`. A command palette usually opens in its own `exclusive` scope, which marks page hotkeys as `'suspended'`. `trigger()` checks only `enabled` so suspended page actions can still run when chosen from the palette, returns whether the callback ran, increments `triggerCount`, and, for a sequence, ends its attempt in progress.

By default, `trigger()` passes a synthetic `KeyboardEvent` (with `target: null`) and does not call `preventDefault` or `stopPropagation`. Pass your own event (`reg.trigger(event)`) if your callback inspects it.

See the [Kitchen Sink example](../examples/kitchen-sink) for a complete grouped cheat sheet with live statuses and rebinding.
