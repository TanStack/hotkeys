import { HotkeysProvider } from '@tanstack/vue-hotkeys'
import { createApp, h } from 'vue'
import App from './App.vue'
import './index.css'

// The provider is optional. Its `defaultOptions.hotkey` sets defaults for
// every hotkey, and each composable's own options override them.
createApp({
  render: () => h(HotkeysProvider, null, () => h(App)),
}).mount('#app')
