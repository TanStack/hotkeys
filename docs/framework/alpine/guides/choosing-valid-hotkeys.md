---
title: Choosing Valid Hotkeys in Alpine
id: choosing-valid-hotkeys
description: How to pick keyboard shortcuts that work reliably across operating systems, browsers, and international keyboards, why TypeScript rejects Shift with symbols, and which chords browsers reserve.
---

You write a hotkey on your keyboard, and your users press it on theirs. Their keyboard can have a different layout, operating system, and browser, and each of those can change what a keypress produces. A shortcut that feels natural on your machine can trigger the wrong action for a German user, or fail to fire at all on a Mac.

TanStack Hotkeys absorbs most layout and platform differences at runtime. A few it cannot, either because the string itself is ambiguous across layouts or because the browser or OS claims the key before your app sees it. This guide covers how to choose reliable shortcuts and why TypeScript rejects certain spellings.

## Quick rules for reliable shortcuts

When picking shortcuts for a new app, five habits avoid almost every cross-platform surprise:

- **Use `Mod` with letters or digits for core actions.** Chords like `Mod+S`, `Mod+K`, `Mod+Shift+K`, and `Mod+1` work across Windows, macOS, Linux, and international layouts.
- **Write the symbol directly instead of `Shift+symbol`.** Write `'?'` instead of `'Shift+/'`, and `'_'` instead of `'Shift+-'`.
- **Use physical codes only when position matters.** Bindings like `[KeyW]` or `Shift+[Slash]` follow physical key placement for games and canvas tools, not printed characters.
- **Stay clear of browser tab and OS shortcuts.** Chords like `Mod+W`, `Mod+T`, `Mod+N`, and `Control+Tab` belong to the browser in normal tabs.
- **Use platform overrides and `alternates` when one binding cannot cover every OS or layout.** Give a platform its own shortcut or supply fallback `alternates` instead of forcing every user onto a lowest-common-denominator key. See [Platform-specific hotkeys and alternates](./hotkeys#platform-specific-hotkeys-and-alternates).

## Shortcuts the browser or OS takes first

Some chords never reach your web page. The browser or operating system intercepts them first, so your handler never runs and the user gets the built-in action instead.

TypeScript deliberately still accepts these chords. The same shortcut that a browser tab reserves can be completely free in an installed PWA window, in fullscreen mode, or in Electron. The types cannot know where your app runs, so they leave the choice to you.

### Browser tab shortcuts

In a normal browser tab, avoid relying on tab and window management shortcuts. Chrome reserves all of these in regular tabs, and Firefox and Safari reserve most of them as well:

| Chord | Browser action | Notes |
| --- | --- | --- |
| `Mod+W` | Close tab | Reserved across browsers |
| `Mod+T` | New tab | Reserved across browsers |
| `Mod+N` | New window | Reserved across browsers |
| `Mod+Shift+W` | Close window | Reserved in Chrome and Firefox |
| `Mod+Shift+T` | Reopen closed tab | Reserved in Chrome |
| `Mod+Shift+N` | New private window | Reserved in Chrome |
| `Control+Tab`, `Control+Shift+Tab` | Next and previous tab | Reserved across browsers |
| `Control+PageUp`, `Control+PageDown` | Next and previous tab (Windows/Linux) | Reserved in Chrome |
| `Mod+Q` | Quit app (macOS) | Reserved in Chrome and Safari on macOS |

In an installed web app (PWA) window, Chrome releases these shortcuts, and in fullscreen mode it keeps only the keys that exit fullscreen. If your app runs in a normal browser tab, choose different chords.

### Operating system shortcuts

Each operating system also reserves a handful of chords globally:

- **Windows:** `Control+Alt+Delete` and most shortcuts using the Windows key (`Meta`), such as `Windows+L`.
- **macOS:** `Command+Tab`, `Command+Space`, and `Command+Option+Escape`.
- **Linux:** `Control+Alt+F1` through `F12` (virtual terminals), plus desktop shortcuts on the Super key (such as in GNOME).

Because users can customize system shortcuts, no list is exhaustive. Prefer `Mod`, `Shift`, and `Alt` chords over `Meta` chords, which Windows largely reserves. When a chord is only reserved on one OS (such as `Mod+Q` on macOS), or when operating systems expect different native shortcuts, pass a [platform hotkey object](./hotkeys#give-each-platform-its-own-hotkey) to give that OS its own binding:

```ts
this.hotkeys.createHotkey(
  { default: 'Mod+Q', mac: 'Mod+Shift+Q' },
  () => toggleQuickActions(),
)
```

### Combinations that cannot fire on some layouts

Two modifier combinations collide with character input on certain platforms:

- **macOS `Option` with a shifted symbol:** On a US Mac, `Option+Shift+/` types `¿` rather than `?`, so `Alt+?` and `Mod+Alt+?` never fire there. Use a physical code (`Alt+Shift+[Slash]`) or a letter instead.
- **`Control+Alt` on Windows layouts with `AltGr`:** Windows treats `Control+Alt` as `AltGr`. On a German keyboard, `Control+Alt+Q` types `@`, so a `Control+Alt+Q` binding never fires while an `@` binding does.

## Why `Shift+/` is a type error

Suppose you want `?` to open a help dialog. On a US keyboard you press Shift and `/`, so it is tempting to write:

```ts
this.hotkeys.createHotkey('Shift+/', openHelp) // Type error
```

TypeScript rejects it. That can feel strict when the string looks obvious on a US keyboard, but the ambiguity shows up immediately on other layouts.

Hotkey strings name characters, and keyboards put `/` and `?` on different keys. On a German keyboard, `/` is `Shift+7` and `?` is `Shift+ß`. There, `'Shift+/'` has two competing meanings:

- You meant `?`, the character that US `Shift+/` produces (German `Shift+ß`).
- You literally meant "Shift and `/`", which is what German `Shift+7` produces when a user types a plain `/`.

If your app also binds `/` to search, a German user typing `/` triggers your help dialog instead of search because an exact `Shift` match ranks above `/`. Only you know whether you wanted the character `?` or the physical key next to right Shift, so the types ask you to be explicit.

When you mean the character, write the character:

```ts
import Alpine from 'alpinejs'
import { createHotkeysScope } from '@tanstack/alpine-hotkeys'

Alpine.data('help', () => ({
  hotkeys: createHotkeysScope(),
  init() {
    // Fires on whatever key types `?` on the user's keyboard
    this.hotkeys.createHotkey('?', () => openHelp())
  },
  destroy() {
    this.hotkeys.destroy()
  },
}))
```

`'?'` means the same thing everywhere: it fires on `Shift+/` on a US keyboard and `Shift+ß` on a German keyboard, and the matcher handles the `Shift` needed to type it.

When you mean the key's physical position instead, name the physical key: `Shift+[Slash]` always targets the key in the US `/` slot, whatever character it prints.

### Why letters and digits keep `Shift`

`Shift` only changes a letter's case, never which letter it is, so `Shift+K` names the same key on every layout (`K` and `Shift+K` remain two distinct shortcuts).

Digits are safe because the matcher reads the digit row by position, so `Shift+1` always matches the `1` key even on French AZERTY (where that key types `&` unshifted).

Symbols have neither guarantee because every layout pairs different shifted symbols onto each punctuation key.

### What can follow `Shift`

After `Shift` (with or without other modifiers), TypeScript allows a letter, a digit, a named key (`Tab`, `Enter`), or a physical code (`[Slash]`). Any symbol after `Shift` is a type error:

```ts
this.hotkeys.createHotkey('Shift+/', openHelp) // Type error
this.hotkeys.createHotkey('?', openHelp) // OK
this.hotkeys.createHotkey('Control+?', openHelp) // OK (Control+Shift+/ on US)
this.hotkeys.createHotkey('Shift+[Slash]', openHelp) // OK (physical key)
this.hotkeys.createHotkey('Mod+Shift+/', openHelp) // Type error
this.hotkeys.createHotkey('Mod+?', openHelp) // OK
```

The same rule applies to letters from [registered keyboard layouts](./keyboard-layouts): `Shift+Ä` is valid, while `Shift+§` is a type error.

This check lives purely in the types. Strings loaded from saved user preferences (such as an existing `'Shift+/'`) still match at runtime so saved user shortcuts do not break. TypeScript also checks only hotkeys written in TypeScript files (such as `Alpine.data` components); expressions inside HTML attributes like `x-init` are evaluated at runtime without type checks.

## Why `Mod` with a symbol misses some Macs

`Mod+?` represents `Control+Shift+/` on Windows and `Command+Shift+/` on macOS. On Windows and Linux it works across layouts, but macOS is less predictable.

When `Command` is held, macOS browsers report a different character for some shifted punctuation keys than the one they normally type. `Command+Shift` on the key that types `?` reports `/` on German and Dvorak, `'` on Spanish, and `+` on Swedish. As a result, `Mod+?` works on US, UK, French, and Italian Macs, but not on German, Dvorak, Spanish, or Swedish Macs.

No single symbol spelling covers every Mac layout under `Command`. You have three ways to handle this:

- **Use a letter, digit, or physical code everywhere** (such as `Mod+Shift+K`, `Mod+Shift+1`, or `Mod+Shift+[Slash]`) for critical shortcuts like opening a command palette.
- **Give macOS its own override** with a [platform hotkey object](./hotkeys#give-each-platform-its-own-hotkey) while keeping `Mod+?` on Windows and Linux.
- **Add fallback [`alternates`](./hotkeys#add-more-hotkeys-for-one-action)** so users on affected Mac layouts still have a working shortcut alongside the primary binding:

```ts
// Keep Mod+? on Windows/Linux, and use a letter chord on macOS
this.hotkeys.createHotkey({ default: 'Mod+?', mac: 'Mod+Shift+H' }, () => openHelp())

// Or keep Mod+? primary and add alternates that work on every Mac layout
this.hotkeys.createHotkey(
  { default: 'Mod+?', alternates: ['Mod+Shift+H', '?'] },
  () => openHelp(),
)
```

See [Key Matching & Layouts](../../../guides/key-matching-and-layouts.md#macos-cmdshiftsymbol-quirks) for the full mechanics.

## Physical codes name a physical key, not a character

Use a physical code when keyboard geometry matters more than key legends, such as WASD movement or a row of tool buttons. The trade-off is display labels: on another layout the same physical slot prints a different character.

| Physical code | US QWERTY | US Dvorak | German |
| --- | --- | --- | --- |
| `Shift+[Backquote]` | `~` | `~` | `°` |
| `Shift+[Minus]` | `_` | `{` | `?` |
| `Shift+[Equal]` | `+` | `}` | a dead key |
| `Shift+[BracketLeft]` | `{` | `?` | `Ü` |
| `Shift+[BracketRight]` | `}` | `+` | `*` |
| `Shift+[Backslash]` | `\|` | `\|` | `'` |
| `Shift+[Semicolon]` | `:` | `S` | `Ö` |
| `Shift+[Quote]` | `"` | `_` | `Ä` |
| `Shift+[Comma]` | `<` | `W` | `;` |
| `Shift+[Period]` | `>` | `V` | `:` |
| `Shift+[Slash]` | `?` | `Z` | `_` |

In Chromium browsers (or when you pass a `layoutMap`), [`createFormatForDisplay`](./formatting-display) translates physical codes into the character printed on the user's keyboard (so `Shift+[Slash]` displays as `Shift+-` on a German keyboard). Firefox and Safari fall back to the US label.

## Let users choose their own shortcuts

Often the most reliable shortcut is the one a user chooses on their own keyboard. The [hotkey recorder](./custom-hotkey-recording) follows all of the rules in this guide automatically:

- It only captures presses that actually reach the page, so browser-reserved chords are skipped naturally in browser tabs.
- It never outputs `Shift` with a symbol (`Shift+/` records as `?`, German `Shift+7` records as `/`, or physical codes under `recordBy: 'code'`).
- On macOS, when `Command+Shift` on a non-US layout hides the shifted symbol, the recorder falls back to the physical code so the binding still fires when pressed again.

If your app syncs custom shortcuts across machines, see [Keep recorded shortcuts portable across platforms](./custom-hotkey-recording#keep-recorded-shortcuts-portable-across-platforms). You can also reject specific chords (such as browser tab shortcuts in an Electron app that also ships on the web) with `validate`:

```ts
import Alpine from 'alpinejs'
import { createHotkeyRecorder, createHotkeysScope } from '@tanstack/alpine-hotkeys'

const browserTabShortcuts = new Set([
  'Mod+W',
  'Mod+T',
  'Mod+N',
  'Mod+Shift+N',
  'Mod+Shift+T',
  'Mod+Shift+W',
])

Alpine.data('shortcutInput', () => {
  const hotkeys = createHotkeysScope()
  const recorder = createHotkeyRecorder(hotkeys, {
    validate: (hotkey) =>
      !browserTabShortcuts.has(hotkey) || 'The browser uses this shortcut.',
    onRecord: (hotkey) => saveHotkey(hotkey),
  })

  return {
    recorder,
    destroy() {
      hotkeys.destroy()
    },
  }
})
```

## Appendix: Migrating existing `Shift+symbol` strings

If you are updating existing code that wrote `Shift+` with a symbol, the right replacement depends on the layout the author used when writing it. For instance, `Shift+,` types `<` on US QWERTY, `;` on German, and `?` on French AZERTY. Look up the old string in the first column and pick the replacement from the layout it was authored on:

| Ambiguous | US QWERTY | German (Windows) | French AZERTY (Windows) |
| --- | --- | --- | --- |
| `` Shift+` `` | `~` | `` ` `` | `` ` `` |
| `Shift+-` | `_` | `_` | `Shift+6` |
| `Shift+=` | `+` | `=` | `+` |
| `Shift+[` | `{` | `[` | `[` |
| `Shift+]` | `}` | `]` | `]` |
| `Shift+\` | `\|` | `\` | `\` |
| `Shift+;` | `:` | `;` | `.` |
| `Shift+'` | `"` | `'` | `Shift+4` |
| `Shift+,` | `<` | `;` | `?` |
| `Shift+.` | `>` | `:` | `.` |
| `Shift+/` | `?` | `/` | `/` |
| `Shift+_` | `_` | `_` | `Shift+8` |
| `Shift++` | `+` | `*` | `+` |
| `Shift+:` | `:` | `:` | `/` |
| `Shift+"` | `"` | `"` | `Shift+3` |
| `Shift+<` | `<` | `>` | `>` |
| `Shift+!` | `!` | `!` | `§` |
| `Shift+#` | `#` | `'` | `#` |
| `Shift+$` | `$` | `$` | `£` |
| `Shift+&` | `&` | `&` | `Shift+1` |
| `Shift+*` | `*` | `*` | `Shift+[Backslash]` |
| `Shift+(` | `(` | `(` | `Shift+5` |
| `Shift+)` | `)` | `)` | `°` |

Reading the table:

- Strings whose replacement is identical on all three layouts (such as `Shift+?` or `Shift+@`) are omitted. Write the symbol directly (`?` or `@`).
- Keep any additional modifiers: on US QWERTY, `Mod+Shift+/` becomes `Mod+?`.
- Where `Shift` types a digit (such as on the French AZERTY digit row), keep `Shift` so `1` does not also fire on `&`.
- Non-US symbols like `§`, `£`, and `°` require registering the corresponding layout set in [Keyboard Layouts](./keyboard-layouts). (On French AZERTY, `Shift+*` types `µ`, which is mapped by physical position `Shift+[Backslash]`.)
- If you meant the physical key position rather than the character, use `Shift` with the physical code (such as `Shift+[Slash]`).
