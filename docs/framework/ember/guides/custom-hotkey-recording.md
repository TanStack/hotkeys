---
title: Record Custom Hotkeys with useHotkeyRecorder in Ember
id: custom-hotkey-recording
description: Let users choose their own keyboard shortcuts in Ember by pressing the keys they want, with validation, conflict checks, and multi-step sequences.
redirect_from:
  - framework/ember/guides/hotkey-recording
---

`useHotkeyRecorder` lets users customize a shortcut by pressing keys directly, just like an IDE or operating system settings panel. You only need it when your app supports user-customizable shortcuts. Pair it with [App (Global) Hotkeys](./app-hotkeys) and [Custom (User) Hotkeys](./custom-hotkeys) to validate, persist, and display customized bindings across your entire app.

While a recorder is listening, registered hotkeys pause automatically so pressing `Mod+S` to bind it does not also trigger Save.

## Record a chord

Pass the component (`this`) as the owner so the recorder cleans up automatically when the component is destroyed:

```gts
import Component from '@glimmer/component'
import { on } from '@ember/modifier'
import { useFormatForDisplay, useHotkeyRecorder } from '@tanstack/ember-hotkeys'

export default class ShortcutRecorder extends Component {
  formatForDisplay = useFormatForDisplay()
  recorder = useHotkeyRecorder(this, {
    onRecord: (hotkey) => console.log('Recorded:', hotkey), // e.g. 'Mod+Shift+S'
  })

  get label() {
    const { isRecording, recordedHotkey } = this.recorder
    if (isRecording) return 'Press a key combination...'
    return recordedHotkey
      ? this.formatForDisplay(recordedHotkey)
      : 'Click to record'
  }

  <template>
    <div>
      <button type="button" {{on 'click' this.recorder.startRecording}}>
        {{this.label}}
      </button>
      {{#if this.recorder.isRecording}}
        <button type="button" {{on 'click' this.recorder.cancelRecording}}>
          Cancel
        </button>
      {{/if}}
    </div>
  </template>
}
```

With the default `recordBy: 'auto'`, the recorder outputs portable hotkey strings just like you write by hand: `Mod+S` for Command+S on macOS or Control+S on Windows and Linux, `?` for `Shift+/`, and `Mod+1` for AZERTY `Ctrl+&`. When a browser reports characters inconsistently across platforms (such as macOS `Option+/` or non-Latin layouts), it falls back to physical bracketed codes (`Alt+[Slash]`) so the saved shortcut still fires reliably.

You can switch modes when your app needs different behavior: pass `recordBy: 'code'` to always record physical positions (ideal for games) or `recordBy: 'key'` to always record typed characters.

The recorder's state properties are tracked getters:

| Property or method | Description |
| --- | --- |
| `isRecording` | Whether the recorder is currently listening |
| `steps` | Chords captured so far while recording a sequence |
| `recordedHotkey` | Last committed hotkey. It is `null` while recording, after a stop or clear, and after a cancelled recording |
| `startRecording()` | Starts listening |
| `stopRecording()` | Stops listening without calling `onRecord` or `onCancel` |
| `cancelRecording()` | Stops listening and calls `onCancel` |
| `commitRecording()` | Commits the current `steps` immediately |

## Record a sequence

Set `maxSteps: Infinity` to capture multi-step sequences. Each chord appends to `steps`, and the recording commits when the user presses `Enter` (or stops typing for `idleTimeoutMs`, if configured):

```gts
export default class SequenceRecorder extends Component {
  formatForDisplay = useFormatForDisplay()
  recorder = useHotkeyRecorder(this, {
    maxSteps: Infinity,
    onRecord: (hotkey) => console.log('Recorded:', hotkey), // 'Mod+S' or ['G', 'G']
  })

  get label() {
    const { isRecording, steps, recordedHotkey } = this.recorder
    if (isRecording) {
      return this.formatForDisplay(steps) || 'Press chords, then Enter...'
    }
    return recordedHotkey
      ? this.formatForDisplay(recordedHotkey)
      : 'Click to record'
  }

  toggle = () => {
    if (this.recorder.isRecording) {
      this.recorder.cancelRecording()
    } else {
      this.recorder.startRecording()
    }
  }

  <template>
    <button type="button" {{on 'click' this.toggle}}>{{this.label}}</button>
  </template>
}
```

