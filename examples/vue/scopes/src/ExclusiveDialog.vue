<script setup lang="ts">
import {
  HotkeysProvider,
  useFormatForDisplay,
  useHotkey,
} from '@tanstack/vue-hotkeys'
import ScopeFrame from './ScopeFrame.vue'
import Steps from './Steps.vue'
import type { ActivateHotkeyScopeOptions } from '@tanstack/vue-hotkeys'

const formatForDisplay = useFormatForDisplay()
defineProps<{ exclusive: ActivateHotkeyScopeOptions['exclusive'] }>()
const emit = defineEmits<{ close: []; save: [] }>()
useHotkey('Escape', () => emit('close'))
useHotkey('Mod+S', () => emit('save'))
</script>

<template>
  <!--
    Teleported to the body, outside the boxes above. The scope still comes
    from the provider around this component, not from where it renders.
  -->
  <Teleport to="body">
    <div class="backdrop" @click="emit('close')">
      <div
        class="dialog"
        role="dialog"
        aria-modal="true"
        aria-label="Exclusive dialog"
        @click.stop
      >
        <ScopeFrame scope="dialog" :exclusive="exclusive">
          <h2>Exclusive dialog</h2>
          <p>
            <kbd>{{ formatForDisplay('Mod+S') }}</kbd> saves this dialog instead
            of the document. <kbd>{{ formatForDisplay('Escape') }}</kbd> closes
            it. The folder hotkeys are suspended, and so is anything you did not
            allow above.
          </p>
          <HotkeysProvider scope="dialog-steps">
            <ScopeFrame scope="dialog-steps">
              <Steps />
            </ScopeFrame>
          </HotkeysProvider>
          <div class="actions">
            <button class="secondary" @click="emit('close')">Cancel</button>
            <button @click="emit('save')">Save</button>
          </div>
        </ScopeFrame>
      </div>
    </div>
  </Teleport>
</template>
