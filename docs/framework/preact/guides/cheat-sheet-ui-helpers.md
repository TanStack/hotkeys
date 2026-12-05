---
title: Building a Keyboard Shortcut Cheat Sheet in Preact
id: cheat-sheet-ui-helpers
description: Build a keyboard shortcut cheat sheet or help dialog in Preact from the hotkeys your app registers or declares, so the list always matches the real hotkeys.
---

Build your cheat sheet directly from your registered or declared hotkeys so the help dialog never drifts out of sync when bindings change. Format each binding with `useFormatForDisplay` (see [Formatting & Display](./formatting-display)).

Each of these hooks covers a different cheat sheet setup:

- `useHotkeyRegistrations()` returns currently mounted registrations from `useHotkey` and `useHotkeys`.
- `useAppHotkeyList()` returns every [app hotkey](./app-hotkeys) you declared, including shortcuts on routes that haven't mounted yet.

Start with `useHotkeyRegistrations` for smaller apps. Switch to `useAppHotkeyList` for an app-wide cheat sheet or user customization.

## Name your hotkeys

Add `meta` (`name`, plus optional `description` and `group`) to shortcuts you want displayed:

```tsx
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
    callback: () => navigate({ to: '/' }),
    options: { meta: { name: 'Go home', group: 'Navigation' } },
  },
])
```

`meta` doesn't affect key matching. It feeds your UI lists and shows up in devtools. To add custom fields like `icon`, augment `HotkeyMeta`:

```ts
declare module '@tanstack/preact-hotkeys' {
  interface HotkeyMeta {
    icon?: string
  }
}
```

Pass `meta` inline without memoizing it. TanStack Hotkeys compares its primitive fields (`string`, `number`, `boolean`) to decide when cheat sheet lists should re-render.

> [!NOTE]
> Don't mutate an existing `meta` object in place. Non-primitive fields (arrays, nested objects, JSX, or functions) update without triggering a re-render on their own, so if your UI renders one, change a primitive field like `name` or a version key alongside it.

## List the hotkeys on screen

`useHotkeyRegistrations()` subscribes to active registrations and updates automatically as components mount, unmount, or change scopes:

```tsx
import {
  useFormatForDisplay,
  useHotkeyRegistrations,
} from '@tanstack/preact-hotkeys'

function ShortcutList() {
  const formatForDisplay = useFormatForDisplay()
  const registrations = useHotkeyRegistrations().filter(
    (reg) => reg.options.meta?.name && reg.status === 'active',
  )

  return (
    <dl>
      {registrations.map((reg) => (
        <div key={reg.id}>
          <dt>{reg.options.meta?.name}</dt>
          <dd>
            <kbd>{formatForDisplay(reg.hotkey)}</kbd>
          </dd>
        </div>
      ))}
    </dl>
  )
}
```

Filtering by `meta?.name` omits unnamed helper shortcuts, such as a dialog's `Escape`. Checking `status === 'active'` hides paused shortcuts:

