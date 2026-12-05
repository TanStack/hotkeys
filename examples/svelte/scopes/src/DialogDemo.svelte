<script lang="ts">
  import {
    HotkeysProvider,
    createHotkey,
    getFormatForDisplay,
  } from '@tanstack/svelte-hotkeys'
  import ExclusiveDialog from './ExclusiveDialog.svelte'
  import { getActivity } from './activity.svelte'
  import type { HotkeysProviderProps } from '@tanstack/svelte-hotkeys'

  // `exclusive` suspends every other scope, except the ones it allows.
  const allowOptions = ['global', 'palette'] as const
  const formatForDisplay = getFormatForDisplay()
  const activity = getActivity()
  let open = $state(false)
  let allow = $state<Array<string>>(['palette'])
  createHotkey('Alt+[KeyD]', () => (open = true))

  const exclusive: HotkeysProviderProps['exclusive'] = $derived(
    allow.length > 0 ? { allow } : true,
  )

  function save() {
    activity.log('dialog', 'Dialog saved')
    open = false
  }
</script>

<section class="demo-section">
  <h2>Exclusive scopes</h2>
  <p>
    An exclusive provider suspends every other scope while it is mounted,
    including <code>global</code>. Scopes nested inside it keep working. List
    scopes in <code>allow</code> to keep them working too.
  </p>
  <fieldset>
    <legend>Allow while the dialog is open</legend>
    {#each allowOptions as scope (scope)}
      <label>
        <input type="checkbox" value={scope} bind:group={allow} />
        <code>{scope}</code>
      </label>
    {/each}
  </fieldset>
  <button onclick={() => (open = true)}>
    Open dialog <kbd>{formatForDisplay('Alt+D')}</kbd>
  </button>
  {#if open}
    <HotkeysProvider scope="dialog" {exclusive}>
      <ExclusiveDialog
        {exclusive}
        onClose={() => (open = false)}
        onSave={save}
      />
    </HotkeysProvider>
  {/if}
</section>
