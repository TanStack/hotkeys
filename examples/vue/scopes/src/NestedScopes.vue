<script setup lang="ts">
import {
  HotkeysProvider,
  useFormatForDisplay,
  useHotkey,
} from '@tanstack/vue-hotkeys'
import { ref } from 'vue'
import CommentBox from './CommentBox.vue'

// In the `document` scope. The comment box nests `comments` inside it.
const formatForDisplay = useFormatForDisplay()
const saves = ref(0)
const posts = ref(0)
const showComments = ref(true)
// Mod+S would open the browser's Save dialog. A matched hotkey calls
// `preventDefault` by default.
useHotkey('Mod+S', () => saves.value++)
</script>

<template>
  <section class="demo-section">
    <h2>Nested scopes</h2>
    <p>
      The document and its comment box both register
      <kbd>{{ formatForDisplay('Mod+S') }}</kbd>. The
      <code>comments</code> scope is nested in <code>document</code>, so it wins
      while it's mounted. Hide the comment box and the document saves again.
    </p>
    <label>
      <input v-model="showComments" type="checkbox" />
      Show comment box
    </label>
    <HotkeysProvider v-if="showComments" scope="comments">
      <CommentBox @post="posts++" />
    </HotkeysProvider>
    <p role="status">
      Document saves: {{ saves }}. Comments posted: {{ posts }}.
    </p>
  </section>
</template>
