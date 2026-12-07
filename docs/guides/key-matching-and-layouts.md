---
title: Key Matching & Layouts
id: key-matching-and-layouts
description: How TanStack Hotkeys resolves Mod across operating systems, enforces exact modifiers, matches logical characters vs. physical positions, and handles international keyboard layouts.
---

Matching a keypress sounds straightforward until your users run macOS, Windows, and Linux across QWERTY, AZERTY, QWERTZ, Dvorak, and non-Latin keyboards. TanStack Hotkeys defaults to character-based matching with targeted fallbacks so a single binding works for most users without per-layout code.

## `Mod` follows the operating system

`Mod` resolves to the operating system's primary shortcut modifier: Command (`Meta`) on macOS, and Control on Windows and Linux. Writing `Mod+S` once adapts to each user's machine automatically.

- **Platform detection.** Detected from `navigator` in the browser, and defaults to `'linux'` during server rendering where `navigator` does not exist. Pass `platform: 'mac' | 'windows' | 'linux'` to override detection in unit tests or SSR.
- **Canonical spellings.** On Windows and Linux, `Mod+S`, `Control+S`, and `ctrl+s` resolve to the same chord, so they match the same keypress and collide as duplicates. On macOS, `Mod+S` (`Meta+S`) and `Control+S` stay separate because Control is not the primary shortcut modifier there. String bindings keep the spelling you wrote, while chord objects normalize to canonical strings (`{ key: 'S', mod: true }` registers as `'Mod+S'`).

## Modifiers must match exactly

`Mod+S` will not fire on `Mod+Shift+S`, and `K` will not fire on `Shift+K`. Exact matching keeps pairs like `Mod+Z` (undo) and `Mod+Shift+Z` (redo) from colliding.

A few browser and OS rules shape how modifiers match:

- **Symbols typed with `Shift`.** Printable symbols like `?` (typed with `Shift+/` on a US keyboard) match without listing `Shift+`. Letters always distinguish `Shift` (`K` vs. `Shift+K`).
- **Modifier-only hotkeys are rejected.** Every hotkey needs a non-modifier key. TypeScript rejects strings like `Shift+Alt+Mod` or typos like `Ctl+K`; untyped strings log a dev warning and register nothing. Use the held-key APIs to react to modifiers alone.
- **`AltGr` is treated as character input.** On Windows and Linux, `AltGr` types characters such as `@` or `€`. Those presses match character bindings, not `Control+Alt` shortcuts, so typing an email address does not fire commands. On Windows, Left Ctrl + Left Alt acts as `AltGr` on layouts that have it, so avoid `Control+Alt` with letters, digits, or symbols for international users (German `Ctrl+Alt+E` types `€` and Polish `Ctrl+Alt+A` types `ą`). If `AltGr` produces no new character on a non-character key (such as `AltGr+Home`), Windows treats it as `Control+Alt+Home`, matching native apps.
- **IME composition pauses hotkeys.** While users compose text with an IME (Japanese, Chinese, Korean), all hotkeys pause, including the extra `Enter` Safari emits right after composition ends, so `Enter`, `Escape`, and arrow keys stay with the IME.
- **iOS auto-capitalization.** The iOS on-screen keyboard sometimes reports Return as `Shift+Enter` at the start of a sentence. If an `Enter` shortcut must work inside a text editor (`ignoreInputs: false`), register `Shift+Enter` as an alternate too.

## Logical characters vs. physical key positions

By default, bindings like `Mod+S` or `?` are **logical bindings**. They match `event.key`, the character produced by the user's active keyboard layout, case-insensitively (`S` and `s` are identical). Someone on Dvorak, Colemak, or French AZERTY presses the key labeled `S` to trigger `Mod+S`, wherever it sits physically.

When a shortcut should follow keyboard *geometry* instead of characters, such as `W`, `A`, `S`, `D` movement in a game or a row of canvas tools, use a **physical binding**. Wrap the DOM `event.code` in brackets (`[KeyW]`) or pass `code` in a chord object:

