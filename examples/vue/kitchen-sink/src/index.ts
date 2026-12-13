import { HotkeysProvider } from '@tanstack/vue-hotkeys'
import { createApp, h } from 'vue'
import App from './App.vue'
import './styles.css'

const CHARACTER_KEYS_KEY = 'tanstack-hotkeys-kitchen-sink-character-keys'

createApp({
  render: () =>
    h(
      HotkeysProvider,
      {
        defaultOptions: { hotkey: { requireReset: true } },
        // Applies the saved setting, then saves each change to it.
        suspendCharacterKeys:
          localStorage.getItem(CHARACTER_KEYS_KEY) === 'off',
        onSuspendCharacterKeysChange: (suspended: boolean) =>
          localStorage.setItem(CHARACTER_KEYS_KEY, suspended ? 'off' : 'on'),
      },
      () => h(App),
    ),
}).mount('#app')
