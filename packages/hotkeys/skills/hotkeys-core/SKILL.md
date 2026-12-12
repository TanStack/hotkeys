---
name: hotkeys-core
description: >-
  Use when adding, fixing, or reviewing keyboard shortcuts with TanStack
  Hotkeys: replacing keydown listeners or another shortcut library, choosing
  hotkey options and defaults, deciding how hotkeys turn on and off (enabled,
  scopes, targets), picking valid cross-platform hotkeys, sequences, or testing
  hotkeys. Load the framework adapter's skill alongside this when using a
  framework adapter.
metadata:
  purpose: >-
    Framework-neutral rules for TanStack Hotkeys: direct API usage, keeping
    sensible defaults unless an override is warranted, how hotkeys turn on and
    off, and progressive references for valid hotkeys, scopes, display, and
    testing.
  type: core
  library: '@tanstack/hotkeys'
  library_version: '0.46.0'
sources:
  - src/hotkey-manager.ts
  - src/match.ts
  - TanStack/hotkeys:docs/guides/sensible-defaults.md
  - TanStack/hotkeys:docs/guides/inputs-and-browser-defaults.md
  - TanStack/hotkeys:docs/guides/key-matching-and-layouts.md
  - TanStack/hotkeys:docs/guides/ui-libraries-and-overlays.md
  - TanStack/hotkeys:docs/framework/react/guides/choosing-valid-hotkeys.md
  - 'TanStack/hotkeys:packages/react-hotkeys/tests/skills/editor-shortcuts/**'
---

# TanStack Hotkeys Core

Call the library's APIs directly in the component or module that owns each action. Import everything from your framework adapter package (it re-exports `@tanstack/hotkeys`; never install `@tanstack/hotkeys` separately alongside an adapter). Call `getHotkeyManager().register(...)` directly only in vanilla JS or code outside components.

## Prefer the library APIs directly

Calling TanStack Hotkeys APIs directly where each action lives gives you the strongest TypeScript inference, hotkey string validation, and full feature support (sequences, options, scopes, recorders, devtools, and app hotkeys). Many patterns that previously required custom wrappers or registries now have built-in APIs, especially `defineAppHotkeys` (`@tanstack/hotkeys#app-hotkeys`) for global shortcut catalogs and user customization. If you do write a small app-specific helper, preserve TanStack Hotkeys' generic types instead of widening hotkeys to `string` and casting.

Reach for the built-in API before hand-rolling:

