<script setup lang="ts">
import { useFormatForDisplay, useHotkey } from '@tanstack/vue-hotkeys'
import { ref } from 'vue'

// Nested in the exclusive `dialog` scope, so it stays active.
const formatForDisplay = useFormatForDisplay()
const step = ref(1)
// The folders register Alt+N too, but their scopes are suspended.
useHotkey('Alt+[KeyN]', () => (step.value = (step.value % 3) + 1))
</script>

<template>
  <p class="panel">
    Step {{ step }} of 3. <kbd>{{ formatForDisplay('Alt+[KeyN]') }}</kbd> moves
    to the next step.
  </p>
</template>
