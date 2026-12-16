# App hotkeys in Vue

For conflicts and persistence see [Catalogs and mounted commands](catalog.md) and [Recording a shortcut](recording.md).

```ts
// app-hotkeys.ts
import { defineAppHotkeys } from '@tanstack/vue-hotkeys'

export const appHotkeys = defineAppHotkeys({
  'doc.save': { hotkey: 'Mod+S', meta: { name: 'Save' } },
  'help.shortcuts': { hotkey: 'Mod+/', meta: { name: 'Keyboard shortcuts' } },
})

declare module '@tanstack/vue-hotkeys' {
  interface Register {
    appHotkeys: typeof appHotkeys
  }
}
```

```vue
<!-- App.vue -->
<script setup lang="ts">
import { HotkeysProvider } from '@tanstack/vue-hotkeys'
import AppContent from './AppContent.vue'
import { appHotkeys } from './app-hotkeys'
import type { CustomHotkeys } from '@tanstack/vue-hotkeys'

const saved: CustomHotkeys = JSON.parse(localStorage.getItem('hotkeys') ?? '{}')
const saveHotkeys = (custom: CustomHotkeys) =>
  localStorage.setItem('hotkeys', JSON.stringify(custom))
</script>

<template>
  <HotkeysProvider
    :app-hotkeys="appHotkeys"
    :custom-hotkeys="saved"
    @custom-hotkeys-change="saveHotkeys"
  >
    <AppContent />
  </HotkeysProvider>
</template>
```

`useAppHotkeys()` returns a computed ref, so register inside a getter: `useHotkey(() => appHotkeys.value['doc.save'], save)`. Build a cheat sheet from `useAppHotkeyList()`.

A settings row records with `useHotkeyRecorder` and saves through `useCustomHotkeys`:

```vue
<script setup lang="ts">
import {
  useAppHotkeys,
  useCustomHotkeys,
  useFormatForDisplay,
  useHotkeyRecorder,
} from '@tanstack/vue-hotkeys'
import { computed } from 'vue'
import type { AppHotkeyId } from '@tanstack/vue-hotkeys'

const props = defineProps<{ id: AppHotkeyId }>()
const formatForDisplay = useFormatForDisplay()
const appHotkeys = useAppHotkeys()
const appHotkey = computed(() => appHotkeys.value[props.id])
const { findConflicts, setCustomHotkey, resetCustomHotkey } = useCustomHotkeys()

const { startRecording } = useHotkeyRecorder({
  maxSteps: Infinity,
  validate: (hotkey, context) => {
    const [conflict] = findConflicts(props.id, hotkey, context)
    return conflict ? `Used by ${conflict.meta?.name ?? conflict.id}` : true
  },
  onRecord: (hotkey, context) => setCustomHotkey(props.id, hotkey, context),
  onClear: () => setCustomHotkey(props.id, null),
})
</script>

<template>
  {{ appHotkey.meta?.name }}:
  {{ (appHotkey.hotkey && formatForDisplay(appHotkey.hotkey)) || 'Unassigned' }}
  <button @click="startRecording">Change</button>
  <button @click="resetCustomHotkey(id)">Reset</button>
</template>
```