- `keydown` listener checking `event.key`, `metaKey`, or `ctrlKey` -> register a hotkey such as `'Mod+S'` (or call `matchesKeyboardEvent(event, 'Mod+Enter')` inside a widget's own key handler).
- `isMac` checks or `⌘`/`Ctrl` label maps -> use `Mod` in the hotkey string and the adapter's display/ARIA formatters.
- Custom shortcut map, help dialog list, or command palette action map -> use `meta: { name }` with the registrations list (and `view.trigger()` to run callbacks), or load `@tanstack/hotkeys#app-hotkeys` for an app-wide catalog and user rebinding.
- Global "shortcuts enabled" boolean or modal stack tracker -> use scopes (`exclusive` for dialogs).
- Manual `keydown`/`keyup` tracking or key capture -> use the adapter's held-key, lock-state, hint, and recorder APIs.
- Looping `enabled: false` to disable single-key shortcuts -> use `suspendCharacterKeys` on the root provider or `getHotkeyManager().suspendCharacterKeys()`.

## Keep the defaults unless you have a reason

The defaults (`preventDefault: true`, `stopPropagation: true`, `ignoreInputs: 'auto'`, `eventType: 'keydown'`, `capture: false`, `requireReset: false`) are tuned for real apps. Leave them untouched unless one of the cases below applies:

- `Mod` resolves to Command on macOS and Control on Windows/Linux.
- `preventDefault: true` and `stopPropagation: true` run only when a hotkey matches.
- `ignoreInputs: 'auto'` skips typing and navigation keys in inputs and focused native/ARIA controls while still firing `Mod` chords, `Escape`, `F1`-`F24`, and media keys. A hotkey whose `target` is the control itself always receives its events.
- Chords fire on `keydown` and repeat while held; sequences allow `1000` ms between steps and ignore repeat.

When overriding an option IS warranted:

- `ignoreInputs: true`: a document-level `Mod` chord collides with native text editing (`Mod+Z`, `Mod+Shift+Z`, `Mod+A`, `Mod+C`, `Mod+X`, `Mod+V`, `Mod+B`) and inputs should keep native behavior. (For one editor or canvas area, set `target` to that element instead.)
- `ignoreInputs: false`: a typing or navigation key intentionally needs to fire wherever focus is. It also takes the key from focused buttons and links, so for `Enter` in one text box set `target` to that box instead and leave `ignoreInputs` alone.
- `preventDefault: 'always'`: a disabled or out-of-scope chord like `Mod+S` must still block the browser action (Save Page) without running the callback. Keep default `true` for keys disabled to hand back to the browser (`Mod+C`, `Mod+Z`, `Tab`, or single-key shortcuts behind a user off switch). Do not leave a hotkey enabled and return early, or it stays `'active'` in lists and hints.
- `preventDefault: false` or `stopPropagation: false`: purely observing a keypress without blocking the browser or other listeners.
- `requireReset: true`: toggles (sidebars, panels) so holding the keys does not flicker.
- `capture: true`: an app shortcut must run before a focused child widget handles and stops the key.
- `ignoreDefaultPrevented: true`: a UI library or rich-text editor prevents keys before your hotkey runs without stopping propagation; set this in shared defaults.

## Turn hotkeys on and off

Use the simplest mechanism that fits:

1. **Component lifetime:** register in the component that owns the action so it cleans up on unmount.
2. **`enabled`:** conditional availability inside a mounted component (boolean or cheap getter).
3. **Scope:** toggle a group of hotkeys together (tab, pane, or `exclusive` dialog). Give every open exclusive dialog a unique per-instance scope name so stacked dialogs do not share one scope.
4. **`target`:** fire only while focus is on or inside an element (add `tabindex="0"` if the container is not focusable).

## Core pitfalls

- **Modifiers match exactly.** `ArrowDown` never fires with `Shift` held; register `Shift+ArrowDown` instead of checking `event.shiftKey`.
- **Write symbols directly, never `Shift+symbol`.** Write `'?'` and `'Mod+?'`, not `'Shift+/'` or `'Mod+Shift+/'`.
- **Key names are case-sensitive.** Spell named keys as typed (`Escape`, `ArrowUp`, `F1`, `+`); only letters are case-insensitive. Untyped strings from JS or storage that are modifier-only or use unknown modifiers (such as `Ctl+K`) register nothing; validate them with `validateHotkey`.
- **Avoid overlapping sequence prefixes.** With `G` and `['G', 'G']`, the first press runs `G`; with `['G', 'G']` and `['G', 'G', 'G']`, three presses run both. Read `matchedStepCount` from registrations for pending-step UI.

## Further references

Load these only when the task hits that area:

- Reliable shortcuts, browser/OS reserved chords, `Shift+symbol`, macOS `Mod+symbol`, `AltGr`, physical `[KeyW]` bindings, platform objects/`alternates`, custom `Register.keys` -> [Choosing valid hotkeys](references/choosing-hotkeys.md).
- Nested scopes, stacked dialogs, `exclusive`/`allow`, automatic `Escape` overlay ownership, UI libraries -> [Scopes and overlays](references/scopes-and-overlays.md).
- Display labels, `aria-keyshortcuts`, WCAG 2.1.4 `suspendCharacterKeys`, SSR platform, RTL labels -> [Display and accessibility](references/display-and-accessibility.md).
- Writing unit or integration tests -> [Testing hotkeys](references/testing.md).
- App-wide shortcut catalogs, cheat sheets, command palettes, rebinding, recording -> load `@tanstack/hotkeys#app-hotkeys`.

## API discovery

Read installed `.d.ts` files for exact types and options: your adapter's `dist/*.d.ts`, plus core `hotkey.types.d.ts` and `hotkey-manager.d.ts`. Under pnpm, core sits beside the adapter: `ls "$(realpath node_modules/@tanstack/<adapter>-hotkeys)/../hotkeys/dist"`.
