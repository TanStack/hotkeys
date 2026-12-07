<script lang="ts">
  import type { Component } from 'svelte'
  import type { HotkeysDevtoolsSvelteInit } from '../src/SvelteHotkeysDevtools'

  // Renders the panel from a compiled component, as an app does.
  // devtools-utils ships its panel precompiled, and Svelte sets up its DOM
  // operations from an import that only the compiler adds.
  let {
    panel: Panel,
    panelProps = {},
  }: {
    panel: Component<HotkeysDevtoolsSvelteInit>
    panelProps?: HotkeysDevtoolsSvelteInit
  } = $props()
</script>

<Panel {...panelProps} />
