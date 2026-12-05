<script setup lang="ts">
import {
  useFormatForDisplay,
  useHotkey,
  useHotkeyRegistrations,
  useHotkeys,
} from '@tanstack/vue-hotkeys'
import { computed, inject, ref } from 'vue'

const formatForDisplay = useFormatForDisplay()

const log = inject<(message: string) => void>('log')!
const timeout = ref(1000)
// An array of chords registers a sequence.
useHotkey(
  ['[KeyG]', '[KeyG]'],
  () => log('Sequence: go to top'),
  () => ({
    timeout: timeout.value,
    meta: { name: 'Go to top', group: 'Sequences' },
  }),
)
useHotkeys(
  [
    {
      hotkey: ['[KeyG]', '[KeyI]'],
      callback: () => log('Sequence: inbox'),
      options: { meta: { name: 'Open inbox', group: 'Sequences' } },
    },
    {
      hotkey: ['Shift+[KeyR]', 'Shift+[KeyT]'],
      callback: () => log('Sequence: shifted chord chain'),
      options: { meta: { name: 'Shifted chain', group: 'Sequences' } },
    },
  ],
  () => ({ timeout: timeout.value }),
)
const registrations = useHotkeyRegistrations()
const sequences = computed(() =>
  registrations.value.filter((reg) => reg.kind === 'sequence'),
)
</script>
<template>
  <section>
    <h2>Sequences</h2>
    <p>
      Try the physical G position twice, G then I, or hold Shift and press R
      then T. Every step is a key that types a character, so turning off
      Single-key shortcuts in the header suspends all three.
    </p>
    <label
      >Time between steps: {{ timeout }} ms
      <input
        type="range"
        min="300"
        max="2500"
        step="100"
        v-model.number="timeout"
    /></label>
    <table>
      <thead>
        <tr>
          <th>Action</th>
          <th>Sequence</th>
          <th>Progress</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="reg in sequences" :key="reg.id">
          <td>{{ reg.options.meta?.name }}</td>
          <td>
            {{ formatForDisplay(reg.hotkey, { sequenceSeparator: ' → ' }) }}
          </td>
          <td>
            {{ reg.matchedStepCount }}/{{ reg.hotkey.length }} steps;
            {{ reg.triggerCount }} fired
          </td>
        </tr>
      </tbody>
    </table>
    <p>
      Wrong keys and timeouts reset progress. Modifier-only presses and
      automatic repeats do not advance a sequence.
    </p>
  </section>
</template>
