<script setup lang="ts">
import {
  HotkeysProvider,
  useFormatForDisplay,
  useHotkey,
} from '@tanstack/vue-hotkeys'
import { computed, ref } from 'vue'
import ExclusiveDialog from './ExclusiveDialog.vue'
import { useActivity } from './activity'

const formatForDisplay = useFormatForDisplay()

// `exclusive` suspends every other scope, except the ones it allows.
const allowOptions = ['global', 'palette'] as const
const { log } = useActivity()
const open = ref(false)
const allow = ref<Array<string>>(['palette'])
useHotkey('Alt+[KeyD]', () => (open.value = true))

const exclusive = computed(() =>
  allow.value.length > 0 ? { allow: allow.value } : true,
)

function save() {
  log('dialog', 'Dialog saved')
  open.value = false
}
</script>

<template>
  <section class="demo-section">
    <h2>Exclusive scopes</h2>
    <p>
      An exclusive provider suspends every other scope while it is mounted,
      including <code>global</code>. Scopes nested inside it keep working. List
      scopes in <code>allow</code> to keep them working too.
    </p>
    <fieldset>
      <legend>Allow while the dialog is open</legend>
      <label v-for="scope in allowOptions" :key="scope">
        <input v-model="allow" type="checkbox" :value="scope" />
        <code>{{ scope }}</code>
      </label>
    </fieldset>
    <button @click="open = true">
      Open dialog <kbd>{{ formatForDisplay('Alt+D') }}</kbd>
    </button>
    <HotkeysProvider v-if="open" scope="dialog" :exclusive="exclusive">
      <ExclusiveDialog
        :exclusive="exclusive"
        @close="open = false"
        @save="save"
      />
    </HotkeysProvider>
  </section>
</template>
