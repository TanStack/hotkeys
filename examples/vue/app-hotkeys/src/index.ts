import { HotkeysProvider, defineAppHotkeys } from '@tanstack/vue-hotkeys'
import { createApp, h } from 'vue'
import App from './App.vue'
import './index.css'

// A large app can declare hotkeys next to the feature that owns them, then
// spread them into the one object it provides. Each entry keeps its id and
// the kind of its default, so `timeout` stays a sequence option here.
const navigationHotkeys = defineAppHotkeys({
  'nav.inbox': {
    hotkey: ['G', 'I'],
    meta: {
      name: 'Go to inbox',
      description: 'Press G, then I',
      group: 'Navigation',
    },
    // Sequences only. Without it, each key must follow within 1000 ms.
    options: { timeout: 1500 },
  },
})

// Every hotkey in the app, declared once. The keys ('doc.save') are ids:
// saved custom hotkeys refer to them, so keep them stable. The guide puts
// this in its own module that loads with the app shell. It lives here, next
// to the provider, because the `Register` augmentation below must be in a
// .ts file: tsc doesn't read .vue files.
const appHotkeys = defineAppHotkeys({
  'doc.save': {
    hotkey: 'Mod+S',
    meta: { name: 'Save', description: 'Saves the note', group: 'Document' },
    // Chords only. Without it, holding Mod+S saves again on every key repeat.
    // Mod+S would open the browser's Save dialog; a matched hotkey calls
    // `preventDefault` by default.
    options: { requireReset: true },
  },
  'doc.publish': {
    hotkey: 'Mod+Enter',
    meta: {
      name: 'Publish',
      description: 'Works only while the note has text',
      group: 'Document',
    },
  },
  // `null` declares an action with no default hotkey. It registers nothing
  // until the user assigns one.
  'doc.archive': {
    hotkey: null,
    meta: {
      name: 'Archive',
      description: 'No default hotkey',
      group: 'Document',
    },
  },
  ...navigationHotkeys,
})

// Types `useAppHotkeys()`, `useCustomHotkeys()`, and saved custom hotkeys by
// the ids above, so a misspelled id is a type error.
declare module '@tanstack/vue-hotkeys' {
  interface Register {
    appHotkeys: typeof appHotkeys
  }
}

createApp({
  // `customHotkeys` is the user's saved changes, read once here.
  // `onCustomHotkeysChange` (the provider's `custom-hotkeys-change` event)
  // gets every change, ready to save. Your app owns storage, so swap
  // localStorage for a server without other changes.
  render: () =>
    h(
      HotkeysProvider,
      {
        appHotkeys,
        customHotkeys: JSON.parse(
          localStorage.getItem('tanstack-hotkeys-app-hotkeys') ?? '{}',
        ),
        onCustomHotkeysChange: (customHotkeys) =>
          localStorage.setItem(
            'tanstack-hotkeys-app-hotkeys',
            JSON.stringify(customHotkeys),
          ),
      },
      () => h(App),
    ),
}).mount('#app')
