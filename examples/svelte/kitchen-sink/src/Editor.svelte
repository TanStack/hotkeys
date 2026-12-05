<script lang="ts">
  import {
    createHotkey,
    createHotkeyAttachment,
    getFormatForDisplay,
  } from '@tanstack/svelte-hotkeys'
  import { getContext } from 'svelte'
  import EditorPane from './EditorPane.svelte'

  const formatForDisplay = getFormatForDisplay()
  const log = getContext<(message: string) => void>('log')
  let repeat = $state(false)
  let count = $state(0)
  let bubble = $state(false)
  let scope = $state<HTMLFieldSetElement | null>(null)
  createHotkey(
    'Alt+[ArrowRight]',
    () => count++,
    () => ({
      requireReset: !repeat,
      meta: { name: 'Advance counter', group: 'Editor' },
    }),
  )
  const target = createHotkeyAttachment(
    'Alt+[KeyB]',
    () => log('Target B handler'),
    () => ({
      stopPropagation: !bubble,
      preventDefault: !bubble,
      meta: { name: 'Target propagation demo', group: 'Editor' },
    }),
  )
  createHotkey(
    'Alt+[KeyB]',
    () => log('Document B handler received the bubbled event'),
    { meta: { name: 'Document propagation demo', group: 'Editor' } },
  )
  createHotkey('Alt+[KeyU]', () => log('Key released: keyup handler'), {
    eventType: 'keyup',
    meta: { name: 'Run on release', group: 'Editor' },
  })
</script>

<section>
  <h2>Editor targets</h2>
  <p>
    Save is registered in both editors. Focus a textarea to choose which handler
    receives it.
  </p>
  <EditorPane name="Draft" />
  <EditorPane name="Notes" />
  <h3>Repeat and keyup</h3>
  <label>
    <input type="checkbox" bind:checked={repeat} />
    Allow key repeat
  </label>
  <p>
    Hold <kbd>{formatForDisplay('Alt+[ArrowRight]')}</kbd> to advance: {count}.
    Release <kbd>{formatForDisplay('Alt+[KeyU]')}</kbd> to log a keyup event.
  </p>
  <fieldset bind:this={scope} {@attach target} tabindex="0">
    <legend>Propagation</legend>
    <label>
      <input type="checkbox" bind:checked={bubble} />
      Allow bubbling and browser defaults
    </label>
    <p>
      Focus this area and press <kbd>{formatForDisplay('Alt+[KeyB]')}</kbd>.
      Activity shows whether the document handler also receives the event.
    </p>
    <button onclick={() => scope?.focus()}>Focus this area</button>
  </fieldset>
</section>
