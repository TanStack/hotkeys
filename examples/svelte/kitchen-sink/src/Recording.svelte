<script lang="ts">
  import {
    createHotkey,
    createHotkeyRecorder,
    getFormatForDisplay,
    isHotkeySequence,
  } from '@tanstack/svelte-hotkeys'
  import { getContext } from 'svelte'
  import type {
    Hotkey,
    RecorderKeyMode,
    RecorderRejection,
  } from '@tanstack/svelte-hotkeys'

  // The recorder sends a reason code, so the app writes the text
  const rejectionText = ({ reason, message }: RecorderRejection) =>
    message ??
    {
      'alt-graph': 'AltGr with that key types nothing to record.',
      'missing-code': 'This key has no physical key code.',
      whitespace: "Whitespace keys can't be recorded.",
      validation: 'This hotkey is not allowed.',
      conflict: 'This hotkey is already in use.',
    }[reason]
  // Recorder output feeds local state; reset and validation are application
  // policy.
  const log = getContext<(message: string) => void>('log')
  const formatForDisplay = getFormatForDisplay()
  const initial: Hotkey = 'Alt+[KeyR]'
  let hotkey = $state<Hotkey>(initial)
  let mode = $state<RecorderKeyMode>('auto')
  let problem = $state('')
  let sequence = $state<Hotkey>(['[KeyX]', '[KeyY]'])
  let sequenceProblem = $state('')
  let idle = $state(false)
  let commitOnEnter = $state(true)
  createHotkey(
    () => hotkey,
    () => log('Your recorded shortcut fired'),
    { meta: { name: 'Recorded action', group: 'Recording' } },
  )
  createHotkey(
    () => sequence,
    () => log('Your recorded sequence fired'),
    { meta: { name: 'Recorded sequence', group: 'Recording' } },
  )
  const recorder = createHotkeyRecorder(() => ({
    recordBy: mode,
    ignoreInputs: false,
    detectConflicts: {
      exclude: (reg) => reg.options.meta?.name === 'Recorded action',
    },
    // A getter gets the sequence types, so narrow to a chord first.
    validate: (_, context) =>
      (context.kind === 'chord' && context.parsedChord.modifiers.length > 0) ||
      'Include a modifier for this action.',
    onReject: (rejection) => {
      problem = rejectionText(rejection)
    },
    onRecord: (value) => {
      hotkey = value
      problem = ''
      log(`Recorded ${value}`)
    },
    onClear: () => {
      hotkey = initial
      problem = ''
      log('Restored default shortcut')
    },
    onCancel: () => {
      problem = 'Recording cancelled. Binding unchanged.'
    },
  }))
  // maxSteps above 1 records sequences; one step records a chord.
  const sequenceRecorder = createHotkeyRecorder(() => ({
    maxSteps: Infinity,
    recordBy: mode,
    ignoreInputs: false,
    idleTimeoutMs: idle ? 1500 : undefined,
    commitKeys: commitOnEnter ? 'enter' : 'none',
    detectConflicts: {
      exclude: (reg) => reg.options.meta?.name === 'Recorded sequence',
    },
    validate: (value) =>
      (isHotkeySequence(value) && value.length >= 2) ||
      'Record at least two chords.',
    onRecord: (value) => {
      sequence = value
      sequenceProblem = ''
      log(
        `Recorded sequence ${formatForDisplay(value, { sequenceSeparator: ' → ' })}`,
      )
    },
    onReject: (rejection) => {
      sequenceProblem = rejectionText(rejection)
    },
    onClear: () => {
      sequence = ['[KeyX]', '[KeyY]']
      sequenceProblem = 'Restored default sequence.'
    },
    onCancel: () => {
      sequenceProblem = 'Recording cancelled.'
    },
  }))
</script>

<section>
  <h2>Recording</h2>
  <p>
    Recorded bindings go directly into registrations. Changes live in this
    route's local state.
  </p>
  <label>
    Record by
    <select
      bind:value={mode}
      disabled={recorder.isRecording || sequenceRecorder.isRecording}
    >
      <option value="auto">By name, or position where needed (default)</option>
      <option value="code">Physical code</option>
      <option value="key">Logical character</option>
    </select>
  </label>
  <h3>Single shortcut</h3>
  <p>
    <kbd>{formatForDisplay(hotkey)}</kbd> — stored as <code>{hotkey}</code>
  </p>
  <button
    disabled={recorder.isRecording || sequenceRecorder.isRecording}
    onclick={() => {
      problem = ''
      recorder.startRecording()
    }}
  >
    {recorder.isRecording ? 'Listening…' : 'Record shortcut'}
  </button>
  <button
    onclick={() => {
      recorder.stopRecording()
      hotkey = initial
      problem = ''
    }}
  >
    Reset
  </button>
  {#if recorder.isRecording}
    <button onclick={recorder.cancelRecording}>Cancel</button>
  {/if}
  <p>
    Include a modifier. Try Alt + 1 for a navigation conflict. Escape cancels;
    Backspace restores the initial shortcut.
  </p>
  <p role="status">{problem}</p>
  <h3>Sequence</h3>
  <p>
    {sequenceRecorder.isRecording
      ? formatForDisplay(sequenceRecorder.steps, {
          sequenceSeparator: ' → ',
        }) || 'Waiting for the first chord…'
      : formatForDisplay(sequence, { sequenceSeparator: ' → ' })}
  </p>
  <label>
    <input type="checkbox" bind:checked={idle} />
    Commit after 1.5 seconds idle
  </label>
  <label>
    <input type="checkbox" bind:checked={commitOnEnter} />
    Enter commits the sequence
  </label>
  <p>
    <button
      disabled={recorder.isRecording || sequenceRecorder.isRecording}
      onclick={() => {
        sequenceProblem = ''
        sequenceRecorder.startRecording()
      }}
    >
      Record sequence
    </button>
    <button
      disabled={!sequenceRecorder.isRecording || !sequenceRecorder.steps.length}
      onclick={sequenceRecorder.commitRecording}
    >
      Commit
    </button>
    {#if sequenceRecorder.isRecording}
      <button onclick={sequenceRecorder.cancelRecording}>Cancel</button>
    {/if}
  </p>
  <p>
    Record at least two chords. Backspace removes a step; when empty it restores
    the initial sequence. Rejected steps remain editable.
  </p>
  <p role="status">{sequenceProblem}</p>
</section>
