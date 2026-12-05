<script setup lang="ts">
import { useFormatForDisplay, useHotkey } from '@tanstack/vue-hotkeys'
import { inject, ref } from 'vue'
import EditorPane from './EditorPane.vue'

const formatForDisplay = useFormatForDisplay()

const log = inject<(message: string) => void>('log')!
const repeat = ref(false),
  count = ref(0),
  bubble = ref(false),
  scope = ref<HTMLElement | null>(null)
useHotkey(
  'Alt+[ArrowRight]',
  () => count.value++,
  () => ({
    requireReset: !repeat.value,
    meta: { name: 'Advance counter', group: 'Editor' },
  }),
)
useHotkey(
  'Alt+[KeyB]',
  () => log('Target B handler'),
  () => ({
    target: scope,
    stopPropagation: !bubble.value,
    preventDefault: !bubble.value,
    meta: { name: 'Target propagation demo', group: 'Editor' },
  }),
)
useHotkey(
  'Alt+[KeyB]',
  () => log('Document B handler received the bubbled event'),
  { meta: { name: 'Document propagation demo', group: 'Editor' } },
)
useHotkey('Alt+[KeyU]', () => log('Key released: keyup handler'), {
  eventType: 'keyup',
  meta: { name: 'Run on release', group: 'Editor' },
})
</script>
<template>
  <section>
    <h2>Editor targets</h2>
    <p>
      Save is registered in both editors. Focus a textarea to choose which
      handler receives it.
    </p>
    <EditorPane name="Draft" /><EditorPane name="Notes" />
    <h3>Repeat and keyup</h3>
    <label><input type="checkbox" v-model="repeat" /> Allow key repeat</label>
    <p>
      Hold <kbd>{{ formatForDisplay('Alt+[ArrowRight]') }}</kbd> to advance:
      {{ count }}. Release <kbd>{{ formatForDisplay('Alt+[KeyU]') }}</kbd> to
      log a keyup event.
    </p>
    <fieldset ref="scope" tabindex="0">
      <legend>Propagation</legend>
      <label
        ><input type="checkbox" v-model="bubble" /> Allow bubbling and browser
        defaults</label
      >
      <p>
        Focus this area and press
        <kbd>{{ formatForDisplay('Alt+[KeyB]') }}</kbd>. Activity shows whether
        the document handler also receives the event.
      </p>
      <button @click="scope?.focus()">Focus this area</button>
    </fieldset>
  </section>
</template>
