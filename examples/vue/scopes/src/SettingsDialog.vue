<script setup lang="ts">
import {
  HotkeysProvider,
  useFormatForDisplay,
  useHotkey,
} from '@tanstack/vue-hotkeys'
import Steps from './Steps.vue'

const formatForDisplay = useFormatForDisplay()
const emit = defineEmits<{ close: []; save: [] }>()
useHotkey('Escape', () => emit('close'))
// Saves the dialog. The document's Mod+S is suspended while it's open.
useHotkey('Mod+S', () => emit('save'))
</script>

<template>
  <!-- Teleported to the body, outside the section. The scope comes from the
       provider around this component, not from where its DOM renders. -->
  <Teleport to="body">
    <div class="backdrop">
      <div
        class="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialog-title"
      >
        <h2 id="dialog-title">Edit settings</h2>
        <p>
          <kbd>{{ formatForDisplay('Mod+S') }}</kbd> saves this dialog instead
          of the document. <kbd>{{ formatForDisplay('Escape') }}</kbd> closes
          it.
        </p>
        <HotkeysProvider scope="dialog-steps">
          <Steps />
        </HotkeysProvider>
        <div class="actions">
          <button class="secondary" @click="emit('close')">Cancel</button>
          <button @click="emit('save')">Save</button>
        </div>
      </div>
    </div>
  </Teleport>
</template>
