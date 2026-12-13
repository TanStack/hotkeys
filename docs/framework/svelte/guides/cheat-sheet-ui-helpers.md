---
title: Cheat Sheets & Command Palettes in Svelte
id: cheat-sheet-ui-helpers
description: Build a keyboard shortcut cheat sheet, help dialog, or command palette in Svelte directly from your registered or declared hotkeys so the UI never drifts out of sync.
---

Hand-maintained shortcut tables almost always drift out of sync with real handlers. Instead, build cheat sheets and command palettes directly from the hotkeys TanStack Hotkeys already tracks, formatted with `getFormatForDisplay` (see [Formatting & Display](./formatting-display)).

Two helpers cover the two common setups:

- **`getHotkeyRegistrations()`** returns currently mounted registrations from `createHotkey`, `createHotkeys`, and attachments in its reactive `hotkeys` getter. Use it for smaller apps, context-sensitive help lists, and command palettes that run active actions.
- **`getAppHotkeyList()`** returns every declared [App (Global) Hotkey](./app-hotkeys) in its reactive `current` getter, including shortcuts on routes that have not mounted yet. Use it for app-wide cheat sheets and settings screens.

## Add display metadata with `meta`

Attach `meta` (`name`, plus optional `description` and `group`) to shortcuts you want to display:

```ts
createHotkeys([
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

declare module '@tanstack/svelte-hotkeys' {
  interface HotkeyMeta {
    icon?: string
  }
}
```

## List the hotkeys on screen

`getHotkeyRegistrations()` subscribes to mounted registrations and updates automatically as components mount, unmount, or change scopes:

```svelte
<script lang="ts">
  import {
    getFormatForDisplay,
    getHotkeyRegistrations,
  } from '@tanstack/svelte-hotkeys'

  const formatForDisplay = getFormatForDisplay()
  const registrations = getHotkeyRegistrations()
  const active = $derived(
    registrations.hotkeys.filter(
      (reg) => reg.options.meta?.name && reg.status === 'active',
    ),
  )
</script>

<dl>
  {#each active as reg (reg.id)}
    <div>
      <dt>{reg.options.meta?.name}</dt>
      <dd>
        <kbd>{formatForDisplay(reg.hotkey)}</kbd>
      </dd>
    </div>
  {/each}
</dl>
```

Filtering by `meta?.name` leaves out unnamed helper shortcuts like a dialog's `Escape`. Each registration's `status` tells you whether it can currently fire:

