---
title: Record Custom Hotkeys with useHotkeyRecorder in Vue
id: custom-hotkey-recording
description: Let users choose their own keyboard shortcuts in Vue by pressing the keys they want, with validation, conflict checks, and multi-step sequences.
redirect_from:
  - framework/vue/guides/hotkey-recording
---

`useHotkeyRecorder` lets users customize a shortcut by pressing keys directly, just like an IDE or operating system settings panel. You only need it when your app supports user-customizable shortcuts. Pair it with [App (Global) Hotkeys](./app-hotkeys) and [Custom (User) Hotkeys](./custom-hotkeys) to validate, persist, and display customized bindings across your entire app.

While a recorder is listening, registered hotkeys pause automatically so pressing `Mod+S` to bind it does not also trigger Save. Components cached by `<KeepAlive>` also stop recording automatically while deactivated.

## Record a chord

```vue
<script setup lang="ts">
import { useFormatForDisplay, useHotkeyRecorder } from '@tanstack/vue-hotkeys'

const formatForDisplay = useFormatForDisplay()
const { isRecording, recordedHotkey, startRecording, cancelRecording } =
  useHotkeyRecorder({
    onRecord: (hotkey) => console.log('Recorded:', hotkey), // e.g. 'Mod+Shift+S'
  })
</script>

<template>
  <div>
    <button @click="startRecording">
      {{
        isRecording
          ? 'Press a key combination...'
          : recordedHotkey
            ? formatForDisplay(recordedHotkey)
            : 'Click to record'
      }}
    </button>
    <button v-if="isRecording" @click="cancelRecording">Cancel</button>
  </div>
</template>
```

With the default `recordBy: 'auto'`, the recorder outputs portable hotkey strings just like you write by hand: `Mod+S` for Command+S on macOS or Control+S on Windows and Linux, `?` for `Shift+/`, and `Mod+1` for AZERTY `Ctrl+&`. When a browser reports characters inconsistently across platforms (such as macOS `Option+/` or non-Latin layouts), it falls back to physical bracketed codes (`Alt+[Slash]`) so the saved shortcut still fires reliably.

You can switch modes when your app needs different behavior: pass `recordBy: 'code'` to always record physical positions (ideal for games) or `recordBy: 'key'` to always record typed characters.

State members (`isRecording`, `steps`, `recordedHotkey`) are readonly refs, so destructure them at the top level of `<script setup>` for templates to unwrap them automatically, or access `.value` in script:

| Property or method | Description |
| --- | --- |
| `isRecording` | Readonly ref indicating whether the recorder is currently listening |
| `steps` | Readonly ref of chords captured so far while recording a sequence |
| `recordedHotkey` | Readonly ref of last committed hotkey. It is `null` while recording, after a stop or clear, and after a cancelled recording |
| `startRecording()` | Starts listening |
| `stopRecording()` | Stops listening without calling `onRecord` or `onCancel` |
| `cancelRecording()` | Stops listening and calls `onCancel` |
| `commitRecording()` | Commits the current `steps` immediately |

## Record a sequence

Set `maxSteps: Infinity` to capture multi-step sequences. Each chord appends to `steps`, and the recording commits when the user presses `Enter` (or stops typing for `idleTimeoutMs`, if configured):

```vue
<script setup lang="ts">
import { useFormatForDisplay, useHotkeyRecorder } from '@tanstack/vue-hotkeys'

const formatForDisplay = useFormatForDisplay()
const { isRecording, steps, recordedHotkey, startRecording, cancelRecording } =
  useHotkeyRecorder({
    maxSteps: Infinity,
    onRecord: (hotkey) => console.log('Recorded:', hotkey), // 'Mod+S' or ['G', 'G']
  })
</script>

<template>
  <button @click="isRecording ? cancelRecording() : startRecording()">
    {{
      isRecording
        ? formatForDisplay(steps) || 'Press chords, then Enter...'
        : recordedHotkey
          ? formatForDisplay(recordedHotkey)
          : 'Click to record'
    }}
  </button>
</template>
```

