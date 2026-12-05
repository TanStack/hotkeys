<script lang="ts">
  import {
    createHotkeysAttachment,
    getFormatForDisplay,
  } from '@tanstack/svelte-hotkeys'
  import { getContext } from 'svelte'

  let { name }: { name: string } = $props()
  const formatForDisplay = getFormatForDisplay()
  const log = getContext<(message: string) => void>('log')
  let text = $state('One shortcut, two independent editors.')
  let saves = $state(0)
  // Each editor attaches its own shortcuts, so the same ones work in both.
  const shortcuts = createHotkeysAttachment(
    () => [
      {
        hotkey: 'Mod+[KeyS]',
        callback: () => {
          saves++
          log(`${name} saved`)
        },
        options: {
          meta: {
            name: `Save ${name}`,
            group: 'Editor',
            description: 'Limited to this editor',
          },
        },
      },
      {
        hotkey: 'Alt+[Backspace]',
        callback: () => {
          text = ''
          log(`${name} cleared`)
        },
        options: { meta: { name: `Clear ${name}`, group: 'Editor' } },
      },
    ],
    { ignoreInputs: false },
  )
</script>

<fieldset {@attach shortcuts}>
  <legend>{name} — {saves} saves</legend>
  <label>
    Editor content
    <textarea rows="3" bind:value={text}></textarea>
  </label>
  <p>
    <kbd>{formatForDisplay('Mod+[KeyS]')}</kbd> Save;
    <kbd>{formatForDisplay('Alt+[Backspace]')}</kbd> Clear
  </p>
</fieldset>