- **`'active'`:** enabled and nothing suspends it.
- **`'suspended'`:** enabled, but its [scope](./hotkeys-provider-and-scopes) is inactive/suspended or [character keys are suspended](./accessibility#turn-them-off).
- **`'disabled'`:** `enabled` is `false`.

Each entry also includes `id`, `hotkey`, `options`, `target`, `triggerCount`, `trigger()`, and (for platform-object registrations) `platformHotkeys`. Chord entries (`kind === 'chord'`) add `parsedChord`; sequence entries (`kind === 'sequence'`) add `parsedSequence` and `matchedStepCount`.

### Deduplicating alternates in a list

When a hotkey declares [alternates](./hotkeys#add-more-hotkeys-for-one-action), each active binding registers as its own entry, and every alternate entry sets `alternateOf` to the primary entry's `id`. To display one row per action, filter first and keep the first entry per `alternateOf ?? id` group:

```ts
const unique = $derived.by(() => {
  const seen = new Set<string>()
  return active.filter((reg) => {
    const groupId = reg.alternateOf ?? reg.id
    if (seen.has(groupId)) return false
    seen.add(groupId)
    return true
  })
})
```

Filtering by `status` before deduplicating ensures an active alternate still appears if the primary binding is suspended.

## List every app hotkey

`getAppHotkeyList()` returns every declared [App (Global) Hotkey](./app-hotkeys) in declaration order, even when nothing has mounted it yet, deduplicated to one item per ID:

```svelte
<script lang="ts">
  import { getAppHotkeyList, getFormatForDisplay } from '@tanstack/svelte-hotkeys'

  const formatForDisplay = getFormatForDisplay()
  const items = getAppHotkeyList()
</script>

<ul>
  {#each items.current as { appHotkey, status, isCustom } (appHotkey.id)}
    <li data-status={status}>
      {appHotkey.meta?.name}:
      {(appHotkey.hotkey && formatForDisplay(appHotkey.hotkey)) || 'Unassigned'}
      {#if isCustom} (custom){/if}
    </li>
  {/each}
</ul>
```

| Status | Meaning |
| --- | --- |
| `'active'` | At least one registration is `'active'` |
| `'suspended'` | Enabled registrations exist, but none can fire (scope or character keys suspended) |
| `'disabled'` | Registered, but every registration has `enabled: false` |
| `'inactive'` | Has a hotkey assigned, but no component has mounted it yet |
| `'unbound'` | No hotkey assigned (`null`), or none for the current platform |

`getAppHotkeyList` reads declarations from `HotkeysProvider`. If your app mixes declared app hotkeys with local component hotkeys, combine both lists by filtering out registrations that already have an `appHotkeyId`:

```ts
const localOnly = $derived(
  registrations.hotkeys.filter(
    (reg) => reg.options.appHotkeyId === undefined && reg.options.meta?.name,
  ),
)
```

### Group the list by section

Group items by `meta.group` for scannable cheat sheet sections:

```svelte
<script lang="ts">
  import { getAppHotkeyList } from '@tanstack/svelte-hotkeys'

  const items = getAppHotkeyList()
  const groups = $derived([
    ...new Set(items.current.map((item) => item.appHotkey.meta?.group)),
  ])
</script>

{#each groups as group (group)}
  <section>
    <h3>{group ?? 'Other'}</h3>
    <ul>
      {#each items.current.filter((item) => item.appHotkey.meta?.group === group) as { appHotkey } (appHotkey.id)}
        <li>...</li>
      {/each}
    </ul>
  </section>
{/each}
```

For individual keycap styling, pass `parts: true` to `formatForDisplay`. On RTL pages, add `dir="ltr"` to `<kbd>` or the keycap wrapper (see [Keep labels in order on right-to-left pages](./formatting-display#keep-labels-in-order-on-right-to-left-pages)).

## Open a cheat sheet with a hotkey

Wrap your cheat sheet dialog in an `exclusive` scope so pressing shortcuts while browsing the list does not trigger actions behind the modal:

```svelte
<!-- App.svelte -->
<script lang="ts">
  import {
    HotkeysProvider,
    createHotkey,
    getAppHotkeys,
  } from '@tanstack/svelte-hotkeys'
  import Main from './Main.svelte'
  import CheatSheetDialog from './CheatSheetDialog.svelte'

  // Declared with defineAppHotkeys:
  // 'help.shortcuts': { hotkey: 'Mod+/', meta: { name: 'Keyboard shortcuts', group: 'Help' } }

  const appHotkeys = getAppHotkeys()
  let isOpen = $state(false)

  createHotkey(
    () => appHotkeys.current['help.shortcuts'],
    () => (isOpen = true),
  )
</script>

<Main />
{#if isOpen}
  <HotkeysProvider scope="cheat-sheet" exclusive>
    <CheatSheetDialog onClose={() => (isOpen = false)} />
  </HotkeysProvider>
{/if}
```

```svelte
<!-- CheatSheetDialog.svelte -->
<script lang="ts">
  import { createHotkeys, getAppHotkeys } from '@tanstack/svelte-hotkeys'
  import CheatSheet from './CheatSheet.svelte'

  let { onClose }: { onClose: () => void } = $props()
  const appHotkeys = getAppHotkeys()

  createHotkeys(() => [
    { hotkey: 'Escape', callback: onClose },
    // Register the toggle inside too because exclusive suspends outer hotkeys
    { hotkey: appHotkeys.current['help.shortcuts'], callback: onClose },
  ])
</script>

<div role="dialog" aria-label="Keyboard shortcuts">
  <CheatSheet />
</div>
```

While the dialog is open, `getAppHotkeyList` still lists every shortcut (marking background ones as `'suspended'`). If you bind `?` to open your cheat sheet, remember WCAG 2.1.4 requires a way to turn off or remap single-key shortcuts (see [Accessibility](./accessibility#let-users-turn-off-character-key-shortcuts)).

### Show every shortcut on the page

While a cheat sheet is open, the page behind it can show its shortcuts too, next to the buttons they belong to. Set the [hint mode](./hotkey-hints#always-show-hints-or-turn-them-off) to `'all'` on the dialog's provider:

```svelte
<HotkeysProvider scope="cheat-sheet" exclusive hotkeyHintMode="all">
  <CheatSheetDialog onClose={() => (isOpen = false)} />
</HotkeysProvider>
```

`'all'` shows every `getHotkeyHint` on the page, including hotkeys that the exclusive scope suspends. When the dialog closes, the earlier mode applies again.

## Build a command palette with `trigger()`

Every entry from `getHotkeyRegistrations().hotkeys` includes a `trigger()` method that runs its registered callback programmatically without a keypress. That lets you build a command palette directly from your mounted hotkeys:

```svelte
<script lang="ts">
  import { getHotkeyRegistrations } from '@tanstack/svelte-hotkeys'

  const registrations = getHotkeyRegistrations()
  const commands = $derived(
    registrations.hotkeys.filter(
      (reg) => reg.options.meta?.name && reg.status !== 'disabled',
    ),
  )
</script>

<ul>
  {#each commands as reg (reg.id)}
    <li>
      <button type="button" onclick={() => reg.trigger()}>
        {reg.options.meta?.name}
      </button>
    </li>
  {/each}
</ul>
```

Notice the filter uses `status !== 'disabled'` instead of `status === 'active'`. A command palette usually opens in its own `exclusive` scope, which marks page hotkeys as `'suspended'`. `trigger()` checks only `enabled` so suspended page actions can still run when chosen from the palette, returns whether the callback ran, increments `triggerCount`, and, for a sequence, ends its attempt in progress.

By default, `trigger()` passes a synthetic `KeyboardEvent` (with `target: null`) and does not call `preventDefault` or `stopPropagation`. Pass your own event (`reg.trigger(event)`) if your callback inspects it.

See the [Kitchen Sink example](../examples/kitchen-sink) for a complete grouped cheat sheet with live statuses and rebinding.
