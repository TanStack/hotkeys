<script lang="ts">
  import { createHotkey, getFormatForDisplay } from '@tanstack/svelte-hotkeys'

  // In its own `palette` scope, so the dialog below can allow just this.
  const formatForDisplay = getFormatForDisplay()
  let opened = $state(0)
  // Mod+K would focus the browser's search bar on Windows and Linux. A
  // matched hotkey calls `preventDefault` by default.
  createHotkey('Mod+K', () => opened++)
</script>

<section class="demo-section">
  <h2>Command palette</h2>
  <p>
    <kbd>{formatForDisplay('Mod+K')}</kbd> opens the palette. It's in the
    <code>palette</code> scope.
  </p>
  <p role="status">
    Palette opened {opened}
    {opened === 1 ? 'time' : 'times'}
  </p>
</section>
