---
title: Track Held Keys and Modifier State in Angular
id: held-key-state-helpers
description: Track which keys are currently held down in Angular, distinguish left and right modifiers, and read held key state inside event handlers without extra updates.
redirect_from:
  - framework/angular/guides/key-state-tracking
---

Held-key helpers let your UI react while the user holds keys down, such as swapping a button from "Move to trash" to "Delete permanently" while `Shift` is held, or rendering a live key display. To reveal shortcut badges while holding a modifier, see [Hotkey Hints](./hotkey-hints).

Each function returns a `Signal` and must be called in an injection context (such as a field initializer or constructor).

## Show all held keys

`injectHeldKeys()` returns a signal of every currently held key in press order (for example, `['Control', 'Shift', 'A']`):

```ts
import { Component } from '@angular/core'
import { injectHeldKeys } from '@tanstack/angular-hotkeys'

@Component({
  selector: 'app-key-display',
  template: `
    <div>
      {{
        heldKeys().length > 0
          ? 'Held: ' + heldKeys().join(' + ')
          : 'No keys held'
      }}
    </div>
  `,
})
export class KeyDisplayComponent {
  readonly heldKeys = injectHeldKeys()
}
```

To format held keys with platform labels (`Shift` to `⇧` on macOS, `Escape` to `Esc`), wrap each raw key string as `{ key }` when passing it to `formatForDisplay`.

## React to a single key

When a component only cares about one key, call `injectKeyHold(key)`. It returns a boolean signal that updates only when that key's state changes (and accepts a getter if the key itself changes):

```ts
import { Component, input } from '@angular/core'
import { injectKeyHold } from '@tanstack/angular-hotkeys'

@Component({
  selector: 'app-file-item',
  template: `
    <div>
      <span>{{ file().name }}</span>
      @if (isShiftHeld()) {
        <button (click)="permanentlyDelete(file())">Delete permanently</button>
      } @else {
        <button (click)="moveToTrash(file())">Move to trash</button>
      }
    </div>
  `,
})
export class FileItemComponent {
  readonly file = input.required<File>()
  readonly isShiftHeld = injectKeyHold('Shift')
}
```

Letters match case-insensitively (`'a'` and `'A'` are identical), while named keys are case-sensitive (`'Shift'`, `'Escape'`).

## Distinguish left and right modifiers

`injectHeldKeyCodes()` returns a signal mapping each held key name to its physical `event.code`, letting you tell `ShiftLeft` apart from `ShiftRight`:

```ts
import { Component } from '@angular/core'
import { injectHeldKeyCodes } from '@tanstack/angular-hotkeys'

@Component({
  selector: 'app-modifier-sides',
  template: `
    @if (heldCodes()['Shift'] === 'ShiftRight') {
      <p>Right Shift is held</p>
    }
  `,
})
export class ModifierSidesComponent {
  readonly heldCodes = injectHeldKeyCodes() // e.g. { Shift: 'ShiftLeft', Control: 'ControlRight' }
}
```

## Read held keys without subscribing to signal updates

Inside click or canvas handlers where you only need to check key state at the moment of the event, read the shared tracker from `getKeyStateTracker()`:

```ts
import { Component } from '@angular/core'
import { getKeyStateTracker } from '@tanstack/angular-hotkeys'

@Component({
  selector: 'app-canvas',
  template: `<canvas (click)="onClick()"></canvas>`,
})
export class CanvasComponent {
  private readonly tracker = getKeyStateTracker()

  onClick() {
    if (this.tracker.isKeyHeld('Space')) this.startPanning()
    else if (this.tracker.isAnyKeyHeld(['Shift', 'Control'])) this.addToSelection()
    else this.select()
  }
}
```

Call `getKeyStateTracker()` when the component is created so it starts listening before the user holds a key. The tracker also provides `getHeldKeys()` and `areAllKeysHeld(keys)`. Never destroy the shared tracker on component destroy, because all held-key helpers share the same instance. For simple modifier checks in mouse or wheel events, the native event's `shiftKey`, `altKey`, `metaKey`, and `ctrlKey` properties are already available.

## Automatic stuck-key protection

Browsers frequently drop `keyup` events when focus leaves the page or when OS shortcuts run. TanStack Hotkeys guards against stuck held keys automatically:

- **Focus loss and context menus:** switching apps (`Command+Tab`) or hiding the tab clears held state. Opening a native context menu releases every held key except modifiers that are still down. Custom context menus that call `preventDefault()` on `contextmenu` keep held state intact.
- **macOS `Command` release:** releasing `Command` on macOS clears other held keys, because macOS swallows `keyup` events for keys released while `Command` is down.
- **Swallowed modifier keyups:** OS shortcuts that steal a `keyup` without blurring the window (such as macOS `Cmd+Shift+4` screenshots) resync on the next keyboard or mouse event.

## Need Caps Lock or Num Lock?

Lock keys toggle on and off rather than staying physically held, so `injectKeyHold('CapsLock')()` is only `true` while the key is pressed down. To check whether Caps Lock, Num Lock, or Scroll Lock is active, see [Lock Keys](./key-lock-state).

See the [injectHeldKeys example](../examples/injectHeldKeys) and [injectKeyHold example](../examples/injectKeyHold).
