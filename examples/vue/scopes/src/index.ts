import { HotkeysProvider } from '@tanstack/vue-hotkeys'
import { createApp, h } from 'vue'
import App from './App.vue'
import './index.css'

// The root provider sets no scope, so hotkeys registered directly under it
// are in `global`.
createApp({
  render: () => h(HotkeysProvider, null, () => h(App)),
}).mount('#app')
