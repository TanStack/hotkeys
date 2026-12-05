<script setup lang="ts">
import {
  HotkeysProvider,
  useFormatForDisplay,
  useHotkey,
} from '@tanstack/vue-hotkeys'
import { ref } from 'vue'
import FolderPane from './FolderPane.vue'
import ScopeFrame from './ScopeFrame.vue'

const formatForDisplay = useFormatForDisplay()
// `enabled` turns a scope off without unmounting it.
const current = ref('Inbox')
useHotkey('Alt+[Digit1]', () => (current.value = 'Inbox'))
useHotkey('Alt+[Digit2]', () => (current.value = 'Archive'))
useHotkey('Alt+[Digit3]', () => (current.value = 'Spam'))
</script>

<template>
  <section class="demo-section">
    <h2>Enabled scopes</h2>
    <p>
      All three folders stay mounted and register
      <kbd>{{ formatForDisplay('Alt+N') }}</kbd>. Only the selected folder's
      provider is <code>enabled</code>, so the key adds to that one. Switch with
      <kbd>{{ formatForDisplay('Alt+1') }}</kbd>,
      <kbd>{{ formatForDisplay('Alt+2') }}</kbd>, and
      <kbd>{{ formatForDisplay('Alt+3') }}</kbd>.
    </p>
    <div class="folders">
      <HotkeysProvider scope="inbox" :enabled="current === 'Inbox'">
        <ScopeFrame scope="inbox" :enabled="current === 'Inbox'">
          <FolderPane
            name="Inbox"
            :current="current === 'Inbox'"
            @select="current = 'Inbox'"
          />
        </ScopeFrame>
      </HotkeysProvider>
      <HotkeysProvider scope="archive" :enabled="current === 'Archive'">
        <ScopeFrame scope="archive" :enabled="current === 'Archive'">
          <FolderPane
            name="Archive"
            :current="current === 'Archive'"
            @select="current = 'Archive'"
          />
        </ScopeFrame>
      </HotkeysProvider>
      <HotkeysProvider scope="spam" :enabled="current === 'Spam'">
        <ScopeFrame scope="spam" :enabled="current === 'Spam'">
          <FolderPane
            name="Spam"
            :current="current === 'Spam'"
            @select="current = 'Spam'"
          />
        </ScopeFrame>
      </HotkeysProvider>
    </div>
  </section>
</template>