- `'active'` means the hotkey is enabled and nothing suspends it
- `'suspended'` means it is enabled, but its [scope](./hotkeys-provider-and-scopes) is inactive or suspended by an exclusive scope, or it is a document-level character key shortcut while [character keys are suspended](./accessibility#turn-them-off)
- `'disabled'` means `enabled` is `false`, or its getter returned `false` when the list last updated

Each entry also includes `id`, `hotkey`, `options`, `target`, `triggerCount`, and [`trigger()`](#run-hotkeys-from-a-command-palette). Chord entries (`kind === 'chord'`) add `parsedChord`, and sequence entries (`kind === 'sequence'`) add `parsedSequence` and `matchedStepCount` (used in [Show sequences in your UI](./sequences#show-sequences-in-your-ui)). If multiple mounted components register the same shortcut, such as rows in a list, each registration appears as its own entry. An entry registered with a [hotkey per platform](./hotkeys#give-each-platform-its-own-hotkey) has `platformHotkeys`, the object it came from, and `hotkey` is the entry for the platform. A hotkey with [alternates](./hotkeys#add-more-hotkeys-for-one-action) gives one entry for each hotkey that registers on the platform, and those entries share one `platformHotkeys` object. To show one row for the action, keep the first entry for each `platformHotkeys` object, after any filter of your own such as by `status`. That way an alternate that can still fire stands in for a first hotkey that is suspended. Every entry after the first that registered also has `isAlternate: true`.


## Run hotkeys from a command palette

Each entry has `trigger()`, which runs the registered callback without a key press, so a command palette can list the mounted hotkeys and run the one a user picks. The callback gets the same context as a key press, and a `keydown` event for the hotkey (a `keyup` for a hotkey registered with `eventType: 'keyup'`) that is never dispatched, so its `target` is `null`. Pass your own event, such as `trigger(event)`, to use that one instead.

```tsx
import { useHotkeyRegistrations } from '@tanstack/preact-hotkeys'

function PaletteCommands() {
  const commands = useHotkeyRegistrations().filter(
    (reg) => reg.options.meta?.name && reg.status !== 'disabled',
  )

  return (
    <ul>
      {commands.map((reg) => (
        <li key={reg.id}>
          <button type="button" onClick={() => reg.trigger()}>
            {reg.options.meta?.name}
          </button>
        </li>
      ))}
    </ul>
  )
}
```

`trigger()` checks only `enabled` and returns whether the callback ran. It runs a hotkey whose scope is suspended, because a palette usually owns the keyboard while it is open, and it doesn't apply `preventDefault` or `stopPropagation` to the event. It counts toward `triggerCount` and ends a sequence's attempt in progress.

Filter the palette's list with `status !== 'disabled'`, not `status === 'active'`: a palette that opens its own exclusive scope suspends the other hotkeys, and `trigger()` still runs them. A hotkey with an `enabled` getter shows the status from the list's last update, so the palette can hide a command whose getter has since turned true.

## List every app hotkey

`useAppHotkeyList()` returns every [app hotkey](./app-hotkeys) in declaration order, even when nothing has mounted it yet. Each item includes its `status`, `isCustom` flag, and live `registrations` array, deduplicated to one row even if multiple components register the same ID:

```tsx
import { useAppHotkeyList, useFormatForDisplay } from '@tanstack/preact-hotkeys'

function CheatSheet() {
  const formatForDisplay = useFormatForDisplay()
  const items = useAppHotkeyList()

  return (
    <ul>
      {items.map(({ appHotkey, status, isCustom }) => (
        <li key={appHotkey.id} data-status={status}>
          {appHotkey.meta?.name}:{' '}
          {(appHotkey.hotkey && formatForDisplay(appHotkey.hotkey)) || 'Unassigned'}
          {isCustom && ' (custom)'}
        </li>
      ))}
    </ul>
  )
}
```

| Status | Meaning |
| --- | --- |
| `'active'` | At least one registration reports `'active'` |
| `'suspended'` | Enabled registrations exist, but none can fire: their scope is inactive, or character keys are suspended |
| `'disabled'` | Registered, but every registration has `enabled: false` |
| `'inactive'` | Has a hotkey assigned, but no component has registered it yet |
| `'unbound'` | No hotkey assigned (`null`), or none for the platform |

`useAppHotkeyList` reads declarations from `HotkeysProvider`, so mount a provider with `appHotkeys` above it. If you mix declared app hotkeys with local component hotkeys, combine both lists by filtering out registrations that already have `options.appHotkeyId`:

```tsx
const undeclared = useHotkeyRegistrations().filter(
  (reg) => reg.options.appHotkeyId === undefined && reg.options.meta?.name,
)
```

## Group the list

Group items by `meta.group` for scannable sections:

```tsx
function CheatSheet() {
  const items = useAppHotkeyList()
  const groups = [...new Set(items.map((item) => item.appHotkey.meta?.group))]

  return groups.map((group) => (
    <section key={group ?? 'other'}>
      <h3>{group ?? 'Other'}</h3>
      <ul>
        {items
          .filter((item) => item.appHotkey.meta?.group === group)
          .map(({ appHotkey }) => (
            <li key={appHotkey.id}>...</li>
          ))}
      </ul>
    </section>
  ))
}
```

To style individual keys as separate `<kbd>` badges, pass `parts: true` to `formatForDisplay`. See [Render individual keycaps](./formatting-display#render-individual-keycaps).

On a page with `dir="rtl"`, set `dir="ltr"` on the `<kbd>` that holds a label, or on the element that wraps the keycaps, so the browser keeps the keys in order. See [Keep labels in order on right-to-left pages](./formatting-display#keep-labels-in-order-on-right-to-left-pages).

## Open the cheat sheet with a hotkey

Wrap your cheat sheet dialog in an `exclusive` scope so pressing a shortcut while reading the help list doesn't trigger actions behind the modal:

```tsx
import { useState } from 'preact/hooks'
import {
  HotkeysProvider,
  useAppHotkeys,
  useHotkey,
  useHotkeys,
} from '@tanstack/preact-hotkeys'

// Declared with defineAppHotkeys:
// 'help.shortcuts': { hotkey: 'Mod+/', meta: { name: 'Keyboard shortcuts', group: 'Help' } }

function App() {
  const appHotkeys = useAppHotkeys()
  const [isOpen, setIsOpen] = useState(false)

  useHotkey(appHotkeys['help.shortcuts'], () => setIsOpen(true))

  return (
    <>
      <Main />
      {isOpen && (
        <HotkeysProvider scope="cheat-sheet" exclusive>
          <CheatSheetDialog onClose={() => setIsOpen(false)} />
        </HotkeysProvider>
      )}
    </>
  )
}

function CheatSheetDialog({ onClose }: { onClose: () => void }) {
  const appHotkeys = useAppHotkeys()

  useHotkeys([
    { hotkey: 'Escape', callback: onClose },
    // Page hotkeys pause while exclusive is active, so register toggle inside too
    { hotkey: appHotkeys['help.shortcuts'], callback: onClose },
  ])

  return (
    <div role="dialog" aria-label="Keyboard shortcuts">
      <CheatSheet />
    </div>
  )
}
```

A few details to keep in mind:

- Register the toggle hotkey inside the dialog as well so pressing the same keys closes it cleanly, since `exclusive` suspends the outer registration.
- `useAppHotkeyList` still shows every app hotkey while open. Items from the page behind it report `'suspended'`. To let background shortcuts keep working, omit `exclusive`. See [Exclusive scopes](./hotkeys-provider-and-scopes#exclusive-scopes).
- If you bind `?` to open your cheat sheet, remember single-key shortcuts need a way to turn them off or remap them for accessibility. See [Single-key shortcuts need an off switch](../../../guides/sensible-defaults.md#single-key-shortcuts-need-an-off-switch).

See the [Kitchen Sink example](../examples/kitchen-sink) for a complete grouped cheat sheet with live statuses and rebinding.
