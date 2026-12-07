---
title: Show Keyboard Shortcut Hints While a Modifier Is Held in Lit
id: hotkey-hints
description: Reveal keyboard shortcut hints next to buttons in Lit while the user holds a modifier key, using HotkeyHintController.
---

Showing `<kbd>` badges on every button can clutter a toolbar. `HotkeyHintController` lets you keep buttons clean by default and reveal each shortcut badge only while the user holds one of its modifier keys.

`HotkeyHintController` is a display helper only; it does not register a shortcut on its own, so pair it with `@hotkey` or `HotkeyController`.

## Show a hint next to a button

```ts
import { LitElement, html, nothing } from 'lit'
import { customElement } from 'lit/decorators.js'
import {
  FormatForDisplayController,
  HotkeyHintController,
  hotkey,
} from '@tanstack/lit-hotkeys'

const saveHotkey = 'Mod+S'

@customElement('save-button')
class SaveButton extends LitElement {
  private hint = new HotkeyHintController(this, saveHotkey)
  private formatForDisplay = new FormatForDisplayController(this)

  @hotkey(saveHotkey)
  save() {
    saveDocument()
  }

  render() {
    return html`
      <button @click=${() => this.save()}>
        Save
        ${this.hint.value
          ? html`<kbd>${this.formatForDisplay.format(saveHotkey)}</kbd>`
          : nothing}
      </button>
    `
  }
}
```

The controller requests an update only when the hint appears or disappears. Holding `Command` on macOS or `Control` on Windows and Linux reveals `Save ⌘ S` or `Save Ctrl+S`, and releasing the modifier (or leaving the window) hides it again. On right-to-left pages, add `dir="ltr"` to the `<kbd>` element so symbols stay in order (see [Formatting & Display](./formatting-display#keep-labels-in-order-on-right-to-left-pages)).

## How hints decide when to appear

By default, holding **any** modifier belonging to a shortcut shows its hint. For `'Alt+Shift+[KeyK]'`, holding `Alt`, `Shift`, or both shows the hint, while holding an extra modifier (such as `Control+Alt`) hides it so only matching combinations stay visible.

Pass `{ exact: true }` when you want the hint to appear only when *every* required modifier is held at once:

```ts
private hint = new HotkeyHintController(this, 'Alt+Shift+[KeyK]', {
  exact: true,
}) // Requires Alt AND Shift
```

Both the hotkey and options arguments accept getter functions that read reactive host properties. A few built-in rules keep hints accurate to what can actually fire:

- **Modifier shortcuts only:** unmodified hotkeys like `Escape` or `G` never show hints, and `AltGr` never triggers hints since it types characters.
- **Sequences check the first step:** `new HotkeyHintController(this, ['Mod+K', 'Mod+C'])` returns `true` while `Mod` is held.
- **Active registrations only:** the hotkey must have at least one enabled registration in an active [scope](./hotkey-manager#activate-a-scope) (and, for element-targeted hotkeys, focus must be inside that element). If a hotkey overrides `platform`, pass the same `platform` to `HotkeyHintController`.

## Hints for App (Global) Hotkeys

Pass an [App (Global) Hotkey](./app-hotkeys) directly so hints stay in sync whenever users rebind or unbind shortcuts. A small shared `<shortcut-hint>` element keeps toolbars tidy:

```ts
import { LitElement, html, nothing } from 'lit'
import { customElement, property } from 'lit/decorators.js'
import {
  AppHotkeysController,
  FormatForDisplayController,
  HotkeyHintController,
  hotkey,
} from '@tanstack/lit-hotkeys'
import type { AppHotkeyId } from '@tanstack/lit-hotkeys'
import { appHotkeys } from './app-hotkeys'

@customElement('shortcut-hint')
class ShortcutHint extends LitElement {
  @property() hotkeyId!: AppHotkeyId

  private app = new AppHotkeysController(this)
  private hint = new HotkeyHintController(
    this,
    () => this.app.appHotkeys[this.hotkeyId],
  )
  private formatForDisplay = new FormatForDisplayController(this)

  render() {
    const { hotkey: binding } = this.app.appHotkeys[this.hotkeyId]
    return this.hint.value && binding
      ? html`<kbd>${this.formatForDisplay.format(binding)}</kbd>`
      : nothing
  }
}

@customElement('doc-toolbar')
class DocToolbar extends LitElement {
  @hotkey(appHotkeys['doc.save'])
  save() {
    saveDocument()
  }

  render() {
    return html`
      <button @click=${() => this.save()}>
        Save <shortcut-hint hotkeyId="doc.save"></shortcut-hint>
      </button>
    `
  }
}
```

## Check held modifiers outside Lit

Outside Lit elements (such as canvas draw loops), combine `matchesHeldModifiers` with `getKeyStateTracker()` and `getHotkeyManager().hasActiveRegistration()`:

```ts
import {
  getHotkeyManager,
  getKeyStateTracker,
  matchesHeldModifiers,
} from '@tanstack/lit-hotkeys'

const tracker = getKeyStateTracker()

const showHint =
  matchesHeldModifiers('Mod+S', tracker.getHeldKeys()) &&
  getHotkeyManager().hasActiveRegistration('Mod+S')
```

See [Held Keys](./held-key-state-helpers) for more on `getKeyStateTracker`, and explore live hints in the [Kitchen Sink example](../examples/kitchen-sink) and [Held Keys example](../examples/held-keys).
