<script lang="ts">
  import { getFormatForDisplay } from '@tanstack/svelte-hotkeys'
  import type { HotkeyPlatform } from '@tanstack/svelte-hotkeys'

  // Formatting changes labels, not the binding being registered.
  const formatForDisplay = getFormatForDisplay()
  let platform = $state<HotkeyPlatform>('mac')
  let modifierSymbols = $state(false)
  let keySymbols = $state(true)
  const options = $derived({
    platform,
    useSymbols: { modifiers: modifierSymbols, keys: keySymbols },
  })
</script>

<section>
  <h2>Formatting</h2>
  <label>
    Platform
    <select bind:value={platform}>
      <option value="mac">macOS</option>
      <option value="windows">Windows</option>
      <option value="linux">Linux</option>
    </select>
  </label>
  <label>
    <input type="checkbox" bind:checked={modifierSymbols} />
    Modifier symbols
  </label>
  <label>
    <input type="checkbox" bind:checked={keySymbols} />
    Key symbols
  </label>
  <table>
    <thead>
      <tr>
        <th>Stored binding</th>
        <th>String</th>
        <th>Parts</th>
      </tr>
    </thead>
    <tbody>
      {#each ['Mod+Shift+ArrowUp', 'Control++', 'Alt+[KeyS]', 'Mod+[NumpadAdd]'] as const as hotkey (hotkey)}
        <tr>
          <td><code>{hotkey}</code></td>
          <td>{formatForDisplay(hotkey, options)}</td>
          <td>
            {#each formatForDisplay( hotkey, { ...options, parts: true } ) as part, i (i)}
              <kbd>{part}</kbd>
            {/each}
          </td>
        </tr>
      {/each}
    </tbody>
  </table>
  <p>
    Physical codes use readable fallback labels. Supply a resolved
    <code>layoutMap</code> or explicit <code>keyLabels</code> for layout-specific
    labels.
  </p>
</section>
