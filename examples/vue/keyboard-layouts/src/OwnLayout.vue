<script setup lang="ts">
import { useFormatForDisplay } from '@tanstack/vue-hotkeys'
import { computed, ref } from 'vue'

// Under the provider in App.vue, so it never reads the browser's layout.
// A component reads the provider above it, not one it renders, which is why
// this section is its own component.
const formatForDisplay = useFormatForDisplay()
const layout = ref('us')

// Any `{ get(code) }` object works as a layout map. Codes it leaves out keep
// their US label.
const layoutMap = computed(() =>
  layout.value === 'fr'
    ? new Map([
        ['KeyQ', 'a'],
        ['KeyA', 'q'],
        ['KeyW', 'z'],
        ['KeyZ', 'w'],
      ])
    : layout.value === 'de'
      ? new Map([
          ['KeyY', 'z'],
          ['KeyZ', 'y'],
        ])
      : undefined,
)
</script>

<template>
  <section class="demo-section">
    <h2>Supply your own layout</h2>
    <p class="note">
      When your app stores the user's layout, pass it as
      <code>layoutMap</code>. These are the physical keys from above. This
      section's provider sets <code>keyboardLayout: false</code>, so US QWERTY
      shows US keys whatever your keyboard is.
    </p>
    <label>
      Keyboard layout
      <select v-model="layout">
        <option value="us">US QWERTY</option>
        <option value="fr">French AZERTY</option>
        <option value="de">German QWERTZ</option>
      </select>
    </label>
    <p role="status">
      Move: {{ formatForDisplay('[KeyW]', { layoutMap }) }}
      {{ formatForDisplay('[KeyA]', { layoutMap }) }}
      {{ formatForDisplay('[KeyS]', { layoutMap }) }}
      {{ formatForDisplay('[KeyD]', { layoutMap }) }}. Undo:
      {{ formatForDisplay('Mod+[KeyZ]', { layoutMap }) }}
    </p>
  </section>
</template>
