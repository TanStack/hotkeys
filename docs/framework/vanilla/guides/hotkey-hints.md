---
title: Show Keyboard Shortcut Hints
id: hotkey-hints
description: Reveal keyboard shortcut hints next to buttons with plain JavaScript while the user holds a modifier key or is partway through a key sequence, using the hotkey hint store.
---

Showing `<kbd>` badges on every button can clutter a toolbar. A hint keeps buttons clean by default and reveals each shortcut badge only while the user holds one of its modifier keys or is partway through its sequence.

The hint store from `getHotkeyHintStore()` tracks the hint mode, the held keys, and the sequences in progress. It does not register shortcuts, so register them with `getHotkeyManager().register` as usual.

## Decide whether a hint shows

The store's state says what the user is doing. To decide whether one hotkey's hint shows, check that state against the hotkey and ask the manager whether the hotkey can fire. This function follows the same rules the framework adapters use:

```ts
// hints.ts
import {
  areHotkeysEqual,
  getHotkeyManager,
  matchesHeldModifiers,
  resolveHotkeys,
} from '@tanstack/hotkeys'
import type {
  AppHotkey,
  HotkeyHintOptions,
  HotkeyHintState,
  HotkeyRegistration,
  RegisterableHotkey,
} from '@tanstack/hotkeys'

export function isHintVisible(
  hotkey: RegisterableHotkey | null | undefined,
  state: HotkeyHintState,
  options: HotkeyHintOptions = {},
  appHotkey?: AppHotkey,
): boolean {
  // The hotkey the label shows, not one of its alternates
  const shown = resolveHotkeys(hotkey, options.platform)[0]
  if (!shown || state.mode === 'off') return false
  const manager = getHotkeyManager()
  const registrations = manager.registrations.state
  const isHinted = (registration: HotkeyRegistration | undefined) =>
    !!registration &&
    (!appHotkey || registration.options.appHotkeyId === appHotkey.id) &&
    areHotkeysEqual(registration.hotkey, shown, registration.options.platform)

  if (state.mode === 'all') return [...registrations.values()].some(isHinted)
  const sequenceStarted = state.startedSequences.some((id) =>
    isHinted(registrations.get(id)),
  )
  return (
    (state.mode === 'active' ||
      matchesHeldModifiers(shown, state.heldKeys, options) ||
      sequenceStarted) &&
    manager.hasActiveRegistration(shown, appHotkey)
  )
}
```

## Show a hint next to a button

Subscribe to the hint store and to the manager's registrations, and update the badge whenever either changes:

```ts
import {
  formatForDisplay,
  getHotkeyHintStore,
  getHotkeyManager,
} from '@tanstack/hotkeys'
import { isHintVisible } from './hints'

const saveHotkey = 'Mod+S'
const manager = getHotkeyManager()
const hints = getHotkeyHintStore()

const button = document.querySelector<HTMLButtonElement>('#save')!
const keycap = document.createElement('kbd')
keycap.textContent = formatForDisplay(saveHotkey)
button.append(' ', keycap)

const handle = manager.register(saveHotkey, () => saveDocument())

function update() {
  keycap.hidden = !isHintVisible(saveHotkey, hints.state)
}

const subscriptions = [
  hints.subscribe(update),
  manager.registrations.subscribe(update),
]
update()

// When the button goes away
subscriptions.forEach((subscription) => subscription.unsubscribe())
handle.unregister()
```

