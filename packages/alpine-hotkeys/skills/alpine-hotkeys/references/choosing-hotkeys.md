# Choosing valid hotkeys

Prefer the intended character. Use `Mod+S` for Save and `?` for Help, even if the request calls it Shift+/. Keep other modifiers, so Mod+Shift+/ becomes `Mod+?`. See `ShiftableKey` in `key.types.d.ts` for valid Shift combinations.

Keep binding literals narrow. The core `hotkey(...)` helper checks a reusable constant and preserves its type. Avoid casting a failing binding or switching to a physical code to silence a type error. In Lit, the adapter's `hotkey` is a decorator. The helper requires a direct dependency on `@tanstack/hotkeys`.

## Shortcuts reserved by browsers and operating systems

TypeScript still accepts these chords because they can work in installed PWAs, fullscreen mode, or Electron, but regular browser tabs or the OS intercept them before your page sees them:

- **Browser tabs:** `Mod+W`, `Mod+T`, `Mod+N`, `Mod+Shift+W`, `Mod+Shift+T`, `Mod+Shift+N`, `Control+Tab`, `Control+Shift+Tab`, `Control+PageUp`/`Control+PageDown` (Windows/Linux), and `Mod+Q` (macOS Chrome/Safari).
- **Operating systems:** Windows `Control+Alt+Delete` and most `Meta` (Windows-key) chords; macOS `Command+Tab`, `Command+Space`, `Command+Option+Escape`; Linux `Control+Alt+F1`-`F12` and desktop `Super` chords.
- **Focus navigation:** avoid binding `Tab`, `Shift+Tab`, or `F6` on `document`; scope them to a specific element `target`.

## macOS punctuation and Windows AltGr

- **macOS `Mod+symbol` on non-US layouts:** with `Command` held, macOS reports different characters on some punctuation keys. `Mod+?` works on US/UK/French/Italian Macs, but misses German, Dvorak, Spanish, and Swedish Macs; `Mod+!` does not fire on a US Mac (use `Mod+Shift+1`). For critical shortcuts that must work on every Mac layout, prefer a letter or digit (`Mod+Shift+K` or `Mod+Shift+1`). For an existing shortcut, consider a platform override or `alternates`.
- **macOS `Option` + shifted symbol:** `Alt+?` and `Mod+Alt+?` cannot fire on a US Mac (Option+Shift+/ types `¿`). Choose a letter or offer an alternate shortcut.
- **Windows `Control+Alt` (`AltGr`):** Windows treats `Control+Alt` as `AltGr` on international layouts (for example, German `Control+Alt+Q` types `@`). Avoid `Control+Alt` with letters, digits, or symbols for international apps.

## Platform-specific shortcuts and alternate bindings

Use one registration call instead of branching on `detectPlatform()` (which returns `'linux'` during SSR):

- **Different keys per platform:** pass `{ default: 'Mod+Y', mac: 'Mod+Shift+Z' }`. Pass `null` to omit a platform. App hotkey defaults and display/ARIA formatters accept the same object.
- **Multiple bindings for one action:** pass `{ default: 'Space', alternates: ['K', 'MediaPlayPause'] }`. Each alternate can be a chord, a sequence, or a platform object. Note that an array inside `alternates` is a sequence: `['G', 'P']` is two single-key alternates, while `[['G', 'P']]` is one two-step sequence.
- **Listing registrations with alternates:** each resolved hotkey registers separately with `alternateOf` pointing to the first registration's `id`. Group by `alternateOf ?? id` after filtering by `status` to render one row per action.

## Adding keyboard layouts to TypeScript types

Hotkey strings accept US QWERTY punctuation by default, so `Mod+Ö` is a type error (do not cast it). To accept another layout's keys in types, augment `Register` in the adapter module you import from (or `'@tanstack/hotkeys'` in vanilla JS apps without an adapter):

```ts no-check
import type { GermanKeys, UsKeys } from '@tanstack/<adapter>-hotkeys'

declare module '@tanstack/<adapter>-hotkeys' {
  interface Register {
    keys: UsKeys | GermanKeys
  }
}
```

Keep `UsKeys` in the union unless the app drops US punctuation. Prefer the US binding when a key maps naturally across layouts (`Mod+;` already matches German `Ctrl+Ö` via layout fallback).

## Fixed key positions

Use physical codes only as a last resort when the position itself matters, such as keeping movement controls in the same arrangement across layouts. For example, `[KeyW]` follows the US W position even when the key types a different letter. A request phrased as Shift+/ alone does not imply a fixed position.
