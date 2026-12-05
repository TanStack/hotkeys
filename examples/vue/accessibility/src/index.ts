import { createApp } from 'vue'
import App from './App.vue'
import './index.css'

// App.vue provides the hotkeys context itself, because the user's
// single-key setting lives in its state.
createApp(App).mount('#app')
