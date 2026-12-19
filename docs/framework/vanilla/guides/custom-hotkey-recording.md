---
title: Record Custom Hotkeys with HotkeyRecorder
id: custom-hotkey-recording
description: Let users choose their own keyboard shortcuts by pressing the keys they want, with validation, conflict checks, and multi-step sequences.
---

`HotkeyRecorder` lets users customize a shortcut by pressing keys directly, just like an IDE or operating system settings panel. You only need it when your app supports user-customizable shortcuts. Pair it with [App (Global) Hotkeys](./app-hotkeys) and [Custom (User) Hotkeys](./custom-hotkeys) to validate, persist, and display customized bindings across your entire app.

While a recorder is listening, registered hotkeys pause automatically so pressing `Mod+S` to bind it does not also trigger Save.

## Record a chord

Create a `HotkeyRecorder`, call `start()` to listen, and render from its `store`:

```ts
import { HotkeyRecorder, formatForDisplay } from '@tanstack/hotkeys'

const button = document.querySelector<HTMLButtonElement>('#record')!
const cancel = document.querySelector<HTMLButtonElement>('#cancel')!

const recorder = new HotkeyRecorder({
  onRecord: (hotkey) => console.log('Recorded:', hotkey), // e.g. 'Mod+Shift+S'
})

const render = () => {
  const { isRecording, recordedHotkey } = recorder.store.state
  button.textContent = isRecording
    ? 'Press a key combination...'
    : recordedHotkey
      ? formatForDisplay(recordedHotkey)
      : 'Click to record'
  cancel.hidden = !isRecording
}

button.addEventListener('click', () => recorder.start())
cancel.addEventListener('click', () => recorder.cancel())
const subscription = recorder.store.subscribe(render)
render()

// Later, when the recorder UI goes away
subscription.unsubscribe()
recorder.destroy()
```

With the default `recordBy: 'auto'`, the recorder outputs portable hotkey strings just like you write by hand: `Mod+S` for Command+S on macOS or Control+S on Windows and Linux, `?` for `Shift+/`, and `Mod+1` for AZERTY `Ctrl+&`. When a browser reports characters inconsistently across platforms (such as macOS `Option+/` or non-Latin layouts), it falls back to physical bracketed codes (`Alt+[Slash]`) so the saved shortcut still fires reliably.

You can switch modes when your app needs different behavior: pass `recordBy: 'code'` to always record physical positions (ideal for games) or `recordBy: 'key'` to always record typed characters.

Options can also be passed as a getter function (for example `() => ({ recordBy: mode, onRecord })`), which the recorder reads each time it needs an option during recording. To replace some options later, call `recorder.setOptions(options)`, which merges them over the earlier ones.

| Property or method | Description |
| --- | --- |
| `store.state.isRecording` | Whether the recorder is currently listening |
| `store.state.steps` | Chords captured so far while recording a sequence |
| `store.state.recordedHotkey` | Last committed hotkey. It is `null` while recording, after a stop or clear, and after a cancelled recording. |
| `start()` | Starts listening |
| `stop()` | Stops listening without calling `onRecord` or `onCancel` |
| `cancel()` | Stops listening and calls `onCancel`. Does nothing while the recorder is not recording. |
| `commit()` | Commits the current `steps` immediately |
| `setOptions(options)` | Merges new options over the current ones |
| `destroy()` | Stops listening and removes the recorder's listeners. Call it when you no longer need the recorder. |