If the user commits after a single chord, the recorder simplifies it to a chord string rather than a one-element array. With `maxSteps: Infinity`, `onRecord` and `validate` receive a `Hotkey` (`HotkeyChord | HotkeySequence`). Options also accept a ref or getter (such as `useHotkeyRecorder(() => ({ maxSteps: Infinity, recordBy: mode.value, onRecord }))`) so the recorder follows reactive state.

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
useHotkeyRecorder({
  validate: (_hotkey, { parsedChord }) =>
    parsedChord.modifiers.length > 0 || 'Include a modifier.',
  onReject: ({ message }) => (error.value = message ?? 'Try another shortcut.'),
  onRecord: (hotkey) => saveHotkey(hotkey),
})
```

With `maxSteps: Infinity`, check `context.kind` before reading `parsedChord` or `parsedSequence` (both `validate` and `onRecord` receive the same `context`):

```ts
useHotkeyRecorder({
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
useHotkeyRecorder({
  detectConflicts: true,
  onReject: ({ reason }) => {
    if (reason === 'conflict') error.value = 'That shortcut is already in use.'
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
> `detectConflicts` inspects only mounted registrations. If you use [Custom (User) Hotkeys](./custom-hotkeys#app-wide-conflict-detection), call `findConflicts` inside `validate` so shortcuts on unmounted routes are checked too.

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
useHotkeyRecorder({
  validate: (_hotkey, { parsedChord, platform }) =>
    !(platform === 'mac' ? parsedChord.ctrl : parsedChord.meta) ||
    'Use Ctrl or Cmd, Shift, and Alt.',
  onRecord: (hotkey) => saveHotkey(hotkey),
})
```

## Build a shortcut settings screen

For app-wide settings screens that persist overrides to `localStorage` or a backend and check conflicts across unmounted routes, pair `useHotkeyRecorder` with [Custom (User) Hotkeys](./custom-hotkeys#edit-and-reset-bindings-with-usecustomhotkeys).

For shortcuts that live in one component and are not saved, Vue refs are enough:

```vue
<script setup lang="ts">
import { ref } from 'vue'
import {
  useFormatForDisplay,
  useHotkeyRecorder,
  useHotkeys,
} from '@tanstack/vue-hotkeys'
import type { Hotkey } from '@tanstack/vue-hotkeys'

const actions = { save, undo, search }
type Action = keyof typeof actions

const formatForDisplay = useFormatForDisplay()
const shortcuts = ref<Record<Action, Hotkey>>({
  save: 'Mod+S',
  undo: 'Mod+Z',
  search: ['G', 'S'],
})
const editing = ref<Action | null>(null)

const { isRecording, startRecording } = useHotkeyRecorder({
  maxSteps: Infinity,
  onRecord: (hotkey) => {
    if (editing.value) {
      shortcuts.value = { ...shortcuts.value, [editing.value]: hotkey }
    }
    editing.value = null
  },
  onCancel: () => (editing.value = null),
})

useHotkeys(() =>
  Object.entries(shortcuts.value).map(([action, hotkey]) => ({
    hotkey,
    callback: actions[action as Action],
  })),
)

function edit(action: Action) {
  editing.value = action
  startRecording()
}
</script>

<template>
  <div>
    <button
      v-for="(hotkey, action) in shortcuts"
      :key="action"
      @click="edit(action)"
    >
      {{ action }}:
      {{
        editing === action && isRecording
          ? 'Press keys...'
          : formatForDisplay(hotkey)
      }}
    </button>
  </div>
</template>
```

## Edge cases

### Cancel when clicking outside the recorder

Clicking elsewhere on the same page does not cancel automatically because the recorder does not know which DOM element represents your UI. Listen for `pointerdown` while recording instead of relying on button `blur` (Safari and Firefox on macOS do not focus buttons on click):

```vue
<script setup lang="ts">
import { ref, watchEffect } from 'vue'
import { useHotkeyRecorder } from '@tanstack/vue-hotkeys'

const button = ref<HTMLButtonElement | null>(null)
const { isRecording, startRecording, cancelRecording } = useHotkeyRecorder({
  onRecord,
})

watchEffect((onCleanup) => {
  if (!isRecording.value) return
  const onPointerDown = (event: PointerEvent) => {
    if (!button.value?.contains(event.target as Node)) cancelRecording()
  }
  const doc = button.value?.ownerDocument ?? document
  doc.addEventListener('pointerdown', onPointerDown, true)
  onCleanup(() => doc.removeEventListener('pointerdown', onPointerDown, true))
})
</script>

<template>
  <button ref="button" @click="startRecording">
    {{ isRecording ? 'Press keys...' : 'Record' }}
  </button>
</template>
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
| `detectConflicts` | `false` | Rejects conflicts with mounted registrations |
| `onReject` | None | Called with `{ reason, hotkey?, conflicts?, message? }` when rejected |
| `platform` | Detected | Override `'mac'`, `'windows'`, or `'linux'` for `Mod` output |

Set defaults for all recorders via `HotkeysProvider` using `defaultOptions.hotkeyRecorder`. See [Set default options](./hotkeys-provider-and-scopes#set-default-options) and [`useHotkeyRecorder`](../reference/functions/useHotkeyRecorder.md).

Try the [useHotkeyRecorder example](../examples/useHotkeyRecorder) or [sequences recorder example](../examples/useHotkeyRecorder-sequences).
