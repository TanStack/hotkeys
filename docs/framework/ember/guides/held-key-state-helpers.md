---
title: Track Held Keys and Modifier State in Ember
id: held-key-state-helpers
description: Track which keys are currently held down in Ember, distinguish left and right modifiers, and read held key state inside event handlers without extra updates.
redirect_from:
  - framework/ember/guides/key-state-tracking
---

Held-key utilities let your UI react while the user holds keys down, such as swapping a button from "Move to trash" to "Delete permanently" while `Shift` is held, or rendering a live key display. To reveal shortcut badges while holding a modifier, see [Hotkey Hints](./hotkey-hints).

Pass the component (`this`) as the owner of each utility. Each returns an object with a tracked `value` and releases its subscription when the owner is destroyed.

## Show all held keys

`useHeldKeys(this)` returns every currently held key in press order (for example, `['Control', 'Shift', 'A']`):

```gts
import Component from '@glimmer/component'
import { useHeldKeys } from '@tanstack/ember-hotkeys'

export default class KeyDisplay extends Component {
  heldKeys = useHeldKeys(this)

  get label() {
    const keys = this.heldKeys.value
    return keys.length > 0 ? `Held: ${keys.join(' + ')}` : 'No keys held'
  }

  <template>
    <div>{{this.label}}</div>
  </template>
}
```

To format held keys with platform labels (`Shift` to `⇧` on macOS, `Escape` to `Esc`), wrap each raw key string as `{ key }` when passing it to `formatForDisplay`.

## React to a single key

When a component only cares about one key, call `useKeyHold(this, key)`. Its `value` updates only when that key's state changes, and `key` also accepts a getter function for dynamic keys:

```gts
import Component from '@glimmer/component'
import { fn } from '@ember/helper'
import { on } from '@ember/modifier'
import { useKeyHold } from '@tanstack/ember-hotkeys'

interface FileItemSignature {
  Args: { file: File }
}

export default class FileItem extends Component<FileItemSignature> {
  isShiftHeld = useKeyHold(this, 'Shift')

  <template>
    <div>
      <span>{{@file.name}}</span>
      {{#if this.isShiftHeld.value}}
        <button type="button" {{on 'click' (fn permanentlyDelete @file)}}>
          Delete permanently
        </button>
      {{else}}
        <button type="button" {{on 'click' (fn moveToTrash @file)}}>
          Move to trash
        </button>
      {{/if}}
    </div>
  </template>
}
```

Letters match case-insensitively (`'a'` and `'A'` are identical), while named keys are case-sensitive (`'Shift'`, `'Escape'`).

## Distinguish left and right modifiers

`useHeldKeyCodes(this)` maps each held key name to its physical `event.code`, letting you tell `ShiftLeft` apart from `ShiftRight`:

```gts
import Component from '@glimmer/component'
import { useHeldKeyCodes } from '@tanstack/ember-hotkeys'

export default class ModifierSides extends Component {
  heldCodes = useHeldKeyCodes(this) // e.g. value: { Shift: 'ShiftLeft', Control: 'ControlRight' }

  get isRightShiftHeld() {
    return this.heldCodes.value.Shift === 'ShiftRight'
  }

  <template>
    {{#if this.isRightShiftHeld}}
      <p>Right Shift is held</p>
    {{/if}}
  </template>
}
```

## Read held keys without subscribing to updates

Inside click or canvas handlers where you only need to check key state at the moment of the event, read the shared tracker from `getKeyStateTracker()`:

```gts
import Component from '@glimmer/component'
import { on } from '@ember/modifier'
import { getKeyStateTracker } from '@tanstack/ember-hotkeys'

export default class Canvas extends Component {
  tracker = getKeyStateTracker()

  onClick = () => {
    if (this.tracker.isKeyHeld('Space')) startPanning()
    else if (this.tracker.isAnyKeyHeld(['Shift', 'Control'])) addToSelection()
    else select()
  }

  <template>
    <canvas {{on 'click' this.onClick}}></canvas>
  </template>
}
```

Call `getKeyStateTracker()` during component construction or field initialization so it starts listening before the user holds a key. The tracker also provides `getHeldKeys()` and `areAllKeysHeld(keys)`. Never destroy the shared tracker when a component is destroyed, because all held-key utilities share the same instance. For simple modifier checks in mouse or wheel events, the native event's `shiftKey`, `altKey`, `metaKey`, and `ctrlKey` properties are already available.

## Automatic stuck-key protection

Browsers frequently drop `keyup` events when focus leaves the page or when OS shortcuts run. TanStack Hotkeys guards against stuck held keys automatically:

- **Focus loss and context menus:** switching apps (`Command+Tab`) or hiding the tab clears held state. Opening a native context menu releases every held key except modifiers that are still down. Custom context menus that call `preventDefault()` on `contextmenu` keep held state intact.
- **macOS `Command` release:** releasing `Command` on macOS clears other held keys, because macOS swallows `keyup` events for keys released while `Command` is down.
- **Swallowed modifier keyups:** OS shortcuts that steal a `keyup` without blurring the window (such as macOS `Cmd+Shift+4` screenshots) resync on the next keyboard or mouse event.

## Need Caps Lock or Num Lock?

Lock keys toggle on and off rather than staying physically held, so `useKeyHold(this, 'CapsLock').value` is only `true` while the key is pressed down. To check whether Caps Lock, Num Lock, or Scroll Lock is active, see [Lock Keys](./key-lock-state).

See the [useHeldKeys example](../examples/useHeldKeys) and [useKeyHold example](../examples/useKeyHold).