`store` is compatible with [TanStack Store](https://tanstack.com/store). Read `store.state`, and call `store.subscribe(fn)` to run `fn` after every change. `subscribe` returns `{ unsubscribe }`.

## Record a sequence

Set `maxSteps: Infinity` to capture multi-step sequences. Each chord appends to `steps`, and the recording commits when the user presses `Enter` (or stops typing for `idleTimeoutMs`, if configured):

```ts
import { HotkeyRecorder, formatForDisplay } from '@tanstack/hotkeys'

const button = document.querySelector<HTMLButtonElement>('#record-sequence')!

const recorder = new HotkeyRecorder({
  maxSteps: Infinity,
  onRecord: (hotkey) => console.log('Recorded:', hotkey), // 'Mod+S' or ['G', 'G']
})

button.addEventListener('click', () => {
  if (recorder.store.state.isRecording) recorder.cancel()
  else recorder.start()
})

recorder.store.subscribe(() => {
  const { isRecording, steps, recordedHotkey } = recorder.store.state
  button.textContent = isRecording
    ? formatForDisplay(steps) || 'Press chords, then Enter...'
    : recordedHotkey
      ? formatForDisplay(recordedHotkey)
      : 'Click to record'
})
```

If the user commits after a single chord, the recorder simplifies it to a chord string rather than a one-element array. With `maxSteps: Infinity`, `onRecord` and `validate` receive a `Hotkey` (`HotkeyChord | HotkeySequence`).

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
- **Clearing is up to you.** `onClear` does not delete state on its own. Decide in your callback whether clearing unbinds the shortcut (`null`) or restores the default.

## Validate and check conflicts

### Custom validation

Return `true` from `validate` to accept a recording, or `false` or an error message string to reject it:

```ts
const recorder = new HotkeyRecorder({
  validate: (_hotkey, { parsedChord }) =>
    parsedChord.modifiers.length > 0 || 'Include a modifier.',
  onReject: ({ message }) => {
    errorText.textContent = message ?? 'Try another shortcut.'
  },
  onRecord: (hotkey) => saveHotkey(hotkey),
})
```

With `maxSteps: Infinity`, check `context.kind` before reading `parsedChord` or `parsedSequence` (both `validate` and `onRecord` receive the same `context`):

```ts
const recorder = new HotkeyRecorder({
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
const recorder = new HotkeyRecorder({
  detectConflicts: true,
  onReject: ({ reason }) => {
    if (reason === 'conflict') {
      errorText.textContent = 'That shortcut is already in use.'
    }
  },
  onRecord: (hotkey) => saveHotkey(hotkey),
})
```

By default, `detectConflicts` checks every enabled `keydown` registration across all scopes, catching both exact matches and sequence prefix overlaps (`G` vs. `['G', 'H']`, while `['G', 'H']` and `['G', 'S']` coexist). It also compares underlying keypresses so `Shift+[Slash]` catches `?`. Pass an options object to scope the check:

```ts
detectConflicts: {
  excludeIds: [handle.id], // Ignore the registration being edited
  target: panelElement, // Check only overlapping targets (or pass scope: 'all' for every target)
  eventType: 'keyup',
  includeDisabled: true,
  exclude: (registration) => registration.options.scope === 'vim',
}
```

> [!NOTE]
> `detectConflicts` inspects only current registrations. If you use [Custom (User) Hotkeys](./custom-hotkeys#app-wide-conflict-detection), call `findConflicts` inside `validate` so app hotkeys that nothing has registered yet are checked too.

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
const recorder = new HotkeyRecorder({
  validate: (_hotkey, { parsedChord, platform }) =>
    !(platform === 'mac' ? parsedChord.ctrl : parsedChord.meta) ||
    'Use Ctrl or Cmd, Shift, and Alt.',
  onRecord: (hotkey) => saveHotkey(hotkey),
})
```

## Build a shortcut settings screen

For app-wide settings screens that persist overrides to `localStorage` or a backend and check conflicts across app hotkeys that nothing has registered yet, pair `HotkeyRecorder` with [Custom (User) Hotkeys](./custom-hotkeys#edit-and-reset-bindings-with-apphotkeysstore).

For shortcuts that live on one page and are not saved, keep each action's handle and register it again after the user records a new hotkey:

```ts
import {
  HotkeyRecorder,
  formatForDisplay,
  getHotkeyManager,
} from '@tanstack/hotkeys'
import type { Hotkey, HotkeyRegistrationHandle } from '@tanstack/hotkeys'

type Action = 'save' | 'undo' | 'search'

const shortcuts: Record<Action, Hotkey> = {
  save: 'Mod+S',
  undo: 'Mod+Z',
  search: ['G', 'S'],
}
const handles = new Map<Action, HotkeyRegistrationHandle>()
const buttons = new Map<Action, HTMLButtonElement>()
let editing: Action | null = null

function bind(action: Action) {
  handles.get(action)?.unregister()
  handles.set(
    action,
    getHotkeyManager().register(shortcuts[action], () => run(action)),
  )
}

const recorder = new HotkeyRecorder({
  maxSteps: Infinity,
  onRecord: (hotkey) => {
    if (editing) {
      shortcuts[editing] = hotkey
      bind(editing)
    }
    editing = null
    // The recorder notifies its store before it calls onRecord
    render()
  },
  onCancel: () => {
    editing = null
  },
})

function render() {
  for (const [action, button] of buttons) {
    button.textContent = `${action}: ${
      editing === action && recorder.store.state.isRecording
        ? 'Press keys...'
        : formatForDisplay(shortcuts[action])
    }`
  }
}

const list = document.querySelector('#shortcut-settings')!
for (const action of Object.keys(shortcuts) as Array<Action>) {
  const button = document.createElement('button')
  button.addEventListener('click', () => {
    // End a recording that another button started
    recorder.cancel()
    editing = action
    recorder.start()
  })
  buttons.set(action, button)
  list.append(button)
  bind(action)
}
recorder.store.subscribe(render)
render()
```

## Edge cases

### Cancel when clicking outside the recorder

Clicking elsewhere on the same page does not cancel automatically because the recorder does not know which DOM element represents your UI. Listen for `pointerdown` while recording instead of relying on button `blur` (Safari and Firefox on macOS do not focus buttons on click):

```ts
const container = document.querySelector<HTMLElement>('#shortcut-editor')!

const onPointerDown = (event: PointerEvent) => {
  if (!event.composedPath().includes(container)) recorder.cancel()
}

recorder.store.subscribe(() => {
  if (recorder.store.state.isRecording) {
    document.addEventListener('pointerdown', onPointerDown, true)
  } else {
    document.removeEventListener('pointerdown', onPointerDown, true)
  }
})
```

`event.composedPath()` includes elements inside shadow roots, so the check also works when the recorder UI lives in a web component.

### Show held modifiers while recording

To preview modifiers as the user holds them before pressing the final key, filter the held modifier keys from `getKeyStateTracker().store.state.heldKeys` (see [Held Keys](./held-key-state-helpers)), join them with `+`, and pass `parseHotkey(joined)` to `formatForDisplay`:

```ts
import {
  MODIFIER_KEYS,
  formatForDisplay,
  getKeyStateTracker,
  parseHotkey,
} from '@tanstack/hotkeys'

const preview = document.querySelector('#held-modifiers')!
const tracker = getKeyStateTracker()

tracker.store.subscribe(() => {
  const modifiers = tracker.store.state.heldKeys.filter((key) =>
    MODIFIER_KEYS.has(key),
  )
  preview.textContent = modifiers.length
    ? formatForDisplay(parseHotkey(modifiers.join('+')))
    : ''
})
```

`parseHotkey` accepts any string, and the formatter lists the modifiers in canonical order (`⌃ ⌥ ⇧ ⌘` on macOS, `Ctrl+Alt+Shift+Win` on Windows, `Ctrl+Alt+Shift+Super` on Linux).

### Record inside another window

To record inside a secondary window (such as a popup or Picture-in-Picture window), pass that `window` or its `document` as `target`. The recorder reads `target` when recording starts and cancels if that window loses focus or closes.

## Recorder options

| Option | Default | Description |
| --- | --- | --- |
| `onRecord` | Required | Called with `(hotkey, context)` when committed |
| `onCancel` | None | Called on `Escape`, `Tab`, `Shift+Tab`, window blur, or `cancel()` |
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
| `detectConflicts` | `false` | Rejects conflicts with current registrations |
| `onReject` | None | Called with `{ reason, hotkey?, conflicts?, message? }` when rejected |
| `platform` | Detected | Override `'mac'`, `'windows'`, or `'linux'` for `Mod` output |

See the [`HotkeyRecorder` reference](../../../reference/classes/HotkeyRecorder.md) for full type definitions.
