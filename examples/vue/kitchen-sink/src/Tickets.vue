<script setup lang="ts">
import { useHotkey } from '@tanstack/vue-hotkeys'
import { inject, ref } from 'vue'
import Hint from './Hint.vue'

const log = inject<(message: string) => void>('log')!
const count = ref(0),
  enabled = ref(true)
const create = () => {
  count.value++
  log('Ticket created')
}
const save = () => log('Pending ticket saved')
useHotkey('Alt+[KeyC]', create, () => ({
  enabled: enabled.value,
  ignoreInputs: false,
  meta: {
    name: 'Create ticket',
    description: 'Also works while entering a ticket note',
    group: 'Tickets',
  },
}))
useHotkey('Alt+[KeyS]', save, () => ({
  enabled: enabled.value,
  meta: { name: 'Save pending ticket', group: 'Tickets' },
}))
</script>
<template>
  <section>
    <h2>Tickets</h2>
    <p>
      Created: {{ count }}. Hold Alt / Option for hints. Release and press again
      to create another ticket.
    </p>
    <label
      ><input type="checkbox" v-model="enabled" /> Enable ticket actions</label
    >
    <p>
      <button :disabled="!enabled" @click="create">
        Create ticket <Hint hotkey="Alt+[KeyC]" /></button
      ><button :disabled="!enabled" @click="save">
        Save pending <Hint hotkey="Alt+[KeyS]" />
      </button>
    </p>
    <label
      >Ticket note
      <input placeholder="Try Alt + the physical C key while typing"
    /></label>
    <p>
      Create uses <code>ignoreInputs: false</code>; Save uses the default input
      filtering. The provider supplies <code>requireReset: true</code>.
    </p>
  </section>
</template>
