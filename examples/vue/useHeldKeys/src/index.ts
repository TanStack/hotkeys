import { HotkeysProvider } from '@tanstack/vue-hotkeys'
import { createApp, h } from 'vue'
import App from './App.vue'
import './index.css'

createApp({
  render: () => h(HotkeysProvider, null, () => h(App)),
}).mount('#app')
