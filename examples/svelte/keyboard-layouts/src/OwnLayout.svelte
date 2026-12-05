<script lang="ts">
  import { getFormatForDisplay } from '@tanstack/svelte-hotkeys'

  // Under the provider in App.svelte, so it never reads the browser's layout.
  const formatForDisplay = getFormatForDisplay()
  let layout = $state('us')

  // Any `{ get(code) }` object works as a layout map. Codes it leaves out
  // keep their US label.
  const layoutMap = $derived(
    layout === 'fr'
      ? new Map([
          ['KeyQ', 'a'],
          ['KeyA', 'q'],
          ['KeyW', 'z'],
          ['KeyZ', 'w'],
        ])
      : layout === 'de'
        ? new Map([
            ['KeyY', 'z'],
            ['KeyZ', 'y'],
          ])
        : undefined,
  )
</script>

<section class="demo-section">
  <h2>Supply your own layout</h2>
  <p class="note">
    When your app stores the user's layout, pass it as <code>layoutMap</code>.
    These are the physical keys from above. This section's provider sets
    <code>keyboardLayout: false</code>, so US QWERTY shows US keys whatever your
    keyboard is.
  </p>
  <label>
    Keyboard layout
    <select bind:value={layout}>
      <option value="us">US QWERTY</option>
      <option value="fr">French AZERTY</option>
      <option value="de">German QWERTZ</option>
    </select>
  </label>
  <p role="status">
    Move: {formatForDisplay('[KeyW]', { layoutMap })}
    {formatForDisplay('[KeyA]', { layoutMap })}
    {formatForDisplay('[KeyS]', { layoutMap })}
    {formatForDisplay('[KeyD]', { layoutMap })}. Undo: {formatForDisplay(
      'Mod+[KeyZ]',
      { layoutMap },
    )}
  </p>
</section>