| Binding | Matches |
| --- | --- |
| `Mod+S` or `{ key: 'S', mod: true }` | The character `S` (`event.key`), with the layout fallbacks below |
| `Mod+[KeyS]` or `{ code: 'KeyS', mod: true }` | The physical `S` position on a US layout (`event.code`), ignoring layout |
| `Enter` | Either Enter key, including the numpad, unless `[NumpadEnter]` is also registered on the same target |
| `[Enter]` or `[NumpadEnter]` | Only that specific Enter key |

Keep these details in mind when using physical bindings:

- **Brackets on every code.** Wrap every physical code in brackets in string syntax, including keys that share a logical name like `[Enter]` and `[F13]`. Editor autocomplete and type checking cover all physical codes.
- **Object syntax.** Use `code` for physical bindings and `key` for logical ones. Never pass both, and never put brackets inside `key`.
- **Callback context.** `context.parsedChord.code` (and `step.code` in sequences) is defined only for physical bindings. Check `code !== undefined` before reading it.
- **Display labels.** Brackets are stripped in UI labels, so `Mod+[KeyS]` shows as `⌘ S` on macOS. In Chromium browsers (Chrome and Edge), display formatters swap physical keys for the character printed on the user's actual layout; Firefox and Safari fall back to the US label.

## How logical matching handles international layouts

`event.key` is the right starting point, but browsers report unhelpful or layout-specific characters in several common situations. Rather than breaking shortcuts for international users, TanStack Hotkeys falls back to key identity (`event.code` or legacy `keyCode`) in specific cases while keeping reported characters intact everywhere else.

### Non-Latin layouts

On a Russian, Greek, Hebrew, or other non-Latin layout, the `S` key types a local character like `ы`. Logical bindings such as `Mod+S` fall back to the key's position so shortcuts keep working without switching back to an English layout.

### macOS `Option` keys

Holding `Option` on macOS transforms letters into special characters (`Option+S` types `ß`, German `Option+L` types `@`). `Alt+S` and `Alt+L` still match based on the letter printed on the key (using `event.keyCode` first so French AZERTY `Alt+A` fires on the key labeled `A`, not the US `A` position).

### Dead keys and the digit row

Dead keys report `'Dead'` as `event.key`, and layouts like French AZERTY type `&` and `é` on the unshifted digit row. Falling back to key position keeps bindings like `Mod+1` and `Shift+1` working across layouts.

There are two intentional boundaries here:

