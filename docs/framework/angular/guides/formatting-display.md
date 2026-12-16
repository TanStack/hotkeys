---
title: Displaying Hotkeys in Your Angular UI
id: formatting-display
description: Format Angular hotkeys as platform-appropriate labels, keycaps, right-to-left safe strings, and aria-keyshortcuts attributes for menus, buttons, and cheat sheets.
---

Always store and register raw hotkey strings (like `'Mod+S'`), and format them only at render time. Labels are for humans, never for storage or registration.

`injectFormatForDisplay()` returns a formatter that automatically matches the user's operating system (`⌘ S` on macOS, `Ctrl+S` elsewhere) and keyboard layout:

| Where labels render | Extra setup |
| --- | --- |
| Browser-only SPA (client apps without SSR) | None |
| Server-rendered then hydrated | Pass `platform` to `provideHotkeys` from the request ([SSR & Hydration](./ssr#format-labels-in-server-rendered-apps)) |
| Static or prerendered pages | None, or render labels only in the browser ([Static pages](./ssr#static-and-prerendered-pages)) |

## Format a hotkey

Call `injectFormatForDisplay()` in an injection context (such as a field initializer), then call the returned function anywhere in your template or `computed` signals:

```ts
import { Component } from '@angular/core'
import { injectFormatForDisplay } from '@tanstack/angular-hotkeys'

@Component({
  selector: 'app-save-button',
  template: `
    <button>
      Save <kbd>{{ formatForDisplay('Mod+S') }}</kbd>
    </button>
  `,
})
export class SaveButtonComponent {
  readonly formatForDisplay = injectFormatForDisplay()
}
```

The formatter reads the platform from your nearest `provideHotkeys` (or `navigator` if there is none) and loads the browser's keyboard layout map for physical codes in Chromium browsers.

Pass a second argument to override options for a single call:

```ts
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
import { hotkey } from '@tanstack/angular-hotkeys'

const search = hotkey({ default: 'Mod+K', alternates: ['/', ['G', 'S']] })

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

To use the same options for every label, set them once in the provider's `defaultOptions.formatForDisplay`. Every formatter from `injectFormatForDisplay()` applies them. Options passed to a call replace the provider's value whole, including a `keyLabels` or `useSymbols` object. To show only the first hotkey in one call when the provider sets `alternatesSeparator`, pass `alternatesSeparator: null`. A nested provider's options replace its parent's one at a time.

```ts
provideHotkeys({
  defaultOptions: {
    formatForDisplay: {
      useSymbols: false,
      alternatesSeparator: ' or ',
      keyLabels: { Enter: 'Return' },
    },
  },
})
```

## Label physical keys for the user's keyboard

Physical bindings follow key position (`[KeyW]` is always the US W slot, which prints `Z` on a French AZERTY keyboard). `injectFormatForDisplay()` automatically swaps physical codes to the character printed on the user's keyboard where supported:

```ts
import { Component } from '@angular/core'
import { injectFormatForDisplay } from '@tanstack/angular-hotkeys'

@Component({
  selector: 'app-move-up',
  // 'W' on QWERTY, 'Z' on AZERTY
  template: `<kbd>{{ formatForDisplay('[KeyW]') }}</kbd>`,
})
export class MoveUpComponent {
  readonly formatForDisplay = injectFormatForDisplay()
}
```

> [!IMPORTANT]
> **Browser support:** `navigator.keyboard.getLayoutMap()` works only in **Chromium browsers** (Chrome and Edge). Firefox and Safari fall back to US QWERTY labels. Inside cross-origin iframes, Chromium also requires `allow="keyboard-map"`.

A few details on how layout loading behaves:

- The layout loads asynchronously after the first label renders, so the initial or server render shows the US fallback before updating; subsequent components get the resolved map immediately.
- Only physical bindings (`[KeyQ]`) change. Logical bindings (`Mod+Q`) always display their character, and key matching never depends on the layout map.
- The layout refreshes whenever the window regains focus, because browsers do not emit a layout-change event.

To read the loaded map directly (for example, to render an on-screen keyboard), call `injectKeyboardLayout()`. To disable browser layout detection across your app, pass `keyboardLayout: false` to `provideHotkeys`:

```ts
provideHotkeys({ defaultOptions: { keyboardLayout: false } })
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

```html
<kbd dir="ltr">{{ formatForDisplay('Mod+S') }}</kbd>
```

Avoid `<bdi>` here: it infers direction from the first letter, so a label with a Hebrew or Arabic letter (`⌘ ש`) still reverses.

When a label sits inside a plain string where you cannot add HTML attributes (such as an input `placeholder`, an `<option>`, or canvas text), pass `isolate: true`:

```ts
const placeholder = `${searchLabel} ${formatForDisplay('Mod+K', { isolate: true })}`
```

`isolate: true` wraps the label (and each step of a sequence) in Unicode left-to-right isolate characters (`U+2066` / `U+2069`) so surrounding RTL text cannot reorder it. It has no effect with `parts: true`. Both `dir="ltr"` and `isolate: true` are harmless on left-to-right pages, so shared UI components can always apply them.

## Format for `aria-keyshortcuts`

`injectFormatForAria()` formats a hotkey for the [`aria-keyshortcuts`](https://w3c.github.io/aria/#aria-keyshortcuts) attribute so screen readers announce it properly, using the same platform and keyboard layout as `injectFormatForDisplay()`. See [Accessibility](./accessibility#announce-shortcuts-to-screen-readers) for placement rules.

```ts
import { Component } from '@angular/core'
import {
  injectFormatForAria,
  injectFormatForDisplay,
  injectHotkey,
} from '@tanstack/angular-hotkeys'

@Component({
  selector: 'app-search-button',
  template: `
    <button
      (click)="openSearch()"
      [attr.aria-keyshortcuts]="formatForAria('Mod+K')"
    >
      Search <kbd>{{ formatForDisplay('Mod+K') }}</kbd>
    </button>
  `,
})
export class SearchButtonComponent {
  readonly formatForAria = injectFormatForAria()
  readonly formatForDisplay = injectFormatForDisplay()

  constructor() {
    injectHotkey('Mod+K', () => this.openSearch())
  }

  openSearch() {
    // ...
  }
}
```

Output follows the ARIA specification:

- **Modifiers** resolve `Mod` to `Meta` on macOS and `Control` elsewhere, ordered `Control`, `Alt`, `Shift`, `Meta` (`Mod+Shift+P` becomes `Shift+Meta+P` on macOS).
- **Keys** use `KeyboardEvent.key` values (`K`, `/`, `Escape`, `ArrowUp`), with `Space` for space and `Plus` for `+`. Physical bindings resolve through the user's keyboard layout when available. Logical punctuation stays as written (`'?'` formats as `?`).
- **Multiple shortcuts:** a hotkey object with alternates formats every chord for the platform separated by spaces (`Control+K /`), omitting sequences.
- **When it returns `undefined`:** returns `undefined` (so `[attr.aria-keyshortcuts]` omits the attribute) for multi-step sequences (which ARIA does not support), standalone modifiers, empty/`null` hotkeys, or any hotkey that currently has no active registration (disabled, suspended scope, or suspended character keys).

## Format outside an injection context

`injectFormatForDisplay` and `injectFormatForAria` require an injection context. In plain modules or unit tests without `TestBed`, call `formatForDisplay` or `formatForAria` directly and pass `platform` yourself:

```ts
import { formatForAria, formatForDisplay } from '@tanstack/angular-hotkeys'

formatForDisplay('Mod+S', { platform: 'mac' }) // '⌘ S'
formatForAria('Mod+S', { platform: 'mac' }) // 'Meta+S'
```

The standalone functions do not read `provideHotkeys` or check active registrations, and they use only the `layoutMap` you pass (use `loadKeyboardLayout()` and `getKeyboardLayoutStore()` to read the browser layout outside Angular).

> [!NOTE]
> Both `formatForDisplay` and `formatForAria` are marked `@deprecated` on `@tanstack/angular-hotkeys` solely so editor autocomplete steers component code toward `injectFormatForDisplay()` and `injectFormatForAria()`. Calling them directly outside injection contexts is supported and expected.

For low-level hotkey string parsing, normalization, equality checks, and validation, see [Core hotkey utilities](./hotkey-manager#core-hotkey-utilities). For server-rendered platform detection, see [SSR & Hydration](./ssr).

Try these formatting options interactively in the [Angular SSR cheat sheet example](../examples/injectFormatForDisplay-angular-ssr), or continue to [Cheat Sheets & Command Palettes](./cheat-sheet-ui-helpers).
