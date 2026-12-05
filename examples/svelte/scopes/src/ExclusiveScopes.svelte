<script lang="ts">
  import {
    HotkeysProvider,
    createHotkey,
    getFormatForDisplay,
  } from '@tanstack/svelte-hotkeys'
  import Dialog from './Dialog.svelte'

  // In the `settings` scope. The dialog nests an exclusive scope inside it.
  const formatForDisplay = getFormatForDisplay()
  let open = $state(false)
  let saves = $state(0)
  let allowGlobal = $state(false)
  let allowPalette = $state(true)
  createHotkey('Alt+[KeyO]', () => (open = true))

  const allow = $derived([
    ...(allowGlobal ? ['global'] : []),
    ...(allowPalette ? ['palette'] : []),
  ])
</script>

<section class="demo-section">
  <h2>Exclusive scopes</h2>
  <p>
    While the dialog is open, its exclusive scope suspends every other scope,
    including <code>global</code>. Scopes nested in it keep working, and so do
    the scopes it allows.
  </p>
  <fieldset>
    <legend>Allow while the dialog is open</legend>
    <label>
      <input type="checkbox" bind:checked={allowGlobal} />
      global
    </label>
    <label>
      <input type="checkbox" bind:checked={allowPalette} />
      palette
    </label>
  </fieldset>
  <button onclick={() => (open = true)}>
    Open dialog <kbd>{formatForDisplay('Alt+[KeyO]')}</kbd>
  </button>
  {#if open}
    <!-- `exclusive` without `allow` suspends every other scope. The `allow`
         array is compared by value, so a new array doesn't reactivate the
         scope. -->
    <HotkeysProvider scope="dialog" exclusive={{ allow }}>
      <Dialog
        onClose={() => (open = false)}
        onSave={() => {
          saves++
          open = false
        }}
      />
    </HotkeysProvider>
  {/if}
  <p role="status">
    Dialog is {open ? 'open' : 'closed'}. Saved {saves}
    {saves === 1 ? 'time' : 'times'}.
  </p>
</section>
