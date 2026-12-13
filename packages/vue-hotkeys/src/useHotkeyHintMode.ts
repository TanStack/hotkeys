import { getHotkeyHintModeSetting, setHotkeyHintMode } from '@tanstack/hotkeys'
import { computed } from 'vue'
import { useStoreSelector } from './useStoreSelector'
import type { HotkeyHintMode } from '@tanstack/hotkeys'
import type { WritableComputedRef } from 'vue'

/**
 * Returns a writable ref of when hints show, for every hint in the app:
 * `'off'`, `'matching'` (the default), `'active'`, or `'all'`. See
 * `HotkeyHintMode`. Works with `v-model`, and without a provider.
 *
 * @example
 * ```vue
 * <script setup>
 * const hintMode = useHotkeyHintMode()
 * </script>
 * <template>
 *   <select v-model="hintMode">
 *     <option value="matching">While I hold a modifier</option>
 *     <option value="all">Always</option>
 *   </select>
 * </template>
 * ```
 */
export function useHotkeyHintMode(): WritableComputedRef<HotkeyHintMode> {
  const mode = useStoreSelector(
    getHotkeyHintModeSetting().store,
    (value) => value,
  )
  return computed({ get: () => mode.value, set: setHotkeyHintMode })
}
