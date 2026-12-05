<script lang="ts">
  import { createHotkey } from '@tanstack/svelte-hotkeys'

  let {
    name,
    count,
    selected,
    onSelect,
    onAdd,
  }: {
    name: string
    count: number
    selected: boolean
    onSelect: () => void
    onAdd: () => void
  } = $props()
  // The same call in every folder. Only the enabled folder's scope fires it.
  createHotkey('Alt+[KeyN]', () => onAdd())
</script>

<button class="panel folder" aria-pressed={selected} onclick={onSelect}>
  {name}: {count}
  {count === 1 ? 'item' : 'items'}
</button>
