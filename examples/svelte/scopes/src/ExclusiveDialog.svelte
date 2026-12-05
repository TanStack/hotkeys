<script lang="ts">
  import {
    HotkeysProvider,
    createHotkey,
    getFormatForDisplay,
  } from '@tanstack/svelte-hotkeys'
  import ScopeFrame from './ScopeFrame.svelte'
  import Steps from './Steps.svelte'
  import type { HotkeysProviderProps } from '@tanstack/svelte-hotkeys'
  import type { Attachment } from 'svelte/attachments'

  let {
    exclusive,
    onClose,
    onSave,
  }: {
    exclusive: HotkeysProviderProps['exclusive']
    onClose: () => void
    onSave: () => void
  } = $props()
  const formatForDisplay = getFormatForDisplay()
  createHotkey('Escape', () => onClose())
  createHotkey('Mod+S', () => onSave())

  // Moved to the body, outside the boxes above. The scope still comes from
  // the provider around this component, not from where it renders.
  const portal: Attachment = (node) => {
    document.body.append(node)
    return () => node.remove()
  }
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="backdrop" onclick={onClose} {@attach portal}>
  <div
    class="dialog"
    role="dialog"
    aria-modal="true"
    aria-label="Exclusive dialog"
    tabindex="-1"
    onclick={(e) => e.stopPropagation()}
  >
    <ScopeFrame scope="dialog" {exclusive}>
      <h2>Exclusive dialog</h2>
      <p>
        <kbd>{formatForDisplay('Mod+S')}</kbd> saves this dialog instead of the
        document.
        <kbd>{formatForDisplay('Escape')}</kbd> closes it. The folder hotkeys are
        suspended, and so is anything you did not allow above.
      </p>
      <HotkeysProvider scope="dialog-steps">
        <ScopeFrame scope="dialog-steps">
          <Steps />
        </ScopeFrame>
      </HotkeysProvider>
      <div class="actions">
        <button class="secondary" onclick={onClose}>Cancel</button>
        <button onclick={onSave}>Save</button>
      </div>
    </ScopeFrame>
  </div>
</div>
