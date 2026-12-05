<script lang="ts">
  import { createHotkey, getFormatForDisplay } from '@tanstack/svelte-hotkeys'

  // Nested in the exclusive `dialog` scope, so it stays active.
  const formatForDisplay = getFormatForDisplay()
  let step = $state(1)
  // The folders register Alt+N too, but their scopes are suspended.
  createHotkey('Alt+[KeyN]', () => (step = (step % 3) + 1))
</script>

<p class="panel">
  Step {step} of 3. <kbd>{formatForDisplay('Alt+[KeyN]')}</kbd> moves to the next
  step.
</p>
