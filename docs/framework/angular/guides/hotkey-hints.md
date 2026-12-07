---
title: Show Keyboard Shortcut Hints While a Modifier Is Held in Angular
id: hotkey-hints
description: Reveal keyboard shortcut hints next to buttons in Angular while the user holds a modifier key, using injectHotkeyHint.
---

Showing `<kbd>` badges on every button can clutter a toolbar. `injectHotkeyHint` lets you keep buttons clean by default and reveal each shortcut badge only while the user holds one of its modifier keys.

`injectHotkeyHint` is a display helper only; it does not register a shortcut on its own, so pair it with `injectHotkey` or `injectHotkeys`.

## Show a hint next to a button

```ts
import { Component } from '@angular/core'
import {
  injectFormatForDisplay,
  injectHotkey,
  injectHotkeyHint,
} from '@tanstack/angular-hotkeys'

const saveHotkey = 'Mod+S'

@Component({
  selector: 'app-save-button',
  template: `
    <button (click)="save()">
      Save
      @if (showHint()) {
        <kbd>{{ formatForDisplay(saveHotkey) }}</kbd>
      }
    </button>
  `,
})
export class SaveButtonComponent {
  readonly saveHotkey = saveHotkey
  readonly formatForDisplay = injectFormatForDisplay()
  readonly showHint = injectHotkeyHint(saveHotkey)

  constructor() {
    injectHotkey(saveHotkey, () => this.save())
  }

  save() {
    /* ... */
  }
}
```

Holding `Command` on macOS or `Control` on Windows and Linux reveals `Save ⌘ S` or `Save Ctrl+S`, and releasing the modifier (or leaving the window) hides it again. On right-to-left pages, add `dir="ltr"` to the `<kbd>` element so symbols stay in order (see [Formatting & Display](./formatting-display#keep-labels-in-order-on-right-to-left-pages)).

## How hints decide when to appear

By default, holding **any** modifier belonging to a shortcut shows its hint. For `'Alt+Shift+[KeyK]'`, holding `Alt`, `Shift`, or both shows the hint, while holding an extra modifier (such as `Control+Alt`) hides it so only matching combinations stay visible.

Pass `{ exact: true }` when you want the hint to appear only when *every* required modifier is held at once:

```ts
readonly showHint = injectHotkeyHint('Alt+Shift+[KeyK]', { exact: true }) // Requires Alt AND Shift
```

A few built-in rules keep hints accurate to what can actually fire:

- **Modifier shortcuts only:** unmodified hotkeys like `Escape` or `G` never show hints, and `AltGr` never triggers hints since it types characters.
- **Sequences check the first step:** the signal from `injectHotkeyHint(['Mod+K', 'Mod+C'])` is `true` while `Mod` is held.
- **Active registrations only:** the hotkey must have at least one enabled registration in an active [scope](./provide-hotkeys-and-scopes) (and, for element-targeted hotkeys, focus must be inside that element). If a hotkey overrides `platform`, pass the same `platform` to `injectHotkeyHint`. Both the hotkey and options accept getter functions to track signals.

## Hints for App (Global) Hotkeys

Pass an [App (Global) Hotkey](./app-hotkeys) via a getter so hints stay in sync whenever users rebind or unbind shortcuts. A small shared `<app-hint>` component keeps toolbars tidy:

```ts
import { Component, computed, input } from '@angular/core'
import {
  injectAppHotkeys,
  injectFormatForDisplay,
  injectHotkey,
  injectHotkeyHint,
} from '@tanstack/angular-hotkeys'
import type { AppHotkeyId } from '@tanstack/angular-hotkeys'

@Component({
  selector: 'app-hint',
  template: `
    @if (showHint() && appHotkey().hotkey; as hotkey) {
      <kbd>{{ formatForDisplay(hotkey) }}</kbd>
    }
  `,
})
export class HintComponent {
  readonly id = input.required<AppHotkeyId>()
  readonly appHotkeys = injectAppHotkeys()
  readonly appHotkey = computed(() => this.appHotkeys()[this.id()])
  readonly showHint = injectHotkeyHint(() => this.appHotkey())
  readonly formatForDisplay = injectFormatForDisplay()
}

@Component({
  selector: 'app-toolbar',
  imports: [HintComponent],
  template: `
    <button (click)="save()">
      Save <app-hint id="doc.save" />
    </button>
  `,
})
export class ToolbarComponent {
  readonly appHotkeys = injectAppHotkeys()

  constructor() {
    injectHotkey(() => this.appHotkeys()['doc.save'], () => this.save())
  }

  save() {
    /* ... */
  }
}
```

## Check held modifiers outside Angular

Outside Angular components (such as canvas draw loops), combine `matchesHeldModifiers` with `getKeyStateTracker()` and `getHotkeyManager().hasActiveRegistration()`:

```ts
import {
  getHotkeyManager,
  getKeyStateTracker,
  matchesHeldModifiers,
} from '@tanstack/angular-hotkeys'

const tracker = getKeyStateTracker()

const showHint =
  matchesHeldModifiers('Mod+S', tracker.getHeldKeys()) &&
  getHotkeyManager().hasActiveRegistration('Mod+S')
```

See [Held Keys](./held-key-state-helpers) for more on `getKeyStateTracker`, and explore live hints in the [Kitchen Sink example](../examples/kitchen-sink) and [injectHeldKeys example](../examples/injectHeldKeys).
