<script setup lang="ts">
import {
  isHotkeySequence,
  useFormatForDisplay,
  useHotkey,
  useHotkeyRecorder,
} from '@tanstack/vue-hotkeys'
import { computed, inject, ref } from 'vue'
import type {
  Hotkey,
  RecorderKeyMode,
  RecorderRejection,
} from '@tanstack/vue-hotkeys'

const formatForDisplay = useFormatForDisplay()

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

const log = inject<(message: string) => void>('log')!
const initial: Hotkey = 'Alt+[KeyR]'
const hotkey = ref<Hotkey>(initial),
  sequence = ref<Hotkey>(['[KeyX]', '[KeyY]'])
const mode = ref<RecorderKeyMode>('auto'),
  problem = ref(''),
  sequenceProblem = ref(''),
  idle = ref(false),
  commitOnEnter = ref(true)
useHotkey(hotkey, () => log('Your recorded shortcut fired'), {
  meta: { name: 'Recorded action', group: 'Recording' },
})
useHotkey(sequence, () => log('Your recorded sequence fired'), {
  meta: { name: 'Recorded sequence', group: 'Recording' },
})
const recorder = useHotkeyRecorder(() => ({
  recordBy: mode.value,
  ignoreInputs: false,
  detectConflicts: {
    exclude: (reg) => reg.options.meta?.name === 'Recorded action',
  },
  // A getter gets the sequence types, so narrow to a chord first.
  validate: (_, context) =>
    (context.kind === 'chord' && context.parsedChord.modifiers.length > 0) ||
    'Include a modifier for this action.',
  onReject: (rejection) => {
    problem.value = rejectionText(rejection)
  },
  onRecord: (value) => {
    hotkey.value = value
    problem.value = ''
    log(`Recorded ${value}`)
  },
  onClear: () => {
    hotkey.value = initial
    problem.value = ''
    log('Restored default shortcut')
  },
  onCancel: () => {
    problem.value = 'Recording cancelled. Binding unchanged.'
  },
}))
// maxSteps above 1 records sequences; one step records a chord.
const sequenceRecorder = useHotkeyRecorder(() => ({
  maxSteps: Infinity,
  recordBy: mode.value,
  ignoreInputs: false,
  idleTimeoutMs: idle.value ? 1500 : undefined,
  commitKeys: commitOnEnter.value ? 'enter' : 'none',
  detectConflicts: {
    exclude: (reg) => reg.options.meta?.name === 'Recorded sequence',
  },
  validate: (value) =>
    (isHotkeySequence(value) && value.length >= 2) ||
    'Record at least two chords.',
  onRecord: (value) => {
    sequence.value = value
    sequenceProblem.value = ''
    log(
      `Recorded sequence ${formatForDisplay(value, { sequenceSeparator: ' → ' })}`,
    )
  },
  onReject: (rejection) => {
    sequenceProblem.value = rejectionText(rejection)
  },
  onClear: () => {
    sequence.value = ['[KeyX]', '[KeyY]']
    sequenceProblem.value = 'Restored default sequence.'
  },
  onCancel: () => {
    sequenceProblem.value = 'Recording cancelled.'
  },
}))
const recording = computed(
  () => recorder.isRecording.value || sequenceRecorder.isRecording.value,
)
function startShortcut() {
  problem.value = ''
  recorder.startRecording()
}
function resetShortcut() {
  recorder.stopRecording()
  hotkey.value = initial
  problem.value = ''
}
function startSequence() {
  sequenceProblem.value = ''
  sequenceRecorder.startRecording()
}
</script>
<template>
  <section>
    <h2>Recording</h2>
    <p>
      Recorded bindings go directly into registrations. Changes live in this
      route's local state.
    </p>
    <label
      >Record by
      <select v-model="mode" :disabled="recording">
        <option value="auto">
          By name, or position where needed (default)
        </option>
        <option value="code">Physical code</option>
        <option value="key">Logical character</option>
      </select></label
    >
    <h3>Single shortcut</h3>
    <p>
      <kbd>{{ formatForDisplay(hotkey) }}</kbd> — stored as
      <code>{{ hotkey }}</code>
    </p>
    <button :disabled="recording" @click="startShortcut">
      {{
        recorder.isRecording.value ? 'Listening…' : 'Record shortcut'
      }}</button
    ><button @click="resetShortcut">Reset</button
    ><button
      v-if="recorder.isRecording.value"
      @click="recorder.cancelRecording"
    >
      Cancel
    </button>
    <p>
      Include a modifier. Try Alt + 1 for a navigation conflict. Escape cancels;
      Backspace restores the initial shortcut.
    </p>
    <p role="status">{{ problem }}</p>
    <h3>Sequence</h3>
    <p>
      {{
        sequenceRecorder.isRecording.value
          ? formatForDisplay(sequenceRecorder.steps.value, {
              sequenceSeparator: ' → ',
            }) || 'Waiting for the first chord…'
          : formatForDisplay(sequence, { sequenceSeparator: ' → ' })
      }}
    </p>
    <label
      ><input type="checkbox" v-model="idle" /> Commit after 1.5 seconds
      idle</label
    ><label
      ><input type="checkbox" v-model="commitOnEnter" /> Enter commits the
      sequence</label
    >
    <p>
      <button :disabled="recording" @click="startSequence">
        Record sequence</button
      ><button
        :disabled="
          !sequenceRecorder.isRecording.value ||
          !sequenceRecorder.steps.value.length
        "
        @click="sequenceRecorder.commitRecording"
      >
        Commit</button
      ><button
        v-if="sequenceRecorder.isRecording.value"
        @click="sequenceRecorder.cancelRecording"
      >
        Cancel
      </button>
    </p>
    <p>
      Record at least two chords. Backspace removes a step; when empty it
      restores the initial sequence. Rejected steps remain editable.
    </p>
    <p role="status">{{ sequenceProblem }}</p>
  </section>
</template>
