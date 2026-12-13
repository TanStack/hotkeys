---
title: Show Keyboard Shortcut Hints in Ember
id: hotkey-hints
description: Reveal keyboard shortcut hints next to buttons in Ember while the user holds a modifier key or is partway through a key sequence, using useHotkeyHint.
---

Showing `<kbd>` badges on every button can clutter a toolbar. `useHotkeyHint` lets you keep buttons clean by default and reveal each shortcut badge only while the user holds one of its modifier keys or is partway through its sequence.

`useHotkeyHint` is a display helper only; it does not register a shortcut on its own, so pair it with `useHotkey`, `useHotkeys`, `onHotkey`, or `onHotkeys`.

## Show a hint next to a button

Pass the component (`this`) as the owner so the subscription cleans up on destruction, and read `.value` in your template:

```gts
import Component from '@glimmer/component'
import { on } from '@ember/modifier'
import {
  useFormatForDisplay,
  useHotkey,
  useHotkeyHint,
} from '@tanstack/ember-hotkeys'

const saveHotkey = 'Mod+S'

export default class SaveButton extends Component {
  formatForDisplay = useFormatForDisplay()
  hint = useHotkeyHint(this, saveHotkey)
  save = () => saveDocument()

  <template>
    {{useHotkey saveHotkey this.save}}
    <button type="button" {{on 'click' this.save}}>
      Save
      {{#if this.hint.value}}
        <kbd>{{this.formatForDisplay saveHotkey}}</kbd>
      {{/if}}
    </button>
  </template>
}
```

