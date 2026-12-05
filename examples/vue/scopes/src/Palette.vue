<script setup lang="ts">
import { useFormatForDisplay, useHotkey } from '@tanstack/vue-hotkeys'
import { ref } from 'vue'

// In its own `palette` scope, so the dialog can allow just this.
const formatForDisplay = useFormatForDisplay()
const opened = ref(0)
// Mod+K would focus the browser's search bar on Windows and Linux. A matched
// hotkey calls `preventDefault` by default.
useHotkey('Mod+K', () => opened.value++)
</script>

<template>
  <section class="demo-section">
    <h2>Command palette</h2>
    <p>
      <kbd>{{ formatForDisplay('Mod+K') }}</kbd> opens the palette. It's in the
      <code>palette</code> scope.
    </p>
    <p role="status">
      Palette opened {{ opened }} {{ opened === 1 ? 'time' : 'times' }}
    </p>
  </section>
</template>