- **Browser zoom stays intact.** When a digit key types `-`, `+`, or `=` (such as `-` on AZERTY's `6` key), pressing `Mod` with it lets the browser zoom instead of firing `Mod+6`. `Mod+Shift+6` still fires `Mod+6`.
- **Standalone dead keys.** A dead key pressed without `Control`, `Alt`, or `Command` only falls back on letter keys, the digit row, or US International accent keys (`'` and `` ` ``). For example, Swiss German `^` on the US `=` slot does not accidentally fire `=`. With `Control`, `Alt`, or `Command` held, a dead key always falls back to its position.

### Accented Latin letters and Turkish `I`

- **Accented letters (`ü`, `ö`, `ø`).** When pressed alone, they match only themselves. When held with `Control` or `Command` on a punctuation slot, they fall back to that slot so German `Cmd+ü` still triggers `Mod+[`.
- **Turkish `ı` and `İ`.** Treated as distinct letters rather than case variants of `I`/`i`. `ı` and `İ` match only themselves, while `I` matches `i` and `I` (and falls back on `ı` if no explicit `ı` binding exists).

### macOS `Cmd+Shift+symbol` quirks

When `Command` is held on macOS, browsers often report the *unshifted* character (`/` instead of `?`) on punctuation keys. TanStack Hotkeys compensates on US-position punctuation keys so `Cmd+Shift+/` fires `Mod+?` and `Cmd+Shift+=` fires `Mod++`, matching Windows. (Comma and period are excluded because most international layouts put `;` and `:` on shifted `,` and `.`.)

Off the US position, macOS still hides the shifted symbol: German `Cmd+Shift+ß` reports `/`, so `Mod+?` cannot fire there, and `Mod+!` never fires on a US Mac because `Cmd+Shift+1` reports `1` (register `Mod+Shift+1` instead; dev builds warn on `Mod+!` and `Mod+<` on macOS).

For any `Mod` shortcut that must work reliably on every Mac layout, prefer a letter or digit (`Mod+Shift+K`, `Mod+Shift+1`) or a physical code (`Mod+Shift+[Slash]`). See your framework's Choosing Valid Hotkeys guide for details.

### Saved `Shift+symbol` strings

TypeScript rejects `Shift` combined with a symbol (such as `Shift+/`), asking you to write `?` or `Shift+[Slash]` instead. For backward compatibility with saved user settings, untyped strings like `Shift+-` and `Shift+/` still match `_` and `?` wherever the layout places them.

### When the reported character always wins

Outside the fallbacks above, the character the key actually types wins, even if that key sits in a different spot than on US QWERTY:

- ASCII letters outside the digit row never fall back. On Dvorak, pressing `'` never fires `Q`.
- ASCII symbols do not fall back unless typed with `Shift` on a punctuation key or `Option` on a macOS letter key. On AZERTY, the US `/` slot types `+`, so `Cmd++` zooms instead of firing `Mod+/`.
- Named keys and numpad keys never fall back. With NumLock off, Numpad `1` reports `End` and triggers `End`, not `1`.

## Match priority

When more than one binding on the same target matches a single keypress, TanStack Hotkeys resolves the winner in this order:

1. **Active scope.** The nested or most recently activated scope wins, even if a binding in a lower-precedence scope matches more specifically.
2. **Exact character over fallback.** Within the winning scope, an exact `event.key` match beats a layout fallback.
3. **Physical over logical.** If a logical and a physical binding both match exactly on the same target and phase (such as `Enter` and `[NumpadEnter]` when pressing Numpad Enter), the physical binding wins.

### Full matching and ranking flow

Because modifier checks, `AltGr`, physical codes, layout fallbacks, and tie-breaking all run together on every keypress, here is the complete path from a `KeyboardEvent` to the winning hotkey:

```mermaid
flowchart TD
  E["KeyboardEvent"] --> IME{"IME composing?"}
  IME -- "Yes" --> NO["No match"]
  IME -- "No" --> MOD{"Control, Alt, and Meta match? (AltGr clears synthetic Ctrl+Alt)"}
  MOD -- "No" --> NO
  MOD -- "Yes" --> KIND{"Physical [Code] or logical key?"}
  KIND -- "Physical [Code]" --> PHYS{"Not AltGr, Shift matches, and event.code matches?"}
  PHYS -- "Yes" --> S3["Match (exact)"]
  PHYS -- "No" --> NO
  KIND -- "Logical key" --> EXACT{"event.key matches (or macOS Cmd+Shift+symbol)?"}
  EXACT -- "Exact key and Shift" --> S3
  EXACT -- "Symbol with implicit Shift" --> S2["Match (symbol)"]
  EXACT -- "No" --> FB{"Shift matches and layout fallback applies? (Non-Latin, macOS Option, dead key, digit row)"}
  FB -- "Yes (fallback key matches)" --> S1["Match (fallback)"]
  FB -- "No" --> NO
  S3 --> RANK["Pick winner: 1. Active scope, 2. Exact over symbol over fallback, 3. Physical over logical"]
  S2 --> RANK
  S1 --> RANK
```

## Type-checking international keys

All of the matching behavior above works automatically at runtime with zero configuration. If you also want TypeScript to accept layout-specific keys like `Ö`, `ß`, or `§` in your hotkey strings, see your framework's Keyboard Layouts guide to augment `Register.keys`.
