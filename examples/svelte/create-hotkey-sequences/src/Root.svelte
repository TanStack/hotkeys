<script lang="ts">
  import { TanStackDevtools } from '@tanstack/svelte-devtools'
  import { HotkeysProvider } from '@tanstack/svelte-hotkeys'
  import { hotkeysDevtoolsPlugin } from '@tanstack/svelte-hotkeys-devtools'
  import App from './App.svelte'
</script>

<!-- To change the default timeout for every sequence, pass
     `defaultOptions={{ hotkey: { timeout: 1500 } }}` to HotkeysProvider. -->
<HotkeysProvider>
  <App />
</HotkeysProvider>

{#if import.meta.env.DEV}
  <TanStackDevtools plugins={[hotkeysDevtoolsPlugin()]} />
{/if}
