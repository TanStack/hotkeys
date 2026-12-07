---
title: Type Keys from Other Keyboard Layouts in Alpine
id: keyboard-layouts
description: Register international keyboard layout key sets in TypeScript so hotkey strings type-check with keys such as Ö, ß, and §.
---

By default, hotkey strings type-check against US QWERTY keys, so `this.hotkeys.createHotkey('Mod+Ö', toggleComment)` reports a TypeScript error even though it already matches at runtime when a German user presses `Ctrl+Ö` or `Cmd+Ö`.

Augmenting `Register.keys` tells TypeScript to accept characters from additional layouts too. It affects types only, adds zero runtime code to your bundle, and does not change how keys match. For how TanStack Hotkeys matches keys across international layouts at runtime, see [Key Matching & Layouts](../../../guides/key-matching-and-layouts.md).

## When you do not need extra layout sets

Most apps never need to register additional layouts. Standard A to Z, 0 to 9, and common US punctuation already match across international keyboards automatically:

- `Mod+S` matches on a Russian keyboard where that key types `ы`.
- `Mod+;` matches on German `Ctrl+Ö` and Spanish `Ctrl+Ñ` in the same physical slot.
- On Greek, Cyrillic, and Hebrew keyboards, prefer `Mod+A` over `Mod+Ф` so shortcuts keep working if the user switches back to Latin.

Register layout sets only when you intentionally bind layout-specific keys (such as a single-key `ß` shortcut or shortcuts labeled `Ö` in a localized UI).

## Register layouts

Augment `Register.keys` with a union of the layout sets your app targets:

```ts
import type { GermanKeys, UsKeys } from '@tanstack/alpine-hotkeys'

declare module '@tanstack/alpine-hotkeys' {
  interface Register {
    keys: UsKeys | GermanKeys
  }
}
```

Place this declaration anywhere in your TypeScript project (such as `main.ts`, where you start Alpine). If you also declare [App (Global) Hotkeys](./app-hotkeys), add `keys` to the same `Register` block or a separate `declare module` block; TypeScript merges both.

```ts
this.hotkeys.createHotkey('Mod+Ö', () => toggleComment())
this.hotkeys.createHotkey('ß', () => toggleSidebar())
this.hotkeys.createHotkey('Mod+[', () => outdent()) // Valid because UsKeys is in the union
this.hotkeys.createHotkey('Mod+Ñ', () => search()) // Type error: SpanishKeys is not registered
```

All owner methods (`createHotkeys`, `createHotkeyHint`, `createFormatForDisplay`), app hotkeys, custom hotkeys, and the `Hotkey` and `HotkeyChord` types pick up the registered union automatically.

TypeScript checks only hotkeys in your TypeScript files (such as `Alpine.data` components). Alpine evaluates `x-init` and other attribute expressions at runtime, so a hotkey written in HTML markup like `$hotkeys.createHotkey('Mod+Ö', ...)` runs without compile-time checking.

## What registration changes

- **Replaces `UsKeys` unless you include it.** Keep `UsKeys` in the union if you still want US punctuation like `[`. With `keys: GermanKeys` alone, `Mod+[` fails type-checking because German types `[` via `AltGr` or `Option`.
- **Always allowed.** A to Z, 0 to 9, named keys (`Escape`, `F1`), and physical codes (`[KeyS]`) stay valid under every registration.
- **Casing.** Write letters uppercase (`Mod+Ö`, not `Mod+ö`), leaving `ß` and Turkish dotless `ı` as typed.
- **Shift-typed characters.** Layout letters typed with `Shift` (such as Turkish `İ` or Swiss German `È`) require `Shift+` (`Shift+İ`). Shift-typed symbols like `§` (German `Shift+3`) match without `Shift+`, and TypeScript rejects `Shift+§` just like any other `Shift+symbol` string.
- **Recorder.** `createHotkeyRecorder` captures whatever key the user presses, even outside your registered TypeScript union.

## Available key sets

Identical layouts share a set under multiple aliases (such as `AustrianKeys` and `GermanKeys`). Each set includes characters typed unshifted or with `Shift` across Windows, macOS, and Linux, excluding dead keys and `AltGr`/`Option` characters:

| Set | Layouts |
| --- | --- |
| `UsKeys` | US QWERTY (default) |
| `UkKeys` | UK (British) |
| `GermanKeys`, `AustrianKeys` | German and Austrian QWERTZ |
| `SwissGermanKeys`, `SwissFrenchKeys` | Swiss German and Swiss French |
| `FrenchKeys`, `BelgianKeys` | French and Belgian AZERTY |
| `CanadianFrenchKeys` | Canadian French |
| `SpanishKeys`, `LatinAmericanKeys` | Spanish (Spain) and Latin American |
| `PortugueseKeys`, `BrazilianKeys` | Portuguese (Portugal) and Brazilian ABNT2 |
| `ItalianKeys` | Italian |
| `DanishKeys`, `NorwegianKeys` | Danish and Norwegian |
| `SwedishKeys`, `FinnishKeys` | Swedish and Finnish |
| `IcelandicKeys` | Icelandic |
| `CzechKeys`, `SlovakKeys`, `HungarianKeys` | Czech, Slovak, and Hungarian QWERTZ |
| `CroatianKeys`, `SlovenianKeys`, `SerbianLatinKeys` | Croatian, Slovenian, and Serbian (Latin) |
| `EstonianKeys`, `LithuanianKeys` | Estonian and Lithuanian |
| `TurkishKeys` | Turkish Q |
| `RomanianKeys` | Romanian (standard) |
| `GreekKeys`, `RussianKeys`, `UkrainianKeys`, `BulgarianKeys`, `HebrewKeys` | Greek, Russian, Ukrainian, Bulgarian (BDS), and Hebrew |

Polish and Latvian share US QWERTY base keys without `AltGr`, and most Dutch users use US International, so they do not need separate sets.

Try German layout bindings interactively in the [Keyboard Layouts example](../examples/keyboard-layouts).
