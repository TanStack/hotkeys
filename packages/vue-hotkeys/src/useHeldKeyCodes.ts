import { getKeyStateTracker } from '@tanstack/hotkeys'
import { useStoreSelector } from './useStoreSelector'
import type { Ref } from 'vue'

/**
 * Vue composable that returns a reactive ref mapping currently held key names to their physical `event.code` values.
 *
 * If both Shift keys are held, `Shift` shows only the last one pressed
 * (`ShiftLeft` or `ShiftRight`).
 *
 * @returns Reactive ref containing record mapping normalized key names to their `event.code` values
 *
 * @example
 * ```vue
 * <script setup>
 * import { useHeldKeys, useHeldKeyCodes } from '@tanstack/vue-hotkeys'
 *
 * const heldKeys = useHeldKeys()
 * const heldCodes = useHeldKeyCodes()
 * </script>
 *
 * <template>
 *   <div>
 *     <kbd v-for="key in heldKeys" :key="key">
 *       {{ key }} <small>{{ heldCodes[key] }}</small>
 *     </kbd>
 *   </div>
 * </template>
 * ```
 */
export function useHeldKeyCodes(): Readonly<Ref<Record<string, string>>> {
  const tracker = getKeyStateTracker()
  return useStoreSelector(tracker.store, (state) => state.heldCodes)
}
