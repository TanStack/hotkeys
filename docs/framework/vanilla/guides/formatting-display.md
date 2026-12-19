---
title: Displaying Hotkeys in Your UI
id: formatting-display
description: Format hotkeys with plain JavaScript as platform-appropriate labels, keycaps, right-to-left safe strings, and aria-keyshortcuts attributes for menus, buttons, and cheat sheets.
---

Always store and register raw hotkey strings (like `'Mod+S'`), and format them only when you render. Labels are for humans, never for storage or registration.

`formatForDisplay` turns a hotkey into a label that matches the user's operating system (`⌘ S` on macOS, `Ctrl+S` elsewhere):

| Where labels render | Extra setup |
| --- | --- |
| Browser only (Vite, client apps, CDN scripts) | None |
| HTML rendered on a server | Pass `platform` from the request ([SSR & Hydration](./ssr#format-labels-in-server-rendered-apps)) |
| Static or prerendered pages | None, or render labels in the browser ([Static pages](./ssr#static-and-prerendered-pages)) |

## Format a hotkey

Pass the hotkey to `formatForDisplay` and write the result into the page:

```ts
import { formatForDisplay } from '@tanstack/hotkeys'

const keycap = document.querySelector<HTMLElement>('#save kbd')!
keycap.textContent = formatForDisplay('Mod+S')
```

Without a `platform` option, `formatForDisplay` detects the platform from `navigator`. On a server it has no `navigator`, so it uses `'linux'`.

Pass options to choose the platform or change the output:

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

Pass `parts: true` to receive an array of key strings instead of a joined label. Render one `<kbd>` element for each part:

```ts
import { formatForDisplay } from '@tanstack/hotkeys'

const parts = formatForDisplay('Mod+[KeyS]', { platform: 'mac', parts: true })
// ['⌘', 'S']

const label = document.querySelector<HTMLElement>('#save-shortcut')!
label.replaceChildren(
  ...parts.map((part) => {
    const keycap = document.createElement('kbd')
    keycap.textContent = part
    return keycap
  }),
)
```

`parts: true` preserves literal `+` keys and ignores `separatorToken`. A dynamic boolean variable for `parts` widens the return type to `string | string[] | string[][]`.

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

A [hotkey object with alternates](./hotkeys#add-more-hotkeys-for-one-action) formats as its primary binding for the current platform, or as the first alternate if the platform has no primary. Pass `alternatesSeparator` to display every binding:

```ts
const search = { default: 'Mod+K', alternates: ['/', ['G', 'S']] } as const

formatForDisplay(search, { platform: 'windows' }) // 'Ctrl+K'
formatForDisplay(search, { platform: 'windows', alternatesSeparator: ' or ' })
// 'Ctrl+K or / or G S'
```

With `parts: true`, the formatter returns keycaps for the primary binding only. To render separate keycap badges for each alternate, format each entry of the array that `resolveHotkeys(hotkey, platform)` returns.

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

`useSymbols` accepts a boolean or `{ modifiers?, keys? }`. Omitted fields default to `true`, and `modifiers` affects macOS only. `keyLabels` matches physical codes or logical key names, works on a server, and overrides both `layoutMap` and built-in labels. Modifiers match by their canonical names, `Control`, `Shift`, `Alt`, and `Meta`, so `Mod` takes the `Control` label on Windows and Linux and the `Meta` label on macOS. A modifier label also replaces the macOS symbol, so to localize modifiers on Windows and Linux only, pass different `keyLabels` for each platform. On macOS, labels join with a space while modifier symbols are on, so a word label such as `Befehl` needs `useSymbols: { modifiers: false }` or `separatorToken: '+'` to read `Umschalt+Befehl+Z`.

### Share options across labels

To format every label in your app the same way, wrap `formatForDisplay` in a function of your own:

```ts
import { formatForDisplay } from '@tanstack/hotkeys'
import type { DisplayHotkey } from '@tanstack/hotkeys'

export function formatLabel(hotkey: DisplayHotkey) {
  return formatForDisplay(hotkey, {
    sequenceSeparator: ' then ',
    keyLabels: { Enter: 'Return' },
  })
}
```

## Label physical keys for the user's keyboard

Physical bindings follow key position. `[KeyW]` is always the US W slot, which prints `Z` on a French AZERTY keyboard. `formatForDisplay` never calls browser APIs, so it shows the US label unless you pass a `layoutMap`.

To read the browser's layout, call `loadKeyboardLayout()`. It loads the layout into `getKeyboardLayoutStore()`. Subscribe to that store and format the label again when the layout arrives:

```ts
import {
  formatForDisplay,
  getKeyboardLayoutStore,
  loadKeyboardLayout,
} from '@tanstack/hotkeys'

const keycap = document.querySelector<HTMLElement>('#move-up kbd')!
const layout = getKeyboardLayoutStore()

function render() {
  // 'W' on QWERTY, 'Z' on AZERTY
  keycap.textContent = formatForDisplay('[KeyW]', {
    layoutMap: layout.state ?? undefined,
  })
}

const stopLayout = loadKeyboardLayout()
const subscription = layout.subscribe(render)
render()

// When the label goes away
subscription.unsubscribe()
stopLayout()
```

> [!IMPORTANT]
> **Browser support:** `navigator.keyboard.getLayoutMap()` works only in **Chromium browsers** (Chrome and Edge). Firefox and Safari fall back to US QWERTY labels. Inside cross-origin iframes, Chromium also requires `allow="keyboard-map"`.

A few details on how layout loading behaves:

- The store's state is `null` until the layout loads, and stays `null` where the browser has no layout API. The layout loads asynchronously, so the first render shows the US label before it updates.
- Only physical bindings (`[KeyQ]`) change. Logical bindings (`Mod+Q`) always display their character, and key matching never depends on the layout map.
- Browsers send no event when the user switches layouts. While any caller of `loadKeyboardLayout` is active, the layout is read again each time the window regains focus. The function it returns stops this caller's interest, and refreshing stops when the last caller stops. The loaded layout stays in the store.
- The store keeps the same `Map` when a refresh finds the same layout, so subscribers run only when the layout changes.

To skip browser layout detection, do not call `loadKeyboardLayout`. If your app already tracks the user's layout, pass any `Map`-like `{ get(code): string | undefined }` object as `layoutMap`:

```ts
const layoutMap = new Map([['KeyQ', 'a']])

formatForDisplay('Mod+[KeyQ]', { platform: 'mac', layoutMap }) // '⌘ A'
formatForDisplay('Mod+Q', { platform: 'mac', layoutMap }) // '⌘ Q' (logical key unchanged)
```

## Keep labels in order on right-to-left pages

On a page with `dir="rtl"` (such as Hebrew or Arabic), the browser reverses many shortcut labels (`Ctrl+/` becomes `/+Ctrl`, `⇧ ⌘ S` becomes `S ⌘ ⇧`) and mirrors brackets (`Ctrl+[` becomes `]+Ctrl`, naming a different key).

Set `dir="ltr"` on the element holding the label, or on the wrapper around keycaps when you use `parts: true`:

```html
<kbd dir="ltr" id="save-shortcut"></kbd>
```

Avoid `<bdi>` here. It infers direction from the first letter, so a label with a Hebrew or Arabic letter (`⌘ ש`) still reverses.

When a label sits inside a plain string where you cannot add HTML attributes (such as an input `placeholder`, an `<option>`, or canvas text), pass `isolate: true`:

```ts
const search = document.querySelector<HTMLInputElement>('#search')!
search.placeholder = `${searchLabel} ${formatForDisplay('Mod+K', { isolate: true })}`
```

`isolate: true` wraps the label, and each step of a sequence, in Unicode left-to-right isolate characters (`U+2066` and `U+2069`) so surrounding RTL text cannot reorder it. It has no effect with `parts: true`. Both `dir="ltr"` and `isolate: true` are harmless on left-to-right pages, so shared elements can always apply them.

## Format for `aria-keyshortcuts`

`formatForAria` formats a hotkey for the [`aria-keyshortcuts`](https://w3c.github.io/aria/#aria-keyshortcuts) attribute so screen readers announce it. It returns `undefined` when the hotkey has no ARIA form, so remove the attribute in that case. See [Accessibility](./accessibility#announce-shortcuts-to-screen-readers) for placement rules.

```ts
import {
  formatForAria,
  formatForDisplay,
  getHotkeyManager,
} from '@tanstack/hotkeys'

const button = document.querySelector<HTMLButtonElement>('#search')!

getHotkeyManager().register('Mod+K', () => openSearchDialog())

const aria = formatForAria('Mod+K')
if (aria) button.setAttribute('aria-keyshortcuts', aria)
else button.removeAttribute('aria-keyshortcuts')

const keycap = document.createElement('kbd')
keycap.textContent = formatForDisplay('Mod+K')
button.append(' ', keycap)
```

Output follows the ARIA specification:

- **Modifiers** resolve `Mod` to `Meta` on macOS and `Control` elsewhere, ordered `Control`, `Alt`, `Shift`, `Meta` (`Mod+Shift+P` becomes `Shift+Meta+P` on macOS).
- **Keys** use `KeyboardEvent.key` values (`K`, `/`, `Escape`, `ArrowUp`), with `Space` for space and `Plus` for `+`. Physical bindings resolve through the `layoutMap` you pass, or the US key at that position. Logical punctuation stays as written (`'?'` formats as `?`).
- **Multiple shortcuts:** a hotkey object with alternates formats every chord for the platform separated by spaces (`Control+K /`), omitting sequences.
- **When it returns `undefined`:** for multi-step sequences (which ARIA does not support), standalone modifiers, empty or `null` hotkeys, and physical codes with no key value.

`formatForAria` does not check registrations, so it still returns a value for a hotkey that is disabled or suspended. To announce only working shortcuts, see [Only announce working shortcuts](./accessibility#only-announce-working-shortcuts).

For low-level hotkey string parsing, normalization, equality checks, and validation, see [Core hotkey utilities](./hotkey-manager#core-hotkey-utilities). For server-rendered platform detection, see [SSR & Hydration](./ssr). Continue to [Cheat Sheets & Command Palettes](./cheat-sheet-ui-helpers) to render full shortcut tables.
