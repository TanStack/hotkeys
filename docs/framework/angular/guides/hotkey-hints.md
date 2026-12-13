---
title: Show Keyboard Shortcut Hints in Angular
id: hotkey-hints
description: Reveal keyboard shortcut hints next to buttons in Angular while the user holds a modifier key or is partway through a key sequence, using injectHotkeyHint.
---

Showing `<kbd>` badges on every button can clutter a toolbar. `injectHotkeyHint` lets you keep buttons clean by default and reveal each shortcut badge only while the user holds one of its modifier keys or is partway through its sequence.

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

Holding `Command` on macOS or `Control` on Windows and Linux for a moment reveals `Save ⌘ S` or `Save Ctrl+S`, and releasing the modifier (or leaving the window) hides it again. On right-to-left pages, add `dir="ltr"` to the `<kbd>` element so symbols stay in order (see [Formatting & Display](./formatting-display#keep-labels-in-order-on-right-to-left-pages)).

## How hints decide when to appear

By default, a hint shows for either of these reasons:

- **The user holds one of its modifiers.** For `'Alt+Shift+[KeyK]'`, holding `Alt`, `Shift`, or both shows the hint. Holding an extra modifier, such as `Control+Alt`, hides it.
- **The user has started its sequence.** After `G`, the hint for `['G', 'I']` shows until the sequence completes, another key resets it, or its [`timeout`](./sequences) passes. No modifier needs to be held.

Pass `{ exact: true }` when you want a held modifier to show the hint only when *every* required modifier is held at once:

```ts
readonly showHint = injectHotkeyHint('Alt+Shift+[KeyK]', { exact: true }) // Requires Alt AND Shift
```

These rules keep hints accurate to what can fire:

- **Only registered hotkeys that can fire show hints.** The hotkey needs at least one enabled registration in an active [scope](./provide-hotkeys-and-scopes). For element-targeted hotkeys, focus must also be inside that element.
- **Single keys show no hint.** Hotkeys without a modifier, such as `Escape`, show one only in the [modes that always show hints](#always-show-hints-or-turn-them-off). `AltGr` never shows hints, because it types characters.
- **Text fields don't hide hints.** While focus is in an input, hints still show for hotkeys that don't fire there, such as `K`.
- **A sequence that starts with a modifier shows for both reasons.** The hint for `['Mod+K', 'Mod+C']` shows while `Mod` is held, and again after `Mod+K`.
- **Labels and keys use the same platform.** Hints use the provider's `platform`. If a hotkey sets its own `platform`, pass the same `platform` to the hint. Both the hotkey and options accept getter functions to track signals.

### Change the delay

Hints wait 250 milliseconds before they show, so a shortcut the user already knows doesn't flash hints across the page. Pressing another key during that time, such as the `S` in `Mod+S`, keeps hints hidden until every modifier is released. Once hints are visible, they follow the held keys without waiting again.

Pass `delay` to wait a different number of milliseconds, or `0` to show the hint at once:

```ts
readonly showHint = injectHotkeyHint('Mod+S', { delay: 0 })
```

A sequence waits once, after its first step. With the default `timeout` of 1000 milliseconds, the hint for `['G', 'I']` is visible for the last 750. Raise the sequence's `timeout` to give people longer to read it. If `timeout` is shorter than the delay, the hint never shows. `delay` is read once, when the hint is created.

To change `delay`, `exact`, or `platform` for every hint, pass `defaultOptions.hotkeyHint` to `provideHotkeys`:

```ts
provideHotkeys({ defaultOptions: { hotkeyHint: { delay: 400 } } })
```

## Show what the user can press next

`injectHotkeyHints` returns a signal that lists every registration whose hint is visible, app hotkeys and one-off hotkeys alike. Use it to build a panel that appears when the user pauses partway through a sequence, or a list of what the held modifier can do:

```ts
import { Component } from '@angular/core'
import {
  injectFormatForDisplay,
  injectHotkeyHints,
} from '@tanstack/angular-hotkeys'

@Component({
  selector: 'app-next-keys',
  template: `
    <ul>
      @for (hint of hints(); track hint.id) {
        <li>
          <kbd>{{ formatForDisplay(hint.hotkey) }}</kbd>
          {{ hint.options.meta?.name }}
        </li>
      }
    </ul>
  `,
})
export class NextKeysComponent {
  readonly formatForDisplay = injectFormatForDisplay()
  readonly hints = injectHotkeyHints()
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

`injectHotkeyHintMode` returns a writable signal:

```ts
import { Component } from '@angular/core'
import { injectHotkeyHintMode } from '@tanstack/angular-hotkeys'

@Component({
  selector: 'app-show-all-hints',
  template: `
    <label>
      <input
        #box
        type="checkbox"
        [checked]="mode() === 'all'"
        (change)="mode.set(box.checked ? 'all' : 'matching')"
      />
      Always show shortcuts
    </label>
  `,
})
export class ShowAllHintsComponent {
  readonly mode = injectHotkeyHintMode()
}
```

Outside components, call `setHotkeyHintMode('all')`.

To keep the user's choice, pass the saved mode to `provideHotkeys`:

```ts
import { ApplicationConfig } from '@angular/core'
import { provideHotkeys } from '@tanstack/angular-hotkeys'
import type { HotkeyHintMode } from '@tanstack/angular-hotkeys'

// The server has no localStorage to read.
const saved =
  typeof window === 'undefined'
    ? null
    : (localStorage.getItem('hint-mode') as HotkeyHintMode | null)

export const appConfig: ApplicationConfig = {
  providers: [
    provideHotkeys({
      hotkeyHintMode: saved ?? undefined,
      onHotkeyHintModeChange: (mode) => localStorage.setItem('hint-mode', mode),
    }),
  ],
}
```

These rules decide which value applies:

- **The last write wins.** `hotkeyHintMode` applies when the provider mounts and whenever its value changes. A change from the signal or `setHotkeyHintMode` stays until `hotkeyHintMode` changes again.
- **`onHotkeyHintModeChange` runs only for changes made with the signal or `setHotkeyHintMode`**, so it is the place to save the user's choice.
- **Leaving `hotkeyHintMode` out changes nothing.** When a provider that sets it unmounts, the value from before applies again.
- **Set the app's value on the root provider.** The setting is app-wide even when a nested provider sets it, so a provider that mounts later, such as a dialog's, overrides the root until it unmounts.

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
