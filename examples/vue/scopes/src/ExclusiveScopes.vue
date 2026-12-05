<script setup lang="ts">
import {
  HotkeysProvider,
  useFormatForDisplay,
  useHotkey,
} from '@tanstack/vue-hotkeys'
import { computed, ref } from 'vue'
import SettingsDialog from './SettingsDialog.vue'

// In the `settings` scope. The dialog nests an exclusive scope inside it.
const formatForDisplay = useFormatForDisplay()
const open = ref(false)
const saves = ref(0)
const allowGlobal = ref(false)
const allowPalette = ref(true)
useHotkey('Alt+[KeyO]', () => (open.value = true))

const allow = computed(() => [
  ...(allowGlobal.value ? ['global'] : []),
  ...(allowPalette.value ? ['palette'] : []),
])
</script>

<template>
  <section class="demo-section">
    <h2>Exclusive scopes</h2>
    <p>
      While the dialog is open, its exclusive scope suspends every other scope,
      including <code>global</code>. Scopes nested in it keep working, and so do
      the scopes it allows.
    </p>
    <fieldset>
      <legend>Allow while the dialog is open</legend>
      <label>
        <input v-model="allowGlobal" type="checkbox" />
        global
      </label>
      <label>
        <input v-model="allowPalette" type="checkbox" />
        palette
      </label>
    </fieldset>
    <button @click="open = true">
      Open dialog <kbd>{{ formatForDisplay('Alt+[KeyO]') }}</kbd>
    </button>
    <!-- `exclusive` without `allow` suspends every other scope. The `allow`
         array is compared by value, so a new array doesn't reactivate the
         scope. -->
    <HotkeysProvider v-if="open" scope="dialog" :exclusive="{ allow }">
      <SettingsDialog
        @close="open = false"
        @save="
          () => {
            saves++
            open = false
          }
        "
      />
    </HotkeysProvider>
    <p role="status">
      Dialog is {{ open ? 'open' : 'closed' }}. Saved {{ saves }}
      {{ saves === 1 ? 'time' : 'times' }}.
    </p>
  </section>
</template>
