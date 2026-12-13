---
title: Show Keyboard Shortcut Hints in Alpine
id: hotkey-hints
description: Reveal keyboard shortcut hints next to buttons in Alpine while the user holds a modifier key or is partway through a key sequence, using createHotkeyHint.
---

Showing `<kbd>` badges on every button can clutter a toolbar. `createHotkeyHint` lets you keep buttons clean by default and reveal each shortcut badge only while the user holds one of its modifier keys or is partway through its sequence.

`createHotkeyHint` is a display helper only; it does not register a shortcut on its own, so pair it with `createHotkey` or `createHotkeys`.

## Show a hint next to a button

```ts
import Alpine from 'alpinejs'
import { createHotkeysScope } from '@tanstack/alpine-hotkeys'

const saveHotkey = 'Mod+S'

Alpine.data('saveButton', () => {
  const hotkeys = createHotkeysScope()
  const formatForDisplay = hotkeys.createFormatForDisplay()
  hotkeys.createHotkey(saveHotkey, () => save())
  const hint = hotkeys.createHotkeyHint(saveHotkey)

  return {
    get label() {
      return formatForDisplay(saveHotkey)
    },
    get showHint() {
      return hint.value
    },
    save,
    destroy() {
      hotkeys.destroy()
    },
  }
})
```

```html
<button x-data="saveButton" type="button" @click="save()">
  Save <kbd x-show="showHint" x-text="label"></kbd>
</button>
```

