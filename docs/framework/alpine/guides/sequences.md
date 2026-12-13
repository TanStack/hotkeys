---
title: Multi-Key Sequences and Vim-Style Shortcuts in Alpine
id: sequences
description: Register multi-key sequences in Alpine, such as G then H, configure step timeouts, handle overlapping prefixes, and show pending keys in your UI.
---

A sequence is a shortcut made of chords pressed one after another, such as `G` then `H` to navigate home, VS Code's `Ctrl+K` then `Ctrl+C`, or Vim-style commands.

`createHotkey` and `createHotkeys` on an owner from `createHotkeysScope` accept sequences anywhere a chord is accepted, with the same `target`, `enabled`, `scope`, and `meta` options. This guide covers what is specific to sequences.

## Register a sequence

Pass an array of chords to `createHotkey`:

```ts
import Alpine from 'alpinejs'
import { createHotkeysScope } from '@tanstack/alpine-hotkeys'

Alpine.data('app', () => ({
  hotkeys: createHotkeysScope(),
  init() {
    // Press G, then H
    this.hotkeys.createHotkey(['G', 'H'], () => goHome())
  },
  destroy() {
    this.hotkeys.destroy()
  },
}))
```

You can mix chords and sequences in the same `createHotkeys` call:

```ts
this.hotkeys.createHotkeys([
  { hotkey: 'Mod+K', callback: () => openSearch() },
  { hotkey: ['G', 'H'], callback: () => goHome() },
  { hotkey: ['G', 'S'], callback: () => goToSettings() },
])
```

In a sequence callback, `context.kind` is `'sequence'` and `context.parsedSequence` holds each parsed step:

```ts
this.hotkeys.createHotkey(['Mod+K', 'Mod+C'], (event, context) => {
  console.log(context.hotkey) // ['Mod+K', 'Mod+C']
  console.log(context.parsedSequence.map((step) => step.key)) // ['K', 'C']
})
```

### Writing sequence steps

Each step uses the exact same chord syntax as a single hotkey: strings, physical codes, or `RawHotkeyChord` objects.

```ts
this.hotkeys.createHotkey(['G', 'H'], () => goHome()) // G then H on any layout
this.hotkeys.createHotkey(['[KeyG]', '[KeyH]'], () => goHome()) // Physical G and H positions
this.hotkeys.createHotkey(['Mod+K', 'Mod+C'], () => commentLine()) // Command+K then Command+C on macOS
this.hotkeys.createHotkey(['G', 'Shift+G'], () => scrollToBottom()) // Different modifiers per step
this.hotkeys.createHotkey(['Shift+R', 'Shift+T'], () => runTests()) // Modifiers can stay held between steps
this.hotkeys.createHotkey([{ key: 'K', mod: true }, 'C'], () => openChat()) // Mix objects and strings
```

A single-element array like `['Escape']` normalizes to a plain chord `'Escape'`.

## Time between steps

Each step must follow the previous one within `timeout` milliseconds (`1000` by default). Set `timeout` on individual sequences or pass a shared default to `createHotkeysScope`:

```ts
this.hotkeys.createHotkey(['D', 'D'], () => deleteLine(), { timeout: 500 }) // Snappier double-tap
this.hotkeys.createHotkey(['G', 'G'], () => scrollToTop(), { timeout: 2000 }) // More forgiving gap
```

```ts
const hotkeys = createHotkeysScope({ hotkey: { timeout: 1500 } })
```

