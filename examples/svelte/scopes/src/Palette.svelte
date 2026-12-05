<script lang="ts">
  import { createHotkey, getFormatForDisplay } from '@tanstack/svelte-hotkeys'
  import { getActivity } from './activity.svelte'

  // In its own scope, so a dialog can allow just this hotkey.
  const formatForDisplay = getFormatForDisplay()
  const activity = getActivity()
  let opened = $state(0)
  createHotkey('Mod+K', () => {
    opened++
    activity.log('palette', 'Command palette opened')
  })
</script>

<section class="demo-section">
  <h2>Command palette</h2>
  <p>
    <kbd>{formatForDisplay('Mod+K')}</kbd> lives in its own <code>palette</code> scope,
    so an exclusive dialog can allow it without allowing everything else.
  </p>
  <div class="counter">Opened {opened} {opened === 1 ? 'time' : 'times'}</div>
</section>
