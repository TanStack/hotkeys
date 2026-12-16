---
title: Displaying Hotkeys in Your Lit UI
id: formatting-display
description: Format Lit hotkeys as platform-appropriate labels, keycaps, right-to-left safe strings, and aria-keyshortcuts attributes for menus, buttons, and cheat sheets.
---

Always store and register raw hotkey strings (like `'Mod+S'`), and format them only at render time. Labels are for humans, never for storage or registration.

`FormatForDisplayController` exposes a `format` function that automatically matches the user's operating system (`⌘ S` on macOS, `Ctrl+S` elsewhere) and keyboard layout:

| Where labels render | Extra setup |
| --- | --- |
| Browser-only SPA (Vite, client apps) | None |
| Server-rendered then hydrated (Lit SSR) | Pass `platform` to `FormatForDisplayController` from the request ([SSR & Hydration](./ssr#format-labels-in-server-rendered-apps)) |
| Static or prerendered pages | None, or render labels after hydration ([Static pages](./ssr#static-and-prerendered-pages)) |

## Format a hotkey

Create a `FormatForDisplayController` as a class field, then call `this.formatForDisplay.format(...)` anywhere in `render()`, including inside loops and conditionals:

```ts
import { LitElement, html } from 'lit'
import { customElement } from 'lit/decorators.js'
import { FormatForDisplayController } from '@tanstack/lit-hotkeys'

@customElement('save-button')
class SaveButton extends LitElement {
  private formatForDisplay = new FormatForDisplayController(this)

  render() {
    return html`
      <button>
        Save <kbd>${this.formatForDisplay.format('Mod+S')}</kbd>
      </button>
    `
  }
}
```

The controller uses its `platform` option (or detects the platform from `navigator` when unset) and loads the browser's keyboard layout map for physical codes in Chromium browsers. `format` does not depend on `this`, so you can store it in a local variable.

Pass a second argument to override options for a single call:

```ts
const formatForDisplay = this.formatForDisplay.format

formatForDisplay('Mod+S', { platform: 'mac' }) // '⌘ S'
formatForDisplay('Mod+[KeyS]', { platform: 'mac' }) // '⌘ S'
formatForDisplay({ code: 'KeyS', mod: true }, { platform: 'windows' }) // 'Ctrl+S'
formatForDisplay('Mod+[Digit2]', { platform: 'windows' }) // 'Ctrl+2'
```

By default:

- **macOS** uses symbols joined with spaces in Control, Option, Shift, Command order (`Mod+Shift+S` formats as `⇧ ⌘ S`).
- **Windows and Linux** use text names joined with `+` (`Ctrl+Shift+S`).
- **Physical codes** strip brackets and shorten prefixes (`KeyS` becomes `S`, `Digit2` becomes `2`), keeping readable numpad, punctuation, and ISO/JIS legends (`[IntlBackslash]` shows `\`, `[IntlYen]` shows `¥`).
- **Any hotkey input works:** chords, sequences, chord objects, single keys (`'Escape'`), or standalone modifiers (`'Shift'`). To format a raw key string from a `KeyboardEvent` outside the strict `Key` union, wrap it as `{ key }`.

## Render individual keycaps

Pass `parts: true` to receive an array of key strings instead of a joined label, which makes styling individual `<kbd>` badges straightforward:

```ts
const parts = formatForDisplay('Mod+[KeyS]', { platform: 'mac', parts: true })
// ['⌘', 'S']
```

`parts: true` preserves literal `+` keys and ignores `separatorToken`. Note that passing a dynamic boolean variable for `parts` widens the return type to `string | string[] | string[][]`.

## Format sequences

Pass a sequence array to format every step, separated by `sequenceSeparator` (a space by default):

```ts
formatForDisplay(['Mod+[KeyK]', 'C'], { platform: 'mac' }) // '⌘ K C'
formatForDisplay(['G', 'G'], { sequenceSeparator: ' → ' }) // 'G → G'
formatForDisplay(['Mod+[KeyK]', 'C'], { platform: 'mac', parts: true })
// [['⌘', 'K'], ['C']], one keycap array per step
```

To show in-progress keys while the user types a sequence, see [Show sequences and pending keys in your UI](./sequences#show-sequences-and-pending-keys-in-your-ui).

## Format a hotkey with alternates

A [hotkey object with alternates](./hotkeys#add-more-hotkeys-for-one-action) formats as its primary binding for the current platform (or the first alternate if the platform has no primary). Pass `alternatesSeparator` to display every binding:

```ts
const search = defineHotkey({ default: 'Mod+K', alternates: ['/', ['G', 'S']] })

formatForDisplay(search, { platform: 'windows' }) // 'Ctrl+K'
formatForDisplay(search, { platform: 'windows', alternatesSeparator: ' or ' })
// 'Ctrl+K or / or G S'
```

With `parts: true`, the formatter returns keycaps for the primary binding only. To render separate keycap badges for each alternate, format the array returned by `resolveHotkeyAlternates(hotkey, platform)`.

## Customize symbols, separators, and key labels

Customize modifier and key symbols with `useSymbols`, separators with `separatorToken` and `sequenceSeparator`, and custom key names with `keyLabels`:

```ts
formatForDisplay('Shift+[ArrowUp]', {
  platform: 'mac',
  useSymbols: { modifiers: false, keys: true },
  parts: true,
}) // ['Shift', '↑']

formatForDisplay('Mod+[KeyS]', {
  platform: 'mac',
  useSymbols: false,
}) // 'Cmd+S'

formatForDisplay('Control++', {
  platform: 'windows',
  separatorToken: ' · ',
}) // 'Ctrl · +'

formatForDisplay('Mod+[KeyQ]', {
  platform: 'mac',
  keyLabels: { KeyQ: 'Action' },
}) // '⌘ Action'

formatForDisplay('Mod+Shift+Z', {
  platform: 'windows',
  keyLabels: { Control: 'Strg', Shift: 'Umschalt' },
}) // 'Strg+Umschalt+Z'
```

`useSymbols` accepts a boolean or `{ modifiers?, keys? }` (omitted fields default to `true`; `modifiers` affects macOS only). `keyLabels` matches physical codes or logical key names, works during SSR, and overrides both browser layout maps and built-in labels. Modifiers match by their canonical names, `Control`, `Shift`, `Alt`, and `Meta`, so `Mod` takes the `Control` label on Windows and Linux and the `Meta` label on macOS. A modifier label also replaces the macOS symbol, so to localize modifiers on Windows and Linux only, pass different `keyLabels` for each platform. On macOS, labels join with a space while modifier symbols are on, so a word label such as `Befehl` needs `useSymbols: { modifiers: false }` or `separatorToken: '+'` to read `Umschalt+Befehl+Z`.

## Label physical keys for the user's keyboard

Physical bindings follow key position (`[KeyW]` is always the US W slot, which prints `Z` on a French AZERTY keyboard). `FormatForDisplayController` automatically swaps physical codes to the character printed on the user's keyboard where supported:

```ts
import { LitElement, html } from 'lit'
import { customElement } from 'lit/decorators.js'
import { FormatForDisplayController } from '@tanstack/lit-hotkeys'

@customElement('move-up')
class MoveUp extends LitElement {
  private formatForDisplay = new FormatForDisplayController(this)

  render() {
    // 'W' on QWERTY, 'Z' on AZERTY
    return html`<kbd>${this.formatForDisplay.format('[KeyW]')}</kbd>`
  }
}
```

> [!IMPORTANT]
> **Browser support:** `navigator.keyboard.getLayoutMap()` works only in **Chromium browsers** (Chrome and Edge). Firefox and Safari fall back to US QWERTY labels. Inside cross-origin iframes, Chromium also requires `allow="keyboard-map"`.

A few details on how layout loading behaves:

- The layout loads asynchronously when the first element with a controller connects, so the initial or server render shows the US fallback before updating; subsequent elements get the resolved map right after their first render so server-rendered elements hydrate unchanged.
- Only physical bindings (`[KeyQ]`) change. Logical bindings (`Mod+Q`) always display their character, and key matching never depends on the layout map.
- The layout refreshes whenever the window regains focus while a controller is connected, because browsers do not emit a layout-change event.

To read the loaded map directly (for example, to render an on-screen keyboard), add a `KeyboardLayoutController`. To disable browser layout detection on a controller, pass `keyboardLayout: false` (Lit has no provider, so set it on each formatter controller and do not create a `KeyboardLayoutController`):

```ts
private formatForDisplay = new FormatForDisplayController(this, {
  keyboardLayout: false,
})
```

If your app already tracks the user's layout, pass any `Map`-like `{ get(code): string | undefined }` object as `layoutMap` to override browser detection:

```ts
const layoutMap = new Map([['KeyQ', 'a']])

formatForDisplay('Mod+[KeyQ]', { platform: 'mac', layoutMap }) // '⌘ A'
formatForDisplay('Mod+Q', { platform: 'mac', layoutMap }) // '⌘ Q' (logical key unchanged)
```

## Keep labels in order on right-to-left pages

On a page with `dir="rtl"` (such as Hebrew or Arabic), the browser reverses many shortcut labels (`Ctrl+/` becomes `/+Ctrl`, `⇧ ⌘ S` becomes `S ⌘ ⇧`) and mirrors brackets (`Ctrl+[` becomes `]+Ctrl`, naming a different key).

Set `dir="ltr"` on the element holding the label (or on the wrapper around keycaps when using `parts: true`):

```ts
html`<kbd dir="ltr">${this.formatForDisplay.format('Mod+S')}</kbd>`
```

Avoid `<bdi>` here: it infers direction from the first letter, so a label with a Hebrew or Arabic letter (`⌘ ש`) still reverses.

When a label sits inside a plain string where you cannot add HTML attributes (such as an input `placeholder`, an `<option>`, or canvas text), pass `isolate: true`:

```ts
const placeholder = `${searchLabel} ${this.formatForDisplay.format('Mod+K', { isolate: true })}`
```

`isolate: true` wraps the label (and each step of a sequence) in Unicode left-to-right isolate characters (`U+2066` / `U+2069`) so surrounding RTL text cannot reorder it. It has no effect with `parts: true`. Both `dir="ltr"` and `isolate: true` are harmless on left-to-right pages, so shared elements can always apply them.

## Format for `aria-keyshortcuts`

`FormatForAriaController` formats a hotkey for the [`aria-keyshortcuts`](https://w3c.github.io/aria/#aria-keyshortcuts) attribute so screen readers announce it properly, using the same platform and keyboard layout as `FormatForDisplayController`. Wrap the value in Lit's `ifDefined` directive so Lit omits the attribute when the formatter returns `undefined`. See [Accessibility](./accessibility#announce-shortcuts-to-screen-readers) for placement rules.

```ts
import { LitElement, html } from 'lit'
import { customElement } from 'lit/decorators.js'
import { ifDefined } from 'lit/directives/if-defined.js'
import {
  FormatForAriaController,
  FormatForDisplayController,
  hotkey,
} from '@tanstack/lit-hotkeys'

@customElement('search-button')
class SearchButton extends LitElement {
  private formatForAria = new FormatForAriaController(this)
  private formatForDisplay = new FormatForDisplayController(this)

  @hotkey('Mod+K')
  openSearch() {
    openSearchDialog()
  }

  render() {
    return html`
      <button
        @click=${this.openSearch}
        aria-keyshortcuts=${ifDefined(this.formatForAria.format('Mod+K'))}
      >
        Search <kbd>${this.formatForDisplay.format('Mod+K')}</kbd>
      </button>
    `
  }
}
```

Output follows the ARIA specification:

- **Modifiers** resolve `Mod` to `Meta` on macOS and `Control` elsewhere, ordered `Control`, `Alt`, `Shift`, `Meta` (`Mod+Shift+P` becomes `Shift+Meta+P` on macOS).
- **Keys** use `KeyboardEvent.key` values (`K`, `/`, `Escape`, `ArrowUp`), with `Space` for space and `Plus` for `+`. Physical bindings resolve through the user's keyboard layout when available. Logical punctuation stays as written (`'?'` formats as `?`).
- **Multiple shortcuts:** a hotkey object with alternates formats every chord for the platform separated by spaces (`Control+K /`), omitting sequences.
- **When it returns `undefined`:** returns `undefined` (so `ifDefined` omits the attribute) for multi-step sequences (which ARIA does not support), standalone modifiers, empty/`null` hotkeys, or any hotkey that currently has no active registration (disabled, suspended scope, or suspended character keys).

## Format outside an element

Controllers need a host element. Inside plain modules, helper functions, or unit tests, call `formatForDisplay` or `formatForAria` directly and pass `platform` yourself:

```ts
import { formatForAria, formatForDisplay } from '@tanstack/lit-hotkeys'

formatForDisplay('Mod+S', { platform: 'mac' }) // '⌘ S'
formatForAria('Mod+S', { platform: 'mac' }) // 'Meta+S'
```

The standalone functions do not check active registrations, and they use only the `layoutMap` you pass (use `loadKeyboardLayout()` and `getKeyboardLayoutStore()` to read the browser layout outside elements).

> [!NOTE]
> Both `formatForDisplay` and `formatForAria` are marked `@deprecated` on `@tanstack/lit-hotkeys` solely so editor autocomplete steers element code toward `FormatForDisplayController` and `FormatForAriaController`. Calling them directly outside elements is supported and expected.

For low-level hotkey string parsing, normalization, equality checks, and validation, see [Core hotkey utilities](./hotkey-manager#core-hotkey-utilities). For server-rendered platform detection, see [SSR & Hydration](./ssr). Continue to [Cheat Sheets & Command Palettes](./cheat-sheet-ui-helpers) to render full shortcut tables.
