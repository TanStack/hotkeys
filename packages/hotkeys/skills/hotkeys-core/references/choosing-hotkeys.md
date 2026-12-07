# Choosing valid hotkeys

Use these rules when picking new shortcuts or debugging why a shortcut fails on another OS, browser, or keyboard layout.

## Safe defaults for new shortcuts

- **Prefer `Mod` with letters or digits** (`Mod+S`, `Mod+K`, `Mod+Shift+K`, `Mod+1`) for core commands. These work across Windows, macOS, Linux, and international layouts.
- **Write the typed symbol directly, never `Shift+symbol`.** TypeScript rejects `Shift` combined with any symbol (such as `'Shift+/'` or `'Mod+Shift+/'`) because different layouts put different symbols on `Shift`. Write `'?'` or `'Mod+?'` for the character, or `'Shift+[Slash]'` for the physical key. `Shift` is valid with letters (`Shift+K`), digits (`Shift+1`), named keys (`Shift+Tab`), and physical codes (`Shift+[Slash]`).
- **Use physical codes only when key position matters.** Bindings like `'[KeyW]'` or `'Shift+[Slash]'` match `event.code` regardless of layout (good for WASD movement or spatial tool rows). Keep logical letters (`'Mod+S'`) for mnemonic commands.

## Browser and OS reserved chords

TypeScript still accepts these chords because they can work in installed PWAs, fullscreen mode, or Electron, but regular browser tabs or the OS intercept them before your page sees them:

- **Browser tabs:** `Mod+W`, `Mod+T`, `Mod+N`, `Mod+Shift+W`, `Mod+Shift+T`, `Mod+Shift+N`, `Control+Tab`, `Control+Shift+Tab`, `Control+PageUp`/`Control+PageDown` (Windows/Linux), and `Mod+Q` (macOS Chrome/Safari).
- **Operating systems:** Windows `Control+Alt+Delete` and most `Meta` (Windows-key) chords; macOS `Command+Tab`, `Command+Space`, `Command+Option+Escape`; Linux `Control+Alt+F1`-`F12` and desktop `Super` chords.
- **Focus navigation:** avoid binding `Tab`, `Shift+Tab`, or `F6` on `document`; scope them to a specific element `target`.

## Cross-layout quirks to avoid

- **macOS `Mod+symbol` on non-US layouts:** with `Command` held, macOS reports different characters on some punctuation keys. `Mod+?` works on US/UK/French/Italian Macs, but misses German, Dvorak, Spanish, and Swedish Macs; `Mod+!` does not fire on a US Mac (use `Mod+Shift+1`). For critical shortcuts that must work on every Mac layout, use a letter/digit (`Mod+Shift+K`), a physical code (`Mod+Shift+[Slash]`), a platform override, or `alternates`.
- **macOS `Option` + shifted symbol:** `Alt+?` and `Mod+Alt+?` cannot fire on a US Mac (Option+Shift+/ types `¿`). Use a letter or physical code (`Alt+Shift+[Slash]`).
- **Windows `Control+Alt` (`AltGr`):** Windows treats `Control+Alt` as `AltGr` on international layouts (for example, German `Control+Alt+Q` types `@`). Avoid `Control+Alt` with letters, digits, or symbols for international apps.

## Platform overrides and alternates

Use one registration call instead of branching on `detectPlatform()` (which returns `'linux'` during SSR):

- **Different keys per platform:** pass `{ default: 'Mod+Y', mac: 'Mod+Shift+Z' }`. Pass `null` to omit a platform. App hotkey defaults and display/ARIA formatters accept the same object.
- **Multiple bindings for one action:** pass `{ default: 'Space', alternates: ['K', 'MediaPlayPause'] }`. Each alternate can be a chord, a sequence, or a platform object. Note that an array inside `alternates` is a sequence: `['G', 'P']` is two single-key alternates, while `[['G', 'P']]` is one two-step sequence.
- **Listing registrations with alternates:** each resolved hotkey registers separately with `alternateOf` pointing to the first registration's `id`. Group by `alternateOf ?? id` after filtering by `status` to render one row per action.

## International layout keys in TypeScript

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
