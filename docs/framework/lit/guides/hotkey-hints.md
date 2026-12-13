---
title: Show Keyboard Shortcut Hints in Lit
id: hotkey-hints
description: Reveal keyboard shortcut hints next to buttons in Lit while the user holds a modifier key or is partway through a key sequence, using HotkeyHintController.
---

Showing `<kbd>` badges on every button can clutter a toolbar. `HotkeyHintController` lets you keep buttons clean by default and reveal each shortcut badge only while the user holds one of its modifier keys or is partway through its sequence.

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

The controller requests an update only when the hint appears or disappears. Holding `Command` on macOS or `Control` on Windows and Linux for a moment reveals `Save ⌘ S` or `Save Ctrl+S`, and releasing the modifier (or leaving the window) hides it again. On right-to-left pages, add `dir="ltr"` to the `<kbd>` element so symbols stay in order (see [Formatting & Display](./formatting-display#keep-labels-in-order-on-right-to-left-pages)).

## How hints decide when to appear

By default, a hint shows for either of these reasons:

- **The user holds one of its modifiers.** For `'Alt+Shift+[KeyK]'`, holding `Alt`, `Shift`, or both shows the hint. Holding an extra modifier, such as `Control+Alt`, hides it.
- **The user has started its sequence.** After `G`, the hint for `['G', 'I']` shows until the sequence completes, another key resets it, or its [`timeout`](./sequences) passes. No modifier needs to be held.

Pass `{ exact: true }` when you want a held modifier to show the hint only when *every* required modifier is held at once:

```ts
private hint = new HotkeyHintController(this, 'Alt+Shift+[KeyK]', {
  exact: true,
}) // Requires Alt AND Shift
```

These rules keep hints accurate to what can fire:

- **Only registered hotkeys that can fire show hints.** The hotkey needs at least one enabled registration in an active [scope](./hotkey-manager#activate-a-scope). For element-targeted hotkeys, focus must also be inside that element.
- **Single keys show no hint.** Hotkeys without a modifier, such as `Escape`, show one only in the [modes that always show hints](#always-show-hints-or-turn-them-off). `AltGr` never shows hints, because it types characters.
- **Text fields don't hide hints.** While focus is in an input, hints still show for hotkeys that don't fire there, such as `K`.
- **A sequence that starts with a modifier shows for both reasons.** The hint for `['Mod+K', 'Mod+C']` shows while `Mod` is held, and again after `Mod+K`.
- **Labels and keys use the same platform.** If a hotkey sets `platform`, pass the same `platform` to the hint. Both the hotkey and options accept getter functions that read reactive host properties.

### Change the delay

Hints wait 250 milliseconds before they show, so a shortcut the user already knows doesn't flash hints across the page. Pressing another key during that time, such as the `S` in `Mod+S`, keeps hints hidden until every modifier is released. Once hints are visible, they follow the held keys without waiting again.

Pass `delay` to wait a different number of milliseconds, or `0` to show the hint at once:

```ts
private hint = new HotkeyHintController(this, 'Mod+S', { delay: 0 })
```

A sequence waits once, after its first step. With the default `timeout` of 1000 milliseconds, the hint for `['G', 'I']` is visible for the last 750. Raise the sequence's `timeout` to give people longer to read it. If `timeout` is shorter than the delay, the hint never shows. The controller reads `delay` when the host connects.

## Show what the user can press next

`HotkeyHintsController` lists every registration whose hint is visible in its `hotkeys` property, app hotkeys and one-off hotkeys alike. Use it to build a panel that appears when the user pauses partway through a sequence, or a list of what the held modifier can do:

```ts
import { LitElement, html } from 'lit'
import { customElement } from 'lit/decorators.js'
import {
  FormatForDisplayController,
  HotkeyHintsController,
} from '@tanstack/lit-hotkeys'

@customElement('next-keys')
class NextKeys extends LitElement {
  private hints = new HotkeyHintsController(this)
  private formatForDisplay = new FormatForDisplayController(this)

  render() {
    return html`
      <ul>
        ${this.hints.hotkeys.map(
          (hint) => html`
            <li>
              <kbd>${this.formatForDisplay.format(hint.hotkey)}</kbd>
              ${hint.options.meta?.name}
            </li>
          `,
        )}
      </ul>
    `
  }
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

`HotkeyHintModeController` has a `value` that you can read and assign. The host updates when the mode changes:

```ts
import { LitElement, html } from 'lit'
import { customElement } from 'lit/decorators.js'
import { HotkeyHintModeController } from '@tanstack/lit-hotkeys'

@customElement('show-all-hints')
class ShowAllHints extends LitElement {
  private mode = new HotkeyHintModeController(this)

  private change(event: Event) {
    const { checked } = event.target as HTMLInputElement
    this.mode.value = checked ? 'all' : 'matching'
  }

  render() {
    return html`
      <label>
        <input
          type="checkbox"
          .checked=${this.mode.value === 'all'}
          @change=${this.change}
        />
        Always show shortcuts
      </label>
    `
  }
}
```

Outside components, call `setHotkeyHintMode('all')`.

The mode starts as `'matching'` each time the page loads. To keep the user's choice, save it when it changes and call `setHotkeyHintMode` with the saved mode when the app starts.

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
