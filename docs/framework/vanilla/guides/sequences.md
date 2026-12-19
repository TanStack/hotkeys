---
title: Multi-Key Sequences and Vim-Style Shortcuts in JavaScript
id: sequences
description: Register multi-key sequences in plain JavaScript, such as G then H, configure step timeouts, handle overlapping prefixes, and show pending keys in your UI.
---

A sequence is a shortcut made of chords pressed one after another, such as `G` then `H` to navigate home, VS Code's `Ctrl+K` then `Ctrl+C`, or Vim-style commands.

`getHotkeyManager().register` accepts sequences anywhere a chord is accepted, with the same `target`, `enabled`, `scope`, and `meta` options. This guide covers what is specific to sequences.

## Register a sequence

Pass an array of chords to `register`:

```ts
import { getHotkeyManager } from '@tanstack/hotkeys'

// Press G, then H
getHotkeyManager().register(['G', 'H'], () => navigateHome())
```

Chords and sequences can be registered side by side:

```ts
const manager = getHotkeyManager()

const handles = [
  manager.register('Mod+K', () => openSearch()),
  manager.register(['G', 'H'], () => goHome()),
  manager.register(['G', 'S'], () => goToSettings()),
]
```

In a sequence callback, `context.kind` is `'sequence'` and `context.parsedSequence` holds each parsed step:

```ts
manager.register(['Mod+K', 'Mod+C'], (event, context) => {
  console.log(context.hotkey) // ['Mod+K', 'Mod+C']
  console.log(context.parsedSequence.map((step) => step.key)) // ['K', 'C']
})
```

When you write the callback separately, type `context` as `HotkeySequenceCallbackContext`.

### Writing sequence steps

Each step uses the exact same chord syntax as a single hotkey: strings, physical codes, or `RawHotkeyChord` objects.

```ts
manager.register(['G', 'H'], () => goHome()) // G then H on any layout
manager.register(['[KeyG]', '[KeyH]'], () => goHome()) // Physical G and H positions
manager.register(['Mod+K', 'Mod+C'], () => commentLine()) // Command+K then Command+C on macOS
manager.register(['G', 'Shift+G'], () => scrollToBottom()) // Different modifiers per step
manager.register(['Shift+R', 'Shift+T'], () => runTests()) // Modifiers can stay held between steps
manager.register([{ key: 'K', mod: true }, 'C'], () => openChat()) // Mix objects and strings
```

A single-element array like `['Escape']` normalizes to a plain chord `'Escape'`.

## Time between steps

