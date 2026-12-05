<script setup lang="ts">
import {
  HotkeysProvider,
  useFormatForDisplay,
  useHotkey,
} from '@tanstack/vue-hotkeys'
import { ref } from 'vue'
import Folder from './Folder.vue'

// In the `mail` scope. Each folder nests its own scope inside it.
const formatForDisplay = useFormatForDisplay()
const current = ref('Inbox')
const items = ref({ Inbox: 0, Archive: 0, Spam: 0 })
useHotkey('Alt+[KeyI]', () => (current.value = 'Inbox'))
useHotkey('Alt+[KeyA]', () => (current.value = 'Archive'))
useHotkey('Alt+[KeyS]', () => (current.value = 'Spam'))
</script>

<template>
  <section class="demo-section">
    <h2>Enabled scopes</h2>
    <p>
      All three folders stay mounted and register
      <kbd>{{ formatForDisplay('Alt+[KeyN]') }}</kbd>. Only the selected
      folder's provider is <code>enabled</code>, so the key adds to that one.
      Select with <kbd>{{ formatForDisplay('Alt+[KeyI]') }}</kbd>,
      <kbd>{{ formatForDisplay('Alt+[KeyA]') }}</kbd>, and
      <kbd>{{ formatForDisplay('Alt+[KeyS]') }}</kbd>.
    </p>
    <div class="folders">
      <!-- With `:enabled="false"`, the scope stays mounted but inactive, so
           its hotkeys don't fire. Unmounting would lose the folder's state. -->
      <HotkeysProvider scope="inbox" :enabled="current === 'Inbox'">
        <Folder
          name="Inbox"
          :count="items.Inbox"
          :selected="current === 'Inbox'"
          @select="current = 'Inbox'"
          @add="items.Inbox++"
        />
      </HotkeysProvider>
      <HotkeysProvider scope="archive" :enabled="current === 'Archive'">
        <Folder
          name="Archive"
          :count="items.Archive"
          :selected="current === 'Archive'"
          @select="current = 'Archive'"
          @add="items.Archive++"
        />
      </HotkeysProvider>
      <HotkeysProvider scope="spam" :enabled="current === 'Spam'">
        <Folder
          name="Spam"
          :count="items.Spam"
          :selected="current === 'Spam'"
          @select="current = 'Spam'"
          @add="items.Spam++"
        />
      </HotkeysProvider>
    </div>
    <p role="status">
      Selected: {{ current }}. Items: Inbox {{ items.Inbox }}, Archive
      {{ items.Archive }}, Spam {{ items.Spam }}
    </p>
  </section>
</template>