Holding `Command` on macOS or `Control` on Windows and Linux for a moment reveals `Save ⌘ S` or `Save Ctrl+S`, and releasing the modifier (or leaving the window) hides it again. On right-to-left pages, add `dir="ltr"` to the `<kbd>` element so symbols stay in order (see [Formatting & Display](./formatting-display#keep-labels-in-order-on-right-to-left-pages)).

## How hints decide when to appear

By default, a hint shows for either of these reasons:

- **The user holds one of its modifiers.** For `'Alt+Shift+[KeyK]'`, holding `Alt`, `Shift`, or both shows the hint. Holding an extra modifier, such as `Control+Alt`, hides it.
- **The user has started its sequence.** After `G`, the hint for `['G', 'I']` shows until the sequence completes, another key resets it, or its [`timeout`](./sequences) passes. No modifier needs to be held.

Pass `{ exact: true }` when you want a held modifier to show the hint only when *every* required modifier is held at once:

```ts
const hint = hotkeys.createHotkeyHint('Alt+Shift+[KeyK]', { exact: true }) // Requires Alt AND Shift
```

These rules keep hints accurate to what can fire:

- **Only registered hotkeys that can fire show hints.** The hotkey needs at least one enabled registration in an active [scope](./hotkey-manager#activate-a-scope). For element-targeted hotkeys, focus must also be inside that element.
- **Single keys show no hint.** Hotkeys without a modifier, such as `Escape`, show one only in the [modes that always show hints](#always-show-hints-or-turn-them-off). `AltGr` never shows hints, because it types characters.
- **Text fields don't hide hints.** While focus is in an input, hints still show for hotkeys that don't fire there, such as `K`.
- **A sequence that starts with a modifier shows for both reasons.** The hint for `['Mod+K', 'Mod+C']` shows while `Mod` is held, and again after `Mod+K`.
- **Labels and keys use the same platform.** Hints use the owner's `platform`. If a hotkey sets its own `platform`, pass the same `platform` to the hint. Both the hotkey and options also accept getters.

### Change the delay

Hints wait 250 milliseconds before they show, so a shortcut the user already knows doesn't flash hints across the page. Pressing another key during that time, such as the `S` in `Mod+S`, keeps hints hidden until every modifier is released. Once hints are visible, they follow the held keys without waiting again.

Pass `delay` to wait a different number of milliseconds, or `0` to show the hint at once:

```ts
const hint = hotkeys.createHotkeyHint('Mod+S', { delay: 0 })
```

A sequence waits once, after its first step. With the default `timeout` of 1000 milliseconds, the hint for `['G', 'I']` is visible for the last 750. Raise the sequence's `timeout` to give people longer to read it. If `timeout` is shorter than the delay, the hint never shows. `delay` is read once, when the hint is created.

To change `delay`, `exact`, or `platform` for every hint, pass `hotkeyHint` to `createHotkeysScope`:

```ts
const hotkeys = createHotkeysScope({ hotkeyHint: { delay: 400 } })
```

## Show what the user can press next

`createHotkeyHints` lists every registration whose hint is visible in its `hotkeys` property, app hotkeys and one-off hotkeys alike. Use it to build a panel that appears when the user pauses partway through a sequence, or a list of what the held modifier can do:

```ts
import Alpine from 'alpinejs'
import { createHotkeysScope } from '@tanstack/alpine-hotkeys'

Alpine.data('nextKeys', () => {
  const hotkeys = createHotkeysScope()
  const formatForDisplay = hotkeys.createFormatForDisplay()
  const hints = hotkeys.createHotkeyHints()

  return {
    formatForDisplay,
    get hints() {
      return hints.hotkeys
    },
    destroy() {
      hotkeys.destroy()
    },
  }
})
```

```html
<ul x-data="nextKeys">
  <template x-for="hint in hints" :key="hint.id">
    <li>
      <kbd x-text="formatForDisplay(hint.hotkey)"></kbd>
      <span x-text="hint.options.meta?.name"></span>
    </li>
  </template>
</ul>
```

With `['G', 'I']` and `['G', 'S']` registered, pressing `G` and pausing lists both. Completing a sequence, pressing a key that isn't in one, or waiting out the `timeout` clears the list.

Each item is a registration, with the same fields as in a [cheat sheet](./cheat-sheet-ui-helpers#list-the-hotkeys-on-screen). For a sequence, `matchedStepCount` is the number of steps already pressed, so a label can dim them. [Alternates](./hotkeys#add-more-hotkeys-for-one-action) are left out, so each action appears once. It accepts `delay` and `exact`, and matches each registration on its own platform.

## Always show hints, or turn them off

The hint mode decides when hints show across the whole app:

| Mode | When hints show | Which hotkeys |
| --- | --- | --- |
| `'off'` | Never | None |
| `'matching'` (default) | While a modifier is held or a sequence is in progress | The ones that can fire |
| `'active'` | Always | The ones that can fire |
| `'all'` | Always | Every registered hotkey |

`'all'` includes hotkeys that are disabled, suspended by a scope or a user setting, or on an element without focus. Use it to show the shortcuts of the whole page from a [cheat sheet](./cheat-sheet-ui-helpers#show-every-shortcut-on-the-page), even one whose exclusive scope suspends them. Hotkeys that nothing registers, and app hotkeys the user unbound, show no hint in any mode.

`createHotkeyHintMode` returns an object with a reactive `value` that you can read and assign:

```ts
import Alpine from 'alpinejs'
import { createHotkeysScope } from '@tanstack/alpine-hotkeys'

Alpine.data('showAllHints', () => {
  const hotkeys = createHotkeysScope()
  const mode = hotkeys.createHotkeyHintMode()

  return {
    get showAll() {
      return mode.value === 'all'
    },
    set showAll(checked) {
      mode.value = checked ? 'all' : 'matching'
    },
    destroy() {
      hotkeys.destroy()
    },
  }
})
```

```html
<label x-data="showAllHints">
  <input type="checkbox" x-model="showAll" />
  Always show shortcuts
</label>
```

Outside components, call `setHotkeyHintMode('all')`.

The mode starts as `'matching'` each time the page loads. To keep the user's choice, save it when it changes and call `setHotkeyHintMode` with the saved mode when the app starts.

## Hints for App (Global) Hotkeys

Pass an [App (Global) Hotkey](./app-hotkeys) via a getter so hints stay in sync whenever users rebind or unbind shortcuts. A small shared `hint` component keeps toolbars tidy:

```ts
import Alpine from 'alpinejs'
import { createHotkeysScope } from '@tanstack/alpine-hotkeys'
import type { AppHotkeyId } from '@tanstack/alpine-hotkeys'

Alpine.data('hint', (id: AppHotkeyId) => {
  const hotkeys = createHotkeysScope()
  const formatForDisplay = hotkeys.createFormatForDisplay()
  const appHotkeys = hotkeys.createAppHotkeys()
  const hint = hotkeys.createHotkeyHint(() => appHotkeys.value[id])

  return {
    get label() {
      const { hotkey } = appHotkeys.value[id]
      return hint.value && hotkey ? formatForDisplay(hotkey) : ''
    },
    destroy() {
      hotkeys.destroy()
    },
  }
})

Alpine.data('toolbar', () => {
  const hotkeys = createHotkeysScope()
  const appHotkeys = hotkeys.createAppHotkeys()
  hotkeys.createHotkey(
    () => appHotkeys.value['doc.save'],
    () => save(),
  )

  return {
    save,
    destroy() {
      hotkeys.destroy()
    },
  }
})
```

```html
<div x-data="toolbar">
  <button type="button" @click="save()">
    Save <kbd x-data="hint('doc.save')" x-show="label" x-text="label"></kbd>
  </button>
</div>
```

## Check held modifiers outside Alpine components

Outside Alpine components (such as canvas draw loops), combine `matchesHeldModifiers` with `getKeyStateTracker()` and `getHotkeyManager().hasActiveRegistration()`:

```ts
import {
  getHotkeyManager,
  getKeyStateTracker,
  matchesHeldModifiers,
} from '@tanstack/alpine-hotkeys'

const tracker = getKeyStateTracker()

const showHint =
  matchesHeldModifiers('Mod+S', tracker.getHeldKeys()) &&
  getHotkeyManager().hasActiveRegistration('Mod+S')
```

See [Held Keys](./held-key-state-helpers) for more on `getKeyStateTracker`, and explore live hints in the [Kitchen Sink example](../examples/kitchen-sink) and [createHeldKeys example](../examples/createHeldKeys).
