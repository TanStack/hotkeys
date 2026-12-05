<script module lang="ts">
  import { defineAppHotkeys } from '@tanstack/svelte-hotkeys'

  const appHotkeys = defineAppHotkeys({
    'help.open': {
      hotkey: { default: '?', alternates: ['F1'] },
      meta: { name: 'Open help' },
    },
  })

  // Types the ids for `getAppHotkeys` and `getCustomHotkeys`.
  declare module '@tanstack/svelte-hotkeys' {
    interface Register {
      appHotkeys: typeof appHotkeys
    }
  }
</script>

<script lang="ts">
  import { TanStackDevtools } from '@tanstack/svelte-devtools'
  import { HotkeysProvider, detectPlatform } from '@tanstack/svelte-hotkeys'
  import { hotkeysDevtoolsPlugin } from '@tanstack/svelte-hotkeys-devtools'
  import App from './App.svelte'

  let platform = $state(detectPlatform())
</script>

<div class="app">
  <header>
    <h1>Platform hotkeys and alternates</h1>
    <p>
      Pass an object to <code>createHotkey</code> to give each platform its own hotkey,
      or to give one action more than one hotkey.
    </p>
    <div>
      <button
        aria-pressed={platform === 'mac'}
        onclick={() => (platform = 'mac')}
      >
        macOS
      </button>
      <button
        aria-pressed={platform === 'windows'}
        onclick={() => (platform = 'windows')}
      >
        Windows
      </button>
      <button
        aria-pressed={platform === 'linux'}
        onclick={() => (platform = 'linux')}
      >
        Linux
      </button>
    </div>
    <p>
      These buttons set the provider's platform, which resolves every hotkey
      object and label. <code>Mod</code> then means that platform's key: Command for
      macOS, Control for the others.
    </p>
  </header>

  <!-- The provider's options are reactive, so a new platform registers
       everything again. -->
  <HotkeysProvider {appHotkeys} defaultOptions={{ platform }}>
    <App {platform} />
  </HotkeysProvider>
</div>

{#if import.meta.env.DEV}
  <TanStackDevtools plugins={[hotkeysDevtoolsPlugin()]} />
{/if}