If the user commits after a single chord, the recorder simplifies it to a chord string rather than a one-element array. With `maxSteps: Infinity`, `onRecord` and `validate` receive a `Hotkey` (`HotkeyChord | HotkeySequence`).

Options can also be a getter function (such as `useHotkeyRecorder(this, () => ({ maxSteps: Infinity, recordBy: this.mode, onRecord }))`), which is read dynamically during recording and commit.

## Keys the recorder handles

| Key | Behavior while recording |
| --- | --- |
| Standalone modifier (`Shift`, `Control`, `Alt`, `Meta`) | Waits for a non-modifier key |
| Key press (with or without modifiers) | Captures a chord (`Mod+S`, `F1`) |
| `Enter` | Commits a sequence. With `maxSteps: 1` or `commitKeys: 'none'`, records `Enter` instead. |
| `Escape` | Cancels recording and calls `onCancel`. Modified Escape (such as `Shift+Escape`) records as a shortcut. |
| `Tab` or `Shift+Tab` (without `Control`, `Alt`, or `Meta`) | Cancels and moves focus normally so keyboard users are never trapped. In a text field, `Tab` moves focus without cancelling. Set `recordTab: true` to record `Tab` instead (and tell users to press Escape to cancel). |
| `Backspace` or `Delete` (no modifiers) | Removes the last sequence step, or stops and calls `onClear` when empty |

A few built-in safeguards keep recording predictable:

- **Window blur cancels.** Switching apps or tabs, clicking into an iframe, or triggering an OS shortcut cancels recording and calls `onCancel` so the first key pressed upon returning is not captured by mistake. Set `cancelOnBlur: false` to keep recording across focus changes.
- **Auto-repeat, IME, and text fields.** Key repeats and IME compositions never add steps. Typing inside other text inputs passes through while recording (`Escape` alone still cancels), unless you pass `ignoreInputs: false`.
- **Browser and OS chords.** Shortcuts intercepted before they reach the page (such as `Mod+W`, `Mod+T`, `Mod+N`, or `Command+Tab`) never reach the recorder, so consider noting them next to your shortcut input.
- **Clearing is up to you.** `onClear` does not delete state on its own; decide in your callback whether clearing unbinds the shortcut (`null`) or restores the default.

## Validate and check conflicts

### Custom validation

Return `true` from `validate` to accept a recording, or `false` or an error message string to reject it:

```ts
recorder = useHotkeyRecorder(this, {
  validate: (_hotkey, { parsedChord }) =>
    parsedChord.modifiers.length > 0 || 'Include a modifier.',
  onReject: ({ message }) => {
    this.error = message ?? 'Try another shortcut.'
  },
  onRecord: (hotkey) => saveHotkey(hotkey),
})
```

With `maxSteps: Infinity`, check `context.kind` before reading `parsedChord` or `parsedSequence` (both `validate` and `onRecord` receive the same `context`):

```ts
recorder = useHotkeyRecorder(this, {
  maxSteps: Infinity,
  validate: (_hotkey, context) =>
    context.kind === 'sequence' ||
    context.parsedChord.modifiers.length > 0 ||
    'A single chord needs a modifier.',
  onRecord: (hotkey) => saveHotkey(hotkey),
})
```

Rejected recordings keep the recorder active, and rejected sequences preserve their captured `steps` so users can edit with `Backspace`.

### Live conflict detection

Pass `detectConflicts: true` to reject shortcuts already registered on the page:

```ts
recorder = useHotkeyRecorder(this, {
  detectConflicts: true,
  onReject: ({ reason }) => {
    if (reason === 'conflict') this.error = 'That shortcut is already in use.'
  },
  onRecord: (hotkey) => saveHotkey(hotkey),
})
```

By default, `detectConflicts` checks every enabled `keydown` registration across all scopes, catching both exact matches and sequence prefix overlaps (`G` vs. `['G', 'H']`, while `['G', 'H']` and `['G', 'S']` coexist). It also compares underlying keypresses so `Shift+[Slash]` catches `?`. Pass an options object to scope the check:

