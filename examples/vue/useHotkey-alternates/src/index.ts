import {
  HotkeysProvider,
  defineAppHotkeys,
  detectPlatform,
} from '@tanstack/vue-hotkeys'
import { createApp, h, ref } from 'vue'
import App from './App.vue'
import './index.css'
import type { HotkeyPlatform } from '@tanstack/vue-hotkeys'

const appHotkeys = defineAppHotkeys({
  'help.open': {
    hotkey: { default: '?', alternates: ['F1'] },
    meta: { name: 'Open help' },
  },
})

// Types `useAppHotkeys()` and `setCustomHotkey` by the ids declared above.
declare module '@tanstack/vue-hotkeys' {
  interface Register {
    appHotkeys: typeof appHotkeys
  }
}

const platform = ref(detectPlatform())

// The hotkeys in App.vue read this provider, so it wraps App.
createApp({
  render: () =>
    h(
      HotkeysProvider,
      { appHotkeys, defaultOptions: { platform: platform.value } },
      () =>
        h(App, {
          platform: platform.value,
          'onUpdate:platform': (next: HotkeyPlatform) =>
            (platform.value = next),
        }),
    ),
}).mount('#app')
