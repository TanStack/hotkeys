<script lang="ts">
  import {
    createHotkey,
    createHotkeys,
    getFormatForDisplay,
    getHotkeyRegistrations,
  } from '@tanstack/svelte-hotkeys'
  import { getContext } from 'svelte'

  const formatForDisplay = getFormatForDisplay()
  const log = getContext<(message: string) => void>('log')
  let timeout = $state(1000)
  // An array of chords registers a sequence.
  createHotkey(
    ['[KeyG]', '[KeyG]'],
    () => log('Sequence: go to top'),
    () => ({
      timeout,
      meta: { name: 'Go to top', group: 'Sequences' },
    }),
  )
  createHotkeys(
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
    () => ({ timeout }),
  )
  const registrations = getHotkeyRegistrations()
  const sequences = $derived(
    registrations.hotkeys.filter((reg) => reg.kind === 'sequence'),
  )
</script>

<section>
  <h2>Sequences</h2>
  <p>
    Try the physical G position twice, G then I, or hold Shift and press R then
    T. Every step is a key that types a character, so turning off Single-key
    shortcuts in the header suspends all three.
  </p>
  <label>
    Time between steps: {timeout} ms
    <input type="range" min="300" max="2500" step="100" bind:value={timeout} />
  </label>
  <table>
    <thead>
      <tr>
        <th>Action</th>
        <th>Sequence</th>
        <th>Progress</th>
      </tr>
    </thead>
    <tbody>
      {#each sequences as reg (reg.id)}
        <tr>
          <td>{reg.options.meta?.name}</td>
          <td>{formatForDisplay(reg.hotkey, { sequenceSeparator: ' → ' })}</td>
          <td>
            {reg.matchedStepCount}/{reg.hotkey.length} steps; {reg.triggerCount}
            fired
          </td>
        </tr>
      {/each}
    </tbody>
  </table>
  <p>
    Wrong keys and timeouts reset progress. Modifier-only presses and automatic
    repeats do not advance a sequence.
  </p>
</section>
