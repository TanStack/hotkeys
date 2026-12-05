<script lang="ts">
  import {
    HotkeysProvider,
    createHotkey,
    getFormatForDisplay,
  } from '@tanstack/svelte-hotkeys'
  import Steps from './Steps.svelte'

  let { onClose, onSave }: { onClose: () => void; onSave: () => void } =
    $props()
  const formatForDisplay = getFormatForDisplay()
  createHotkey('Escape', () => onClose())
  // Saves the dialog. The document's Mod+S is suspended while it's open.
  createHotkey('Mod+S', () => onSave())
</script>

<!-- Renders in place, inside the section, and the fixed backdrop covers the
     page. The scope comes from the provider around this component, not from
     where its DOM renders, so moving it to the body changes nothing. -->
<div class="backdrop">
  <div
    class="dialog"
    role="dialog"
    aria-modal="true"
    aria-labelledby="dialog-title"
  >
    <h2 id="dialog-title">Edit settings</h2>
    <p>
      <kbd>{formatForDisplay('Mod+S')}</kbd> saves this dialog instead of the
      document. <kbd>{formatForDisplay('Escape')}</kbd> closes it.
    </p>
    <HotkeysProvider scope="dialog-steps">
      <Steps />
    </HotkeysProvider>
    <div class="actions">
      <button class="secondary" onclick={onClose}>Cancel</button>
      <button onclick={onSave}>Save</button>
    </div>
  </div>
</div>