Holding `Command` on macOS or `Control` on Windows and Linux for a moment reveals `Save ⌘ S` or `Save Ctrl+S`, and releasing the modifier (or leaving the window) hides it again. On right-to-left pages, add `dir="ltr"` to the `<kbd>` element so symbols stay in order (see [Formatting & Display](./formatting-display#keep-labels-in-order-on-right-to-left-pages)).

## How hints decide when to appear

By default, a hint shows for either of these reasons:

- **The user holds one of its modifiers.** For `'Alt+Shift+[KeyK]'`, holding `Alt`, `Shift`, or both shows the hint. Holding an extra modifier, such as `Control+Alt`, hides it.
- **The user has started its sequence.** After `G`, the hint for `['G', 'I']` shows until the sequence completes, another key resets it, or its [`timeout`](./sequences) passes. No modifier needs to be held.

Pass `{ exact: true }` when you want a held modifier to show the hint only when *every* required modifier is held at once:

```ts
hint = useHotkeyHint(this, 'Alt+Shift+[KeyK]', { exact: true }) // Requires Alt AND Shift
```

These rules keep hints accurate to what can fire:

- **Only registered hotkeys that can fire show hints.** The hotkey needs at least one enabled registration in an active [scope](./hotkey-manager#activate-a-scope). For element-targeted hotkeys, focus must also be inside that element.
- **Single keys show no hint.** Hotkeys without a modifier, such as `Escape`, show one only in the [modes that always show hints](#always-show-hints-or-turn-them-off). `AltGr` never shows hints, because it types characters.
- **Text fields don't hide hints.** While focus is in an input, hints still show for hotkeys that don't fire there, such as `K`.
- **A sequence that starts with a modifier shows for both reasons.** The hint for `['Mod+K', 'Mod+C']` shows while `Mod` is held, and again after `Mod+K`.
- **Labels and keys use the same platform.** If a hotkey sets `platform`, or uses a hotkeys scope that does, pass the same `platform` to the hint. Both the hotkey and options can be getter functions that track component state or arguments.

### Change the delay

Hints wait 250 milliseconds before they show, so a shortcut the user already knows doesn't flash hints across the page. Pressing another key during that time, such as the `S` in `Mod+S`, keeps hints hidden until every modifier is released. Once hints are visible, they follow the held keys without waiting again.

Pass `delay` to wait a different number of milliseconds, or `0` to show the hint at once:

```ts
hint = useHotkeyHint(this, 'Mod+S', { delay: 0 })
```

A sequence waits once, after its first step. With the default `timeout` of 1000 milliseconds, the hint for `['G', 'I']` is visible for the last 750. Raise the sequence's `timeout` to give people longer to read it. If `timeout` is shorter than the delay, the hint never shows. `delay` is read once, when the hint is created.

## Show what the user can press next

`useHotkeyHints` lists every registration whose hint is visible in its `hotkeys` property, app hotkeys and one-off hotkeys alike. Use it to build a panel that appears when the user pauses partway through a sequence, or a list of what the held modifier can do:

```gts
import Component from '@glimmer/component'
import { useFormatForDisplay, useHotkeyHints } from '@tanstack/ember-hotkeys'

export default class NextKeys extends Component {
  formatForDisplay = useFormatForDisplay()
  hints = useHotkeyHints(this)

  <template>
    <ul>
      {{#each this.hints.hotkeys key='id' as |hint|}}
        <li>
          <kbd>{{this.formatForDisplay hint.hotkey}}</kbd>
          {{hint.options.meta.name}}
        </li>
      {{/each}}
    </ul>
  </template>
}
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

`useHotkeyHintMode` returns an object with a tracked `value` that you can read and assign:

```gts
import Component from '@glimmer/component'
import { on } from '@ember/modifier'
import { useHotkeyHintMode } from '@tanstack/ember-hotkeys'

export default class ShowAllHints extends Component {
  mode = useHotkeyHintMode(this)

  get isShowingAll() {
    return this.mode.value === 'all'
  }

  change = (event: Event) => {
    const { checked } = event.target as HTMLInputElement
    this.mode.value = checked ? 'all' : 'matching'
  }

  <template>
    <label>
      <input
        type="checkbox"
        checked={{this.isShowingAll}}
        {{on 'change' this.change}}
      />
      Always show shortcuts
    </label>
  </template>
}
```

Outside components, call `setHotkeyHintMode('all')`.

The mode starts as `'matching'` each time the page loads. To keep the user's choice, save it when it changes and call `setHotkeyHintMode` with the saved mode when the app starts.

## Hints for App (Global) Hotkeys

Pass an [App (Global) Hotkey](./app-hotkeys) via a getter so hints stay in sync whenever users rebind or unbind shortcuts. A small shared `<Hint>` component keeps toolbars tidy:

```gts
// hint.gts
import Component from '@glimmer/component'
import {
  useAppHotkeys,
  useFormatForDisplay,
  useHotkeyHint,
} from '@tanstack/ember-hotkeys'
import type { AppHotkeyId } from '@tanstack/ember-hotkeys'

interface HintSignature {
  Args: { id: AppHotkeyId }
}

export default class Hint extends Component<HintSignature> {
  formatForDisplay = useFormatForDisplay()
  appHotkeys = useAppHotkeys(this)
  hint = useHotkeyHint(this, () => this.appHotkeys.value[this.args.id])

  get label() {
    const { hotkey } = this.appHotkeys.value[this.args.id]
    return this.hint.value && hotkey ? this.formatForDisplay(hotkey) : null
  }

  <template>
    {{#if this.label}}<kbd>{{this.label}}</kbd>{{/if}}
  </template>
}
```

```gts
// toolbar.gts
import Component from '@glimmer/component'
import { on } from '@ember/modifier'
import { useAppHotkeys, useHotkey } from '@tanstack/ember-hotkeys'
import Hint from './hint'

export default class Toolbar extends Component {
  appHotkeys = useAppHotkeys(this)
  save = () => saveDocument()

  get saveHotkey() {
    return this.appHotkeys.value['doc.save']
  }

  <template>
    {{useHotkey this.saveHotkey this.save}}
    <button type="button" {{on 'click' this.save}}>
      Save <Hint @id="doc.save" />
    </button>
  </template>
}
```

## Check held modifiers outside Ember

Outside Ember components (such as canvas draw loops), combine `matchesHeldModifiers` with `getKeyStateTracker()` and `getHotkeyManager().hasActiveRegistration()`:

```ts
import {
  getHotkeyManager,
  getKeyStateTracker,
  matchesHeldModifiers,
} from '@tanstack/ember-hotkeys'

const tracker = getKeyStateTracker()

const showHint =
  matchesHeldModifiers('Mod+S', tracker.getHeldKeys()) &&
  getHotkeyManager().hasActiveRegistration('Mod+S')
```

See [Held Keys](./held-key-state-helpers) for more on `getKeyStateTracker`, and explore live hints in the [Kitchen Sink example](../examples/kitchen-sink) and [useHeldKeys example](../examples/useHeldKeys).
