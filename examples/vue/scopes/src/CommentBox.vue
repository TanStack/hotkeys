<script setup lang="ts">
import { useHotkey } from '@tanstack/vue-hotkeys'

const emit = defineEmits<{ post: [] }>()
// Only this one runs while both are active, because `comments` is nested.
useHotkey('Mod+S', () => emit('post'))
</script>

<template>
  <div class="panel">Comment box</div>
</template>
