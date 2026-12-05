import { HotkeysProvider } from '@tanstack/vue-hotkeys'
import { createApp, h } from 'vue'
import App from './App.vue'
import './index.css'

// To change the default timeout for every sequence, pass
// `{ defaultOptions: { hotkey: { timeout: 1500 } } }` as the HotkeysProvider
// props.
createApp({
  render: () => h(HotkeysProvider, null, () => h(App)),
}).mount('#app')
