---
title: Track Held Keys and Modifier State in Lit
id: held-key-state-helpers
description: Track which keys are currently held down in Lit, distinguish left and right modifiers, and read held key state inside event handlers without extra updates.
redirect_from:
  - framework/lit/guides/key-state-tracking
---

Held-key controllers let your UI react while the user holds keys down, such as swapping a button from "Move to trash" to "Delete permanently" while `Shift` is held, or rendering a live key display. To reveal shortcut badges while holding a modifier, see [Hotkey Hints](./hotkey-hints).

Each controller adds itself to the host element, requests an update when its value changes, and exposes the current state on `value`.

## Show all held keys

`HeldKeysController` returns every currently held key in press order (for example, `['Control', 'Shift', 'A']`):

```ts
import { LitElement, html } from 'lit'
import { customElement } from 'lit/decorators.js'
import { HeldKeysController } from '@tanstack/lit-hotkeys'

@customElement('key-display')
class KeyDisplay extends LitElement {
  private heldKeys = new HeldKeysController(this)

  render() {
    const keys = this.heldKeys.value
    return html`
      <div>${keys.length > 0 ? `Held: ${keys.join(' + ')}` : 'No keys held'}</div>
    `
  }
}
```

To format held keys with platform labels (`Shift` to `⇧` on macOS, `Escape` to `Esc`), wrap each raw key string as `{ key }` when passing it to `FormatForDisplayController.format`.

## React to a single key

When an element only cares about one key, use `KeyHoldController(this, key)`. Its `value` is a boolean, and it requests a host update only when that key's state changes:

```ts
import { LitElement, html } from 'lit'
import { customElement, property } from 'lit/decorators.js'
import { KeyHoldController } from '@tanstack/lit-hotkeys'

@customElement('file-item')
class FileItem extends LitElement {
  @property({ attribute: false }) file!: File
  private isShiftHeld = new KeyHoldController(this, 'Shift')

  render() {
    return html`
      <div>
        <span>${this.file.name}</span>
        ${this.isShiftHeld.value
          ? html`<button @click=${() => permanentlyDelete(this.file)}>
              Delete permanently
            </button>`
          : html`<button @click=${() => moveToTrash(this.file)}>
              Move to trash
            </button>`}
      </div>
    `
  }
}
```

Pass a getter (such as `() => this.key`) to track a dynamic key that changes across host updates. Letters match case-insensitively (`'a'` and `'A'` are identical), while named keys are case-sensitive (`'Shift'`, `'Escape'`).

## Distinguish left and right modifiers

`HeldKeyCodesController` maps each held key name to its physical `event.code`, letting you tell `ShiftLeft` apart from `ShiftRight`:

```ts
import { LitElement, html, nothing } from 'lit'
import { customElement } from 'lit/decorators.js'
import { HeldKeyCodesController } from '@tanstack/lit-hotkeys'

@customElement('modifier-sides')
class ModifierSides extends LitElement {
  private heldCodes = new HeldKeyCodesController(this) // e.g. { Shift: 'ShiftLeft', Control: 'ControlRight' }

  render() {
    return this.heldCodes.value.Shift === 'ShiftRight'
      ? html`<p>Right Shift is held</p>`
      : nothing
  }
}
```

## Read held keys without subscribing to updates

Inside click or canvas handlers where you only need to check key state at the moment of the event, read the shared tracker from `getKeyStateTracker()`:

```ts
import { LitElement, html } from 'lit'
import { customElement } from 'lit/decorators.js'
import { getKeyStateTracker } from '@tanstack/lit-hotkeys'

@customElement('my-canvas')
class MyCanvas extends LitElement {
  private tracker = getKeyStateTracker()

  private onClick() {
    if (this.tracker.isKeyHeld('Space')) startPanning()
    else if (this.tracker.isAnyKeyHeld(['Shift', 'Control'])) addToSelection()
    else select()
  }

  render() {
    return html`<canvas @click=${this.onClick}></canvas>`
  }
}
```

Call `getKeyStateTracker()` when the element is created so it starts listening before the user holds a key. The tracker also provides `getHeldKeys()` and `areAllKeysHeld(keys)`. Never destroy the shared tracker when an element disconnects, because all held-key controllers share the same instance. For simple modifier checks in mouse or wheel events, the native event's `shiftKey`, `altKey`, `metaKey`, and `ctrlKey` properties are already available (note that browsers also set `ctrlKey` during trackpad pinch gestures).

## Automatic stuck-key protection

Browsers frequently drop `keyup` events when focus leaves the page or when OS shortcuts run. TanStack Hotkeys guards against stuck held keys automatically:

- **Focus loss and context menus:** switching apps (`Command+Tab`) or hiding the tab clears held state. Opening a native context menu releases every held key except modifiers that are still down. Custom context menus that call `preventDefault()` on `contextmenu` keep held state intact.
- **macOS `Command` release:** releasing `Command` on macOS clears other held keys, because macOS swallows `keyup` events for keys released while `Command` is down.
- **Swallowed modifier keyups:** OS shortcuts that steal a `keyup` without blurring the window (such as macOS `Cmd+Shift+4` screenshots) resync on the next keyboard or mouse event.

## Need Caps Lock or Num Lock?

Lock keys toggle on and off rather than staying physically held, so `new KeyHoldController(this, 'CapsLock')` is only `true` while the key is pressed down. To check whether Caps Lock, Num Lock, or Scroll Lock is active, see [Lock Keys](./key-lock-state).

See the [Held Keys example](../examples/held-keys) and [Key Hold example](../examples/key-hold).
