<script setup lang="ts">
import { useHotkey } from '@tanstack/vue-hotkeys'

defineProps<{ name: string; count: number; selected: boolean }>()
const emit = defineEmits<{ select: []; add: [] }>()
// The same call in every folder. Only the enabled folder's scope fires it.
useHotkey('Alt+[KeyN]', () => emit('add'))
</script>

<template>
  <button class="panel folder" :aria-pressed="selected" @click="emit('select')">
    {{ name }}: {{ count }} {{ count === 1 ? 'item' : 'items' }}
  </button>
</template>
