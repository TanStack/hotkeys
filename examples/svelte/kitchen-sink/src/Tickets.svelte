<script lang="ts">
  import { createHotkey } from '@tanstack/svelte-hotkeys'
  import { getContext } from 'svelte'
  import Hint from './Hint.svelte'

  const log = getContext<(message: string) => void>('log')
  let count = $state(0)
  let enabled = $state(true)
  const create = () => {
    count++
    log('Ticket created')
  }
  const save = () => log('Pending ticket saved')
  createHotkey('Alt+[KeyC]', create, () => ({
    enabled,
    ignoreInputs: false,
    meta: {
      name: 'Create ticket',
      description: 'Also works while entering a ticket note',
      group: 'Tickets',
    },
  }))
  createHotkey('Alt+[KeyS]', save, () => ({
    enabled,
    meta: { name: 'Save pending ticket', group: 'Tickets' },
  }))
</script>

<section>
  <h2>Tickets</h2>
  <p>
    Created: {count}. Hold Alt / Option for hints. Release and press again to
    create another ticket.
  </p>
  <label>
    <input type="checkbox" bind:checked={enabled} />
    Enable ticket actions
  </label>
  <p>
    <button disabled={!enabled} onclick={create}
      >Create ticket <Hint hotkey="Alt+[KeyC]" /></button
    ><button disabled={!enabled} onclick={save}
      >Save pending <Hint hotkey="Alt+[KeyS]" /></button
    >
  </p>
  <label>
    Ticket note
    <input placeholder="Try Alt + the physical C key while typing" />
  </label>
  <p>
    Create uses <code>ignoreInputs: false</code>; Save uses the default input
    filtering. The provider supplies <code>requireReset: true</code>.
  </p>
</section>