Standalone modifiers, lock keys, and dead keys do not interrupt a sequence unless they match a step of some sequence, and key auto-repeat never advances one. Pressing a mismatched key that starts the sequence immediately begins a fresh attempt (`G X G G` still fires `['G', 'G']`). See [Sequences allow 1 second between steps](../../../guides/sensible-defaults.md#sequences-allow-1-second-between-steps) for the full timing rules.

## Sequence-specific option behavior

Most options from [Options and shared defaults](./hotkeys#options-and-shared-defaults) work the same way as on chords, with a few sequence-specific rules:

- **Kind-checked options.** `timeout` applies only to sequences, and `requireReset` applies only to chords. TypeScript rejects each on the wrong kind.
- **Event prevention.** `preventDefault` runs on every step that advances the sequence, while `stopPropagation` runs only on the final step so earlier keys can still reach other listeners.
- **Input protection.** `ignoreInputs: 'auto'` inspects the first step: `['G', 'G']` stays quiet inside text fields, while `['Mod+K', 'Mod+C']` and function-key sequences like `['F2', 'R']` still fire (and their follow-up keys will not type into the input).
- **Targets and capture.** With a `target`, only key presses inside that element advance the sequence. With `capture: true`, every step matches in the capture phase.

## Sequences that share keys

Apps often register families of related sequences (such as `G H`, `G S`, and `G I`). Here is how overlapping bindings behave at runtime:

| Pattern | Example | Behavior |
| --- | --- | --- |
| Shared prefix | `['D', 'D']` and `['D', 'W']` | Both track progress independently until the next key decides (no warning) |
| Prefix of a longer sequence | `['G', 'G']` and `['G', 'G', 'G']` | Shorter fires on step 2; longer fires on step 3 |
| Chord and sequence on same key | `'G'` and `['G', 'G']` | First `G` fires the chord; once a sequence is underway, continuing keys belong to it |
| Sequence ending a longer one | `['A', 'B', 'C']` and `['B', 'C']` | Typing `A B C` runs only the longer sequence, because a key continuing one sequence cannot start another |

### Shared prefixes (recommended)

```ts
this.hotkeys.createHotkeys([
  { hotkey: ['D', 'D'], callback: () => deleteLine() },
  { hotkey: ['D', 'W'], callback: () => deleteWord() },
  { hotkey: ['D', 'I', 'W'], callback: () => deleteInnerWord() },
])
```

Sharing leading steps is expected and never triggers a duplicate warning. Two sequences are duplicates only when every step matches.

### Strict prefixes (avoid when possible)

If one sequence is a strict prefix of another, such as `['G', 'G']` and `['G', 'G', 'G']`, the shorter one fires immediately on the second `G` without waiting to see whether a third press arrives. Pressing a third `G` then fires `['G', 'G', 'G']`.

Prefer distinct endings such as `['G', 'G']` and `['G', 'B']`. Both [Custom (User) Hotkeys](./custom-hotkeys#app-wide-conflict-detection) and [Hotkey Recording](./custom-hotkey-recording) (`detectConflicts`) treat strict prefix overlaps as conflicts.

### Mixing chords and sequences on the same key

Once a sequence is underway, a key that continues it claims that press and blocks any standalone chord on the same key:

```ts
this.hotkeys.createHotkeys([
  { hotkey: 'C', callback: () => compose() }, // Standalone C
  { hotkey: ['G', 'C'], callback: () => goToContacts() }, // Pressing G then C will not trigger compose()
])
```

The first step of a sequence does *not* block a standalone chord on that key, because the user may only want the single key:

```ts
this.hotkeys.createHotkeys([
  { hotkey: 'G', callback: () => openGoMenu() }, // Runs on first G
  { hotkey: ['G', 'G'], callback: () => scrollToTop() }, // Runs on second G
])
```

Timed-out, disabled, or input-ignored sequences never claim keys. Note that [Custom (User) Hotkeys](./custom-hotkeys#app-wide-conflict-detection) and [Hotkey Recording](./custom-hotkey-recording) with `detectConflicts` check conflicts more strictly and flag `G` against `['G', 'H']`.

## Show sequences and pending keys in your UI

`createFormatForDisplay` formats each step and joins them with spaces by default, or with a custom `sequenceSeparator`:

```ts
formatForDisplay(['Mod+K', 'Mod+C'], { platform: 'mac' }) // '⌘ K ⌘ C'
formatForDisplay(['G', 'H'], { sequenceSeparator: ' then ' }) // 'G then H'
```

See [Formatting & Display](./formatting-display) for individual keycaps and layout options.

Because the first key of a sequence produces no immediate action, showing pending keys in a status bar (like VS Code after pressing `Ctrl+K`) makes sequences much easier to discover. Read `matchedStepCount` from `createHotkeyRegistrations`:

```ts
import Alpine from 'alpinejs'
import { createHotkeysScope } from '@tanstack/alpine-hotkeys'
import type { HotkeySequenceRegistrationView } from '@tanstack/alpine-hotkeys'

Alpine.data('pendingKeys', () => {
  const hotkeys = createHotkeysScope()
  const formatForDisplay = hotkeys.createFormatForDisplay()
  const registrations = hotkeys.createHotkeyRegistrations()

  return {
    get pressed() {
      const longest = registrations.hotkeys
        .filter(
          (reg): reg is HotkeySequenceRegistrationView =>
            reg.kind === 'sequence' && reg.matchedStepCount > 0,
        )
        .sort((a, b) => b.matchedStepCount - a.matchedStepCount)[0]
      return longest
        ? formatForDisplay(longest.hotkey.slice(0, longest.matchedStepCount))
        : ''
    },
    destroy() {
      hotkeys.destroy()
    },
  }
})
```

```html
<p x-data="pendingKeys" x-show="pressed" role="status">
  <kbd x-text="pressed"></kbd> was pressed. Waiting for the next key.
</p>
```

`matchedStepCount` resets automatically on completion, mismatch, or timeout, so the status clears itself. To list every key the user can press next, once they pause, see [Show what the user can press next](./hotkey-hints#show-what-the-user-can-press-next).

## Common patterns

### Vim-style navigation

```ts
this.hotkeys.createHotkeys([
  { hotkey: ['G', 'G'], callback: () => scrollToTop() },
  { hotkey: ['G', 'Shift+G'], callback: () => scrollToBottom() },
  { hotkey: ['D', 'D'], callback: () => deleteLine() },
  { hotkey: ['D', 'W'], callback: () => deleteWord() },
  { hotkey: ['C', 'I', 'W'], callback: () => changeInnerWord() },
])
```

### Konami code

```ts
this.hotkeys.createHotkey(
  [
    'ArrowUp', 'ArrowUp',
    'ArrowDown', 'ArrowDown',
    'ArrowLeft', 'ArrowRight',
    'ArrowLeft', 'ArrowRight',
    'B', 'A',
  ],
  () => enableEasterEgg(),
  { timeout: 2000 },
)
```

> [!NOTE]
> Sequences made only of letters, numbers, or symbols (such as `['G', 'H']`) count as character-key shortcuts under WCAG 2.1.4. They need an off switch, a way to remap them to include a modifier such as `Control` or `Alt`, or a target so they fire only while one widget has focus. See [Accessibility](./accessibility#let-users-turn-off-character-key-shortcuts).

To let users record sequences in settings, see [Hotkey Recording](./custom-hotkey-recording). To match a sequence outside `HotkeyManager`, see [Match a sequence on your own](./hotkey-manager#match-a-sequence-on-your-own).