Each step must follow the previous one within `timeout` milliseconds (`1000` by default). Set `timeout` on individual sequences, or share an options object across sequences (see [Share options across hotkeys](./hotkeys#share-options-across-hotkeys)):

```ts
manager.register(['D', 'D'], () => deleteLine(), { timeout: 500 }) // Snappier double-tap
manager.register(['G', 'G'], () => scrollToTop(), { timeout: 2000 }) // More forgiving gap
```

Standalone modifiers, lock keys, and dead keys do not interrupt a sequence unless they match a step of some sequence, and key auto-repeat never advances one. Pressing a mismatched key that starts the sequence immediately begins a fresh attempt (`G X G G` still fires `['G', 'G']`). See [Sequences allow 1 second between steps](../../../guides/sensible-defaults.md#sequences-allow-1-second-between-steps) for the full timing rules.

## Sequence-specific option behavior

Most options from [Hotkey options](./hotkeys#hotkey-options) work the same way as on chords, with a few sequence-specific rules:

- **Kind-checked options.** `timeout` applies only to sequences, and `requireReset` applies only to chords. TypeScript rejects each on the wrong kind.
- **Event prevention.** `preventDefault` runs on every step that advances the sequence, while `stopPropagation` runs only on the final step so earlier keys can still reach other listeners.
- **Input protection.** `ignoreInputs: 'auto'` inspects the first step: `['G', 'G']` stays quiet inside text fields, while `['Mod+K', 'Mod+C']` and function-key sequences like `['F2', 'R']` still fire (and their follow-up keys will not type into the input).
- **Targets and capture.** With a `target`, only key presses inside that element advance the sequence. With `capture: true`, every step matches in the capture phase.

## Sequences that share keys

Apps often register families of related sequences (such as `G H`, `G S`, and `G I`). The following table shows how overlapping bindings behave at runtime:

| Pattern | Example | Behavior |
| --- | --- | --- |
| Shared prefix | `['D', 'D']` and `['D', 'W']` | Both track progress independently until the next key decides (no warning) |
| Prefix of a longer sequence | `['G', 'G']` and `['G', 'G', 'G']` | Shorter fires on step 2; longer fires on step 3 |
| Chord and sequence on same key | `'G'` and `['G', 'G']` | First `G` fires the chord; once a sequence is underway, continuing keys belong to it |
| Sequence ending a longer one | `['A', 'B', 'C']` and `['B', 'C']` | Typing `A B C` runs only the longer sequence, because a key continuing one sequence cannot start another |

### Shared prefixes (recommended)

```ts
const handles = [
  manager.register(['D', 'D'], () => deleteLine()),
  manager.register(['D', 'W'], () => deleteWord()),
  manager.register(['D', 'I', 'W'], () => deleteInnerWord()),
]
```

Sharing leading steps is expected and never triggers a duplicate warning. Two sequences are duplicates only when every step matches.

### Strict prefixes (avoid when possible)

If one sequence is a strict prefix of another, such as `['G', 'G']` and `['G', 'G', 'G']`, the shorter one fires immediately on the second `G` without waiting to see whether a third press arrives. Pressing a third `G` then fires `['G', 'G', 'G']`.

Prefer distinct endings such as `['G', 'G']` and `['G', 'B']`. Both [Custom (User) Hotkeys](./custom-hotkeys#app-wide-conflict-detection) and [Hotkey Recording](./custom-hotkey-recording) (`detectConflicts`) treat strict prefix overlaps as conflicts.

### Mixing chords and sequences on the same key

Once a sequence is underway, a key that continues it claims that press and blocks any standalone chord on the same key:

```ts
manager.register('C', () => compose()) // Standalone C
manager.register(['G', 'C'], () => goToContacts()) // Pressing G then C will not trigger compose()
```

The first step of a sequence does _not_ block a standalone chord on that key, because the user may only want the single key:

```ts
manager.register('G', () => openGoMenu()) // Runs on first G
manager.register(['G', 'G'], () => scrollToTop()) // Runs on second G
```

Timed-out, disabled, or input-ignored sequences never claim keys. Note that [Custom (User) Hotkeys](./custom-hotkeys#app-wide-conflict-detection) and [Hotkey Recording](./custom-hotkey-recording) with `detectConflicts` check conflicts more strictly and flag `G` against `['G', 'H']`.

## Show sequences and pending keys in your UI

`formatForDisplay` formats each step and joins them with spaces by default, or with a custom `sequenceSeparator`:

```ts
import { formatForDisplay } from '@tanstack/hotkeys'

formatForDisplay(['Mod+K', 'Mod+C'], { platform: 'mac' }) // '⌘ K ⌘ C'
formatForDisplay(['G', 'H'], { sequenceSeparator: ' then ' }) // 'G then H'
```

See [Formatting & Display](./formatting-display) for individual keycaps and layout options.

Because the first key of a sequence produces no immediate action, showing pending keys in a status bar (like VS Code after pressing `Ctrl+K`) makes sequences much easier to discover. Subscribe to `manager.registrations` and read `matchedStepCount` from each registration's view:

```html
<p id="pending-keys" role="status"></p>
```

```ts
import {
  formatForDisplay,
  getHotkeyManager,
  toHotkeyRegistrationView,
} from '@tanstack/hotkeys'
import type {
  HotkeyRegistration,
  HotkeySequenceRegistrationView,
} from '@tanstack/hotkeys'

const status = document.querySelector<HTMLElement>('#pending-keys')!

function renderPendingKeys(registrations: Map<string, HotkeyRegistration>) {
  const longest = [...registrations.values()]
    .map(toHotkeyRegistrationView)
    .filter(
      (reg): reg is HotkeySequenceRegistrationView =>
        reg.kind === 'sequence' &&
        reg.status === 'active' &&
        reg.matchedStepCount > 0,
    )
    .sort((a, b) => b.matchedStepCount - a.matchedStepCount)[0]

  status.replaceChildren()
  if (!longest) return

  const keys = document.createElement('kbd')
  keys.textContent = formatForDisplay(
    longest.hotkey.slice(0, longest.matchedStepCount),
  )
  status.append(keys, ' was pressed. Waiting for the next key.')
}

const { registrations } = getHotkeyManager()
renderPendingKeys(registrations.state)
const subscription = registrations.subscribe(renderPendingKeys)

// When the status bar goes away
subscription.unsubscribe()
```

`matchedStepCount` resets automatically on completion, mismatch, or timeout, and the store notifies subscribers each time, so the status clears itself. To list every key the user can press next, once they pause, see [Show what the user can press next](./hotkey-hints#show-what-the-user-can-press-next).

## Common patterns

### Vim-style navigation

```ts
const vimHandles = [
  manager.register(['G', 'G'], () => scrollToTop()),
  manager.register(['G', 'Shift+G'], () => scrollToBottom()),
  manager.register(['D', 'D'], () => deleteLine()),
  manager.register(['D', 'W'], () => deleteWord()),
  manager.register(['C', 'I', 'W'], () => changeInnerWord()),
]
```

### Konami code

```ts
manager.register(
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

To let users record sequences in settings, see [Hotkey Recording](./custom-hotkey-recording). To match a sequence without registering it on `HotkeyManager`, see [Match a sequence on your own](./hotkey-manager#match-a-sequence-on-your-own).
