<script lang="ts">
  import { createHotkey } from '@tanstack/svelte-hotkeys'

  let { onPost }: { onPost: () => void } = $props()
  // Only this one runs while both are active, because `comments` is nested.
  createHotkey('Mod+S', () => onPost())
</script>

<div class="panel">Comment box</div>