```ts
detectConflicts: {
  excludeIds: [registration.id], // Ignore the registration being edited
  target: panelElement, // Check only overlapping targets (or pass scope: 'all' for every target)
  eventType: 'keyup',
  includeDisabled: true,
  exclude: (registration) => registration.options.scope === 'vim',
}
```

> [!NOTE]
> `detectConflicts` inspects only rendered registrations. If you use [Custom (User) Hotkeys](./custom-hotkeys#app-wide-conflict-detection), call `findConflicts` inside `validate` so shortcuts on unrendered routes are checked too.

`onReject` provides a machine-readable `reason` (along with optional `hotkey`, `conflicts`, and `message`) so you can render your own localized error text:

| `reason` | When it happens |
| --- | --- |
| `'conflict'` | Collides with an active registration (`conflicts` lists the matches) |
| `'validation'` | Rejected by your `validate` callback (`message` holds your return string) |
| `'whitespace'` | User pressed a whitespace character that cannot be recorded |
| `'missing-code'` | Key event lacked a physical `code` when needed |
| `'alt-graph'` | `AltGr` combination that typed no character (or any `AltGr` character under `recordBy: 'code'`) |

To run the same conflict check outside a recording, call `findHotkeyConflicts(hotkey, options)`.

## Keep recorded shortcuts portable across platforms

`Mod`, `Shift`, and `Alt` travel cleanly between macOS, Windows, and Linux because the recorder normalizes Command on macOS and Control elsewhere to `Mod`. Two modifiers remain platform-specific: `Control` recorded on a Mac (`Control+S`) collides with `Mod+S` on Windows, and the Windows key (`Meta`) becomes Command on macOS.

If your app syncs user shortcuts across devices, pick one approach:

- Store `context.platform` alongside each saved shortcut and apply it only on that OS.
- Reject platform-specific modifiers in `validate` so every saved binding works everywhere:

```ts
recorder = useHotkeyRecorder(this, {
  validate: (_hotkey, { parsedChord, platform }) =>
    !(platform === 'mac' ? parsedChord.ctrl : parsedChord.meta) ||
    'Use Ctrl or Cmd, Shift, and Alt.',
  onRecord: (hotkey) => saveHotkey(hotkey),
})
```

## Build a shortcut settings screen

For app-wide settings screens that persist overrides to `localStorage` or a backend and check conflicts across unrendered routes, pair `useHotkeyRecorder` with [Custom (User) Hotkeys](./custom-hotkeys#edit-and-reset-bindings-with-usecustomhotkeys).

For shortcuts that live in one component and are not saved, tracked component state is enough:

```gts
import Component from '@glimmer/component'
import { tracked } from '@glimmer/tracking'
import { fn } from '@ember/helper'
import { on } from '@ember/modifier'
import {
  useFormatForDisplay,
  useHotkeyRecorder,
  useHotkeys,
} from '@tanstack/ember-hotkeys'
import type { EmberHotkeyDefinition, Hotkey } from '@tanstack/ember-hotkeys'

type Action = 'save' | 'undo' | 'search'

export default class ShortcutSettings extends Component {
  formatForDisplay = useFormatForDisplay()
  @tracked shortcuts: Record<Action, Hotkey> = {
    save: 'Mod+S',
    undo: 'Mod+Z',
    search: ['G', 'S'],
  }
  @tracked editing: Action | null = null

  recorder = useHotkeyRecorder(this, {
    maxSteps: Infinity,
    onRecord: (hotkey) => {
      if (this.editing) {
        this.shortcuts = { ...this.shortcuts, [this.editing]: hotkey }
      }
      this.editing = null
    },
    onCancel: () => (this.editing = null),
  })

  get definitions(): Array<EmberHotkeyDefinition> {
    return Object.entries(this.shortcuts).map(([action, hotkey]) => ({
      hotkey,
      callback: () => this.run(action as Action),
    }))
  }

  get entries() {
    return Object.entries(this.shortcuts).map(([action, hotkey]) => ({
      action: action as Action,
      label:
        this.editing === action && this.recorder.isRecording
          ? 'Press keys...'
          : this.formatForDisplay(hotkey),
    }))
  }

  edit = (action: Action) => {
    this.editing = action
    this.recorder.startRecording()
  }

  run(action: Action) {
    /* ... */
  }

  <template>
    {{useHotkeys this.definitions}}
    <div>
      {{#each this.entries as |entry|}}
        <button type="button" {{on 'click' (fn this.edit entry.action)}}>
          {{entry.action}}: {{entry.label}}
        </button>
      {{/each}}
    </div>
  </template>
}
```

## Edge cases

### Cancel when clicking outside the recorder

Clicking elsewhere on the same page does not cancel automatically because the recorder does not know which DOM element represents your UI. Listen for `pointerdown` while recording with an element modifier instead of relying on button `blur` (Safari and Firefox on macOS do not focus buttons on click):

```gts
import { modifier } from 'ember-modifier'

export default class ShortcutRecorder extends Component {
  recorder = useHotkeyRecorder(this, { onRecord })

  // Passing isRecording as an argument reruns the modifier when recording toggles
  cancelOnPointerDownOutside = modifier(
    (element: HTMLElement, [isRecording]: [boolean]) => {
      if (!isRecording) return
      const onPointerDown = (event: PointerEvent) => {
        if (!element.contains(event.target as Node)) {
          this.recorder.cancelRecording()
        }
      }
      // Listen on the button's document (which can be a Picture-in-Picture window)
      const doc = element.ownerDocument
      doc.addEventListener('pointerdown', onPointerDown, true)
      return () => doc.removeEventListener('pointerdown', onPointerDown, true)
    },
  )

  <template>
    <div {{this.cancelOnPointerDownOutside this.recorder.isRecording}}>
      <button type="button" {{on 'click' this.recorder.startRecording}}>
        {{this.label}}
      </button>
    </div>
  </template>
}
```

### Show held modifiers while recording

To preview modifiers as the user holds them before pressing the final key, filter held modifier keys from [Held Keys](./held-key-state-helpers), join them with `+`, and pass `parseHotkey(joined)` to `formatForDisplay`. `parseHotkey` accepts any string, and the formatter lists the modifiers in canonical order (`⌃ ⌥ ⇧ ⌘` on macOS, `Ctrl+Alt+Shift+Win` on Windows, `Ctrl+Alt+Shift+Super` on Linux).

### Record inside another window

To record inside a secondary window (such as a popup or Picture-in-Picture window), pass that `window` or its `document` as `target`. The recorder reads `target` when recording starts and cancels if that window loses focus or closes.

## Recorder options

| Option | Default | Description |
| --- | --- | --- |
| `onRecord` | Required | Called with `(hotkey, context)` when committed |
| `onCancel` | None | Called on `Escape`, `Tab`, `Shift+Tab`, window blur, or `cancelRecording()` |
| `cancelOnBlur` | `true` | Cancels when the window loses focus |
| `target` | `window` | Window or document to listen on |
| `onClear` | None | Called when `Backspace` or `Delete` is pressed with no recorded steps |
| `maxSteps` | `1` | `1` for chords, `Infinity` for sequences |
| `commitKeys` | `'enter'` | With `maxSteps: Infinity`, whether `Enter` commits (`'enter'`) or records (`'none'`) |
| `idleTimeoutMs` | None | With `maxSteps: Infinity`, auto-commits after idle ms following the first chord |
| `recordBy` | `'auto'` | `'auto'` (portable names with physical fallbacks), `'code'` (physical), or `'key'` (typed char) |
| `ignoreInputs` | `true` | Lets typing in text fields pass through while recording |
| `recordTab` | `false` | Records `Tab` and `Shift+Tab` instead of cancelling |
| `validate` | None | Custom validator returning `true`, `false`, or an error message |
| `detectConflicts` | `false` | Rejects conflicts with rendered registrations |
| `onReject` | None | Called with `{ reason, hotkey?, conflicts?, message? }` when rejected |
| `platform` | Detected | Override `'mac'`, `'windows'`, or `'linux'` for `Mod` output |

Set defaults for multiple recorders via `createHotkeysScope({ hotkeyRecorder: { idleTimeoutMs: 2000 } })` and pass the scope as the third argument to `useHotkeyRecorder(this, options, scope)`. See [`useHotkeyRecorder`](../reference/functions/useHotkeyRecorder.md).

Try the [useHotkeyRecorder example](../examples/useHotkeyRecorder) or [sequences recorder example](../examples/useHotkeyRecorder-sequences).
