<script lang="ts">
  import { TanStackDevtools } from '@tanstack/svelte-devtools'
  import { HotkeysProvider } from '@tanstack/svelte-hotkeys'
  import { hotkeysDevtoolsPlugin } from '@tanstack/svelte-hotkeys-devtools'
  import App from './App.svelte'

  const CHARACTER_KEYS_KEY = 'tanstack-hotkeys-kitchen-sink-character-keys'
</script>

<!-- Applies the saved setting, then saves each change to it. -->
<HotkeysProvider
  defaultOptions={{ hotkey: { requireReset: true } }}
  suspendCharacterKeys={localStorage.getItem(CHARACTER_KEYS_KEY) === 'off'}
  onSuspendCharacterKeysChange={(suspended) =>
    localStorage.setItem(CHARACTER_KEYS_KEY, suspended ? 'off' : 'on')}
>
  <App />
</HotkeysProvider>

{#if import.meta.env.DEV}
  <TanStackDevtools plugins={[hotkeysDevtoolsPlugin()]} />
{/if}
