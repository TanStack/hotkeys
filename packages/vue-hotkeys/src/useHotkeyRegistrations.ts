import { getHotkeyManager } from '@tanstack/hotkeys'
import { getHotkeyRegistrationViews } from '@tanstack/hotkeys/adapter'
import { useStoreSelector } from './useStoreSelector'
import type { HotkeyRegistrationView } from '@tanstack/hotkeys'
import type { Ref } from 'vue'

/**
 * Returns a ref of mounted registrations without requiring a provider. Check
 * `status` for disabled or suspended shortcuts. Use `useAppHotkeyList` to
 * include actions on unmounted pages. Narrow each view by `kind`.
 *
 * Vue updates the registration when a reactive `enabled` option changes.
 * For getters passed directly to core, a new result alone does not notify
 * subscribers, so `status` reflects the last registration update.
 *
 * @returns A ref of all registrations, without callbacks
 *
 * @example
 * ```vue
 * <script setup>
 * const registrations = useHotkeyRegistrations()
 * const formatForDisplay = useFormatForDisplay()
 * </script>
 * <template>
 *   <li v-for="reg in registrations" :key="reg.id">
 *     {{ reg.options.meta?.name }}: {{ formatForDisplay(reg.hotkey) }}
 *   </li>
 * </template>
 * ```
 */
export function useHotkeyRegistrations(): Readonly<
  Ref<Array<HotkeyRegistrationView>>
> {
  return useStoreSelector(
    getHotkeyManager().registrations,
    getHotkeyRegistrationViews,
  )
}
