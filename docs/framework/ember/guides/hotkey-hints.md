---
title: Show Keyboard Shortcut Hints While a Modifier Is Held in Ember
id: hotkey-hints
description: Reveal keyboard shortcut hints next to buttons in Ember while the user holds a modifier key, using useHotkeyHint.
---

Showing `<kbd>` badges on every button can clutter a toolbar. `useHotkeyHint` lets you keep buttons clean by default and reveal each shortcut badge only while the user holds one of its modifier keys.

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

Holding `Command` on macOS or `Control` on Windows and Linux reveals `Save ⌘ S` or `Save Ctrl+S`, and releasing the modifier (or leaving the window) hides it again. On right-to-left pages, add `dir="ltr"` to the `<kbd>` element so symbols stay in order (see [Formatting & Display](./formatting-display#keep-labels-in-order-on-right-to-left-pages)).

## How hints decide when to appear

By default, holding **any** modifier belonging to a shortcut shows its hint. For `'Alt+Shift+[KeyK]'`, holding `Alt`, `Shift`, or both shows the hint, while holding an extra modifier (such as `Control+Alt`) hides it so only matching combinations stay visible.

Pass `{ exact: true }` when you want the hint to appear only when *every* required modifier is held at once:

```ts
hint = useHotkeyHint(this, 'Alt+Shift+[KeyK]', { exact: true }) // Requires Alt AND Shift
```

Both the hotkey and the options argument can also be getter functions so `useHotkeyHint` tracks changing component state or arguments.

A few built-in rules keep hints accurate to what can actually fire:

- **Modifier shortcuts only:** unmodified hotkeys like `Escape` or `G` never show hints, and `AltGr` never triggers hints since it types characters.
- **Sequences check the first step:** `useHotkeyHint(this, ['Mod+K', 'Mod+C'])` returns `true` while `Mod` is held.
- **Active registrations only:** the hotkey must have at least one enabled registration in an active [scope](./hotkey-manager#activate-a-scope) (and, for element-targeted hotkeys, focus must be inside that element). If a hotkey overrides `platform`, pass the same `platform` to `useHotkeyHint`.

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
