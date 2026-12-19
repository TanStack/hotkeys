---
title: Sensible Defaults
id: sensible-defaults
description: Why TanStack Hotkeys behaves the way it does out of the box, with a summary of every default and links to deep dives on inputs, key matching, and overlays.
---

Keyboard shortcuts should not require five options on every call. Without any configuration, `Mod+S` maps to Command+S on macOS and Control+S elsewhere, keeps the browser's Save Page dialog closed, continues working while typing inside a `<textarea>`, and matches across international keyboard layouts.

The guides in this section explain *why* each default works the way it does, so you know what runs under the hood and when to override it:

- **This page:** a quick overview of every default, plus event timing, targets, sequence timeouts, and duplicate warnings.
- **[Inputs & Browser Behavior](./inputs-and-browser-defaults):** how `ignoreInputs: 'auto'` protects text fields and native controls, and how `preventDefault` and `stopPropagation` interact with the browser.
- **[Key Matching & Layouts](./key-matching-and-layouts):** how `Mod`, exact modifiers, logical vs. physical keys, `AltGr`, IME composition, and layout fallbacks work.

## At a glance

| Behavior | Default | Change it with | Deep dive |
| --- | --- | --- | --- |
| `Mod` modifier | Command on macOS, Control on Windows and Linux | `platform` | [`Mod` follows the OS](./key-matching-and-layouts#mod-follows-the-operating-system) |
| Key identity | Character the key types (`event.key`), with layout fallbacks | `[KeyS]` physical bindings | [Logical vs. physical keys](./key-matching-and-layouts#logical-characters-vs-physical-key-positions) |
| Modifiers | Exact match required | List every modifier in the binding | [Modifiers must match exactly](./key-matching-and-layouts#modifiers-must-match-exactly) |
| Typing in inputs | Single keys and `Shift` or `Alt` chords ignored; `Control`/`Meta` chords, `Escape`, function keys, and media keys fire | `ignoreInputs` | [Typing in inputs](./inputs-and-browser-defaults#typing-in-inputs-does-not-trigger-shortcuts) |
| Browser behavior | Calls `preventDefault()` and `stopPropagation()` when matched | `preventDefault`, `stopPropagation` | [Preventing browser actions](./inputs-and-browser-defaults#preventing-browser-actions) |
| Disabled or inactive hotkeys | Browser acts on the key | `preventDefault: 'always'` | [Hotkeys that cannot fire](./inputs-and-browser-defaults#hotkeys-that-cannot-fire-leave-the-key-alone) |
| When a chord fires | On `keydown`, and repeats while held | `eventType`, `requireReset` | [Chords fire on `keydown`](#chords-fire-on-keydown-and-repeat-while-held) |
| Listener target | `document` | `target` | [Listeners attach to `document`](#listeners-attach-to-document-in-the-bubble-phase) |
| Event phase | Bubble phase (after widget handlers inside `target`) | `capture` | [Bubble phase vs. `capture: true`](#bubble-phase-vs-capture-true) |
| Already-prevented keys | Hotkeys still fire | `ignoreDefaultPrevented` | [Skip already-handled keys](./ui-libraries-and-overlays#skip-keys-a-library-already-handled) |
| Sequence step timeout | 1 second (`1000` ms) | `timeout` | [Sequences allow 1 second](#sequences-allow-1-second-between-steps) |
| Hotkey hints | Show after a modifier is held, or a sequence is started, for 250 ms | `delay`, `hotkeyHintMode` | [Hotkey hints wait 250 milliseconds](#hotkey-hints-wait-250-milliseconds) |
| Duplicate registrations | Allowed, with a development console warning | `conflictBehavior` | [Duplicate registrations warn](#duplicate-registrations-warn-in-development) |
| Recording | Portable names with physical fallbacks; `Escape`, `Tab`, and blur cancel | `recordBy`, `recordTab`, `cancelOnBlur` | [Recording defaults](#defaults-for-other-features) |
| Held key state | Resets on window blur, tab switch, context menu, and macOS `Command` release | Automatic | [Held key defaults](#defaults-for-other-features) |
| Display formatting | Symbols on macOS (`⇧ ⌘ S`), text elsewhere (`Ctrl+Shift+S`) | Label formatter options | [Display defaults](#defaults-for-other-features) |

## Chords fire on `keydown` and repeat while held

By default, chords fire on `keydown` and repeat on every OS auto-repeat tick while the user holds the key down. That matches how native apps handle repeatable actions like holding `Mod+Z` to undo several steps or holding an arrow key to scroll.

Two options cover the cases where repeat is not what you want:

- **Prevent repeat (`requireReset: true`).** Best for toggles such as opening and closing a sidebar or panel, where holding the key would flicker the UI. The hotkey fires once and waits until the user releases the key or a modifier, or starts a fresh non-repeat press. Relying on a fresh press as well as `keyup` prevents keys from getting stuck when macOS drops `keyup` events while `Command` is held.
- **Fire on release (`eventType: 'keyup'`).** Fires when the user releases the key or one of its modifiers after a matching press, as long as no other key was pressed in between. Even on `keyup`, the library still prevents the browser's `keydown` default action unless you set `preventDefault: false`, and it still fires reliably when macOS drops keyups under `Command`.

## Listeners attach to `document` in the bubble phase

Hotkeys listen on `document` by default so shortcuts work regardless of which element has focus. Internally, TanStack Hotkeys attaches at most one `keydown` and one `keyup` listener per target (plus a capture pair if any hotkey uses `capture: true`), no matter how many shortcuts you register.

- Pass an element `target` to scope a shortcut to focus inside that element, adding `tabIndex={0}` if the container is not natively focusable.
- Same-origin iframes and popups work too. Pass their `document`, `window`, or an element inside them as `target`, and `ignoreInputs` follows automatically.
- During server rendering, no DOM listeners are attached.

### Bubble phase vs. `capture: true`

Listening in the bubble phase means a focused widget's own `onKeyDown` handler runs before your hotkey and can call `stopPropagation()` to claim the key.

One quirk to keep in mind for delegated event frameworks (React, Svelte, Solid, and Octane): those frameworks attach their own `onKeyDown` listeners at the app root or `document`. Because of that, an element-targeted hotkey runs after delegated handlers on the page, and calling `stopPropagation()` on an element hotkey will not block an outer framework `onKeyDown`.

When an app-level shortcut must run *before* a focused widget sees the key, such as `Mod+Backspace` closing a panel before a tab strip handles Backspace, set `capture: true`. It works for both `keydown` and `keyup` and still respects `ignoreInputs`.

## Sequences allow 1 second between steps

A multi-key sequence like `['G', 'G']` completes when each step arrives within `1000` ms (`timeout`). One second is long enough to feel comfortable for two-hand sequences without holding stale partial state for too long.

While a sequence is in progress:

- Standalone modifiers (`Shift`), lock keys (`CapsLock`, `NumLock`), `Fn`, and dead keys do not reset progress unless they match a step of another sequence. That lets sequences like `['Shift+R', 'Shift+T']` work naturally.
- Key auto-repeat never counts as a second step, so holding `G` will not trigger `['G', 'G']`.
- Pressing an unrelated key clears progress, unless that key matches the sequence's first step. If it does, it starts a fresh attempt right away, so typing `G X G G` still triggers `['G', 'G']`.
- Progress clears automatically when the timeout expires so pending-key UI indicators disappear on time.

## Hotkey hints wait 250 milliseconds

A hint, such as a `<kbd>` badge next to a button, shows once the user has held one of the hotkey's modifiers or has been partway through its sequence for 250 milliseconds. People who already know a shortcut press it faster than that, so hints stay out of their way. Someone who pauses to remember the next key sees what they can press.

Change the wait with `delay`, where `0` shows hints at once. The app-wide hint mode can also turn hints off or show them all the time, which helps people who cannot hold a key down. See the Hotkey Hints guide for your framework, such as [React](../framework/react/guides/hotkey-hints.md#how-hints-decide-when-to-appear).

## Duplicate registrations warn in development

Registering two hotkeys with the same canonical binding, target, scope, and `eventType` logs a console warning in development and runs both callbacks. Because canonical matching resolves `Mod`, registering both `Mod+S` and `Meta+S` on macOS triggers a warning.

Set `conflictBehavior` to `'error'` to throw instead, or `'allow'` to keep both silently. Development warnings check `process.env.NODE_ENV`, so bundlers strip them in production. If you load the library without a bundler where no `process` global exists, use `validateHotkey` or `assertValidHotkey` to validate strings, or set `conflictBehavior: 'error'`.

## Defaults for other features

The remaining helpers also ship with opinionated defaults, covered in full in your framework's dedicated guides:

- **Recording:** Captures portable hotkey strings (`Mod+S`, `?`, `Mod+1`) with physical-code fallbacks where browsers differ across platforms. Registered hotkeys pause while recording, and `Escape`, `Tab`, `Shift+Tab`, or window blur cancel so keyboard users are never trapped.
- **Held keys:** Clears held state on window blur, tab switch, native context menu, and macOS `Command` release so keys never stay stuck.
- **Display formatting:** Uses symbols on macOS (`⇧ ⌘ S`) and text names on Windows and Linux (`Ctrl+Shift+S`), and adapts physical bindings to the user's keyboard layout where the browser exposes it.
- **Character-key accessibility:** Single-key shortcuts like `K` or `['G', 'G']` need a user setting to turn them off, remap them, or scope them to a focused element under WCAG 2.1.4. See your framework's Accessibility guide.

## Changing the defaults

Every option can be set on an individual registration. To change defaults across your whole app or a subtree, configure your framework adapter:

<!-- ::start:framework -->

# React

Pass `defaultOptions` to `HotkeysProvider`. See [Options and shared defaults](../framework/react/guides/hotkeys.md#options-and-shared-defaults).

# Preact

Pass `defaultOptions` to `HotkeysProvider`. See [Options and shared defaults](../framework/preact/guides/hotkeys.md#options-and-shared-defaults).

# Solid

Pass `defaultOptions` to `HotkeysProvider`. See [Options and shared defaults](../framework/solid/guides/hotkeys.md#options-and-shared-defaults).

# Angular

Pass `defaultOptions` to `provideHotkeys`. See [Options and shared defaults](../framework/angular/guides/hotkeys.md#options-and-shared-defaults).

# Vue

Pass `default-options` to `HotkeysProvider`. See [Options and shared defaults](../framework/vue/guides/hotkeys.md#options-and-shared-defaults).

# Svelte

Pass `defaultOptions` to `HotkeysProvider`. See [Options and shared defaults](../framework/svelte/guides/hotkeys.md#options-and-shared-defaults).

# Lit

Lit has no shared defaults. Pass options to each hotkey, and share an options object between hotkeys that need the same ones. See [Share options across hotkeys](../framework/lit/guides/hotkeys.md#share-options-across-hotkeys).

# Alpine

Pass default options to `createHotkeysScope`. See [Options and shared defaults](../framework/alpine/guides/hotkeys.md#options-and-shared-defaults).

# Ember

Pass default options to `createHotkeysScope`. See [Options and shared defaults](../framework/ember/guides/hotkeys.md#options-and-shared-defaults).

# Octane

Pass `defaultOptions` to `HotkeysProvider`. See [Options and shared defaults](../framework/octane/guides/hotkeys.md#options-and-shared-defaults).

# Vanilla

The core package has no shared defaults. Pass options to each hotkey, and share an options object between hotkeys that need the same ones. See [Share options across hotkeys](../framework/vanilla/guides/hotkeys.md#share-options-across-hotkeys).

<!-- ::end:framework -->
