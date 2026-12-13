import { getHotkeyManager } from '@tanstack/hotkeys'
import { setSuspendCharacterKeys } from '@tanstack/hotkeys/adapter'
import { computed } from 'vue'
import { useStoreSelector } from './useStoreSelector'
import type { WritableComputedRef } from 'vue'

/**
 * Returns a writable ref of whether document-level character key shortcuts
 * are suspended, for a user setting that turns off single-key shortcuts (WCAG
 * 2.1.4). Works with `v-model`, and without a provider. See
 * `HotkeyManager.setSuspendCharacterKeys`.
 *
 * @example
 * ```vue
 * <script setup>
 * const suspended = useSuspendCharacterKeys()
 * </script>
 * <template>
 *   <label>
 *     <input v-model="suspended" type="checkbox" />
 *     Turn off single-key shortcuts
 *   </label>
 * </template>
 * ```
 */
export function useSuspendCharacterKeys(): WritableComputedRef<boolean> {
  const suspended = useStoreSelector(
    getHotkeyManager().characterKeySetting.store,
    (value) => value,
  )
  return computed({ get: () => suspended.value, set: setSuspendCharacterKeys })
}