Holding `Command` on macOS or `Control` on Windows and Linux for a moment reveals `Save ⌘ S` or `Save Ctrl+S`. Releasing the modifier, or leaving the window, hides it again. On right-to-left pages, add `dir="ltr"` to the `<kbd>` element so symbols stay in order (see [Formatting & Display](./formatting-display#keep-labels-in-order-on-right-to-left-pages)).

The hint store follows key presses only while something subscribes to it. The first subscription starts it, and the last `unsubscribe()` stops it and clears its timers. Reading `hints.state` without a subscription returns a snapshot, and its delay never passes, so always subscribe before you read it.

## How hints decide when to appear

By default, a hint shows for either of these reasons:

- **The user holds one of its modifiers.** For `'Alt+Shift+[KeyK]'`, holding `Alt`, `Shift`, or both shows the hint. Holding an extra modifier, such as `Control+Alt`, hides it.
- **The user has started its sequence.** After `G`, the hint for `['G', 'I']` shows until the sequence completes, another key resets it, or its [`timeout`](./sequences) passes. No modifier needs to be held.

Pass `{ exact: true }` when you want a held modifier to show the hint only when _every_ required modifier is held at once:

```ts
isHintVisible('Alt+Shift+[KeyK]', hints.state, { exact: true }) // Requires Alt AND Shift
```

These rules keep hints accurate to what can fire:

- **Only registered hotkeys that can fire show hints.** The hotkey needs at least one enabled registration in an active [scope](./hotkey-manager#activate-a-scope). For element-targeted hotkeys, focus must also be inside that element. The hint store publishes a new state when focus moves into or out of a target, so `update` runs again.
- **Single keys show no hint.** Hotkeys without a modifier, such as `Escape`, show one only in the [modes that always show hints](#always-show-hints-or-turn-them-off). `AltGr` never shows hints, because it types characters.
- **Text fields don't hide hints.** While focus is in an input, hints still show for hotkeys that don't fire there, such as `K`.
- **A sequence that starts with a modifier shows for both reasons.** The hint for `['Mod+K', 'Mod+C']` shows while `Mod` is held, and again after `Mod+K`.
- **Labels and keys use the same platform.** If a hotkey sets `platform`, pass the same `platform` in the hint options and to `formatForDisplay`.

An `enabled` getter that changes its result does not notify subscribers. If a hint depends on one, call `update()` yourself after the state it reads changes.

### Change the delay

Hints wait 250 milliseconds before they show, so a shortcut the user already knows doesn't flash hints across the page. Pressing another key during that time, such as the `S` in `Mod+S`, keeps hints hidden until every modifier is released. Once hints are visible, they follow the held keys without waiting again.

Pass a delay in milliseconds to `getHotkeyHintStore`, or `0` to show hints at once:

```ts
const hints = getHotkeyHintStore(0)
```

Every call with the same delay returns the same store, so hints with the same delay show together. A sequence waits once, after its first step. With the default `timeout` of 1000 milliseconds, the hint for `['G', 'I']` is visible for the last 750. Raise the sequence's `timeout` to give people longer to read it. If `timeout` is shorter than the delay, the hint never shows.

## Show what the user can press next

To build a panel that appears when the user pauses partway through a sequence, or a list of what the held modifier can do, filter the manager's registrations with the hint state. `toHotkeyRegistrationView` gives each registration its `status`, `meta`, and sequence progress:

```ts
import {
  formatForDisplay,
  getHotkeyHintStore,
  getHotkeyManager,
  matchesHeldModifiers,
  toHotkeyRegistrationView,
} from '@tanstack/hotkeys'
import type { HotkeyRegistrationView } from '@tanstack/hotkeys'

const manager = getHotkeyManager()
const hints = getHotkeyHintStore()
const list = document.querySelector<HTMLUListElement>('#next-keys')!

function isVisible(view: HotkeyRegistrationView): boolean {
  const { mode, heldKeys, startedSequences } = hints.state
  if (mode === 'off' || view.alternateOf !== undefined) return false
  if (mode === 'all') return true
  const target = view.target
  const focused =
    !(target instanceof HTMLElement) || target.contains(document.activeElement)
  return (
    view.status === 'active' &&
    focused &&
    (mode === 'active' ||
      startedSequences.includes(view.id) ||
      matchesHeldModifiers(view.hotkey, heldKeys, {
        platform: view.options.platform,
      }))
  )
}

function render() {
  const visible = [...manager.registrations.state.values()]
    .map(toHotkeyRegistrationView)
    .filter(isVisible)
  list.replaceChildren(
    ...visible.map((view) => {
      const item = document.createElement('li')
      const keycap = document.createElement('kbd')
      keycap.textContent = formatForDisplay(view.hotkey, {
        platform: view.options.platform,
      })
      item.append(keycap, ` ${view.options.meta?.name ?? ''}`)
      return item
    }),
  )
}

const subscriptions = [
  hints.subscribe(render),
  manager.registrations.subscribe(render),
]
render()

// Later, when the list goes away
subscriptions.forEach((subscription) => subscription.unsubscribe())
```

With `['G', 'I']` and `['G', 'S']` registered, pressing `G` and pausing lists both. Completing a sequence, pressing a key that isn't in one, or waiting out the `timeout` clears the list.

Each view has the same fields as in a [cheat sheet](./cheat-sheet-ui-helpers#list-the-hotkeys-on-screen). For a sequence, `matchedStepCount` is the number of steps already pressed, so a label can dim them. The filter leaves out [alternates](./hotkeys#add-more-hotkeys-for-one-action), so each action appears once. The focus check reads `document.activeElement`, so for a target inside a shadow root, follow `shadowRoot.activeElement` down as well.

## Always show hints, or turn them off

The hint mode decides when hints show across the whole app:

| Mode | When hints show | Which hotkeys |
| --- | --- | --- |
| `'off'` | Never | None |
| `'matching'` (default) | While a modifier is held or a sequence is in progress | The ones that can fire |
| `'active'` | Always | The ones that can fire |
| `'all'` | Always | Every registered hotkey |

`'all'` includes hotkeys that are disabled, suspended by a scope or a user setting, or on an element without focus. Use it to show the shortcuts of the whole page from a [cheat sheet](./cheat-sheet-ui-helpers#show-every-shortcut-on-the-page), even one whose exclusive scope suspends them. Hotkeys that nothing registers show no hint in any mode.

Set the mode with `setHotkeyHintMode`. Read the current mode from the store of `getHotkeyHintModeSetting()`, and subscribe to it to keep a control in sync:

```ts
import { getHotkeyHintModeSetting, setHotkeyHintMode } from '@tanstack/hotkeys'

const checkbox = document.querySelector<HTMLInputElement>('#show-all-hints')!
const mode = getHotkeyHintModeSetting().store

checkbox.checked = mode.state === 'all'
mode.subscribe((value) => {
  checkbox.checked = value === 'all'
})

checkbox.addEventListener('change', () => {
  setHotkeyHintMode(checkbox.checked ? 'all' : 'matching')
})
```

```html
<label>
  <input type="checkbox" id="show-all-hints" />
  Always show shortcuts
</label>
```

The mode starts as `'matching'` each time the page loads. To keep the user's choice, save it when it changes and call `setHotkeyHintMode` with the saved mode when the app starts.

## Hints for App (Global) Hotkeys

For an [App (Global) Hotkey](./app-hotkeys), check the hint against its current binding, so hints stay in sync when users rebind or unbind shortcuts. Read the binding from the `AppHotkeysStore` that `provideAppHotkeys` returned at startup ([Provide app hotkeys](./app-hotkeys#provide-app-hotkeys)), and subscribe to that store as well:

```ts
import {
  formatForDisplay,
  getHotkeyHintStore,
  getHotkeyManager,
} from '@tanstack/hotkeys'
import { isHintVisible } from './hints'
import { appHotkeysStore } from './main'

const hints = getHotkeyHintStore()
const keycap = document.querySelector<HTMLElement>('#save kbd')!

function update() {
  const appHotkey = appHotkeysStore.appHotkeys['doc.save']
  const binding = appHotkey.hotkey
  // Pass the app hotkey so another action on the same keys doesn't show this hint
  keycap.hidden = !isHintVisible(binding, hints.state, {}, appHotkey)
  keycap.textContent = binding ? formatForDisplay(binding) : ''
}

const subscriptions = [
  hints.subscribe(update),
  getHotkeyManager().registrations.subscribe(update),
  appHotkeysStore.store.subscribe(update),
]
update()

// Later, when the button goes away
subscriptions.forEach((subscription) => subscription.unsubscribe())
```

An unbound app hotkey has a `null` binding, so its hint stays hidden.

## Check held modifiers on their own

Where you redraw on your own schedule (such as a canvas draw loop), skip the hint store and its delay. Combine `matchesHeldModifiers` with `getKeyStateTracker()` and `getHotkeyManager().hasActiveRegistration()`:

```ts
import {
  getHotkeyManager,
  getKeyStateTracker,
  matchesHeldModifiers,
} from '@tanstack/hotkeys'

const tracker = getKeyStateTracker()

const showHint =
  matchesHeldModifiers('Mod+S', tracker.getHeldKeys()) &&
  getHotkeyManager().hasActiveRegistration('Mod+S')
```

See [Held Keys](./held-key-state-helpers) for more on `getKeyStateTracker`.
