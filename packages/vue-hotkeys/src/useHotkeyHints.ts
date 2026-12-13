import { getHotkeyHintStore, getHotkeyManager } from '@tanstack/hotkeys'
import {
  definedOptions,
  getVisibleHotkeyHints,
} from '@tanstack/hotkeys/adapter'
import { computed, toValue } from 'vue'
import { useDefaultHotkeysOptionsSource } from './defaultOptions'
import { useStoreSelector } from './useStoreSelector'
import type {
  HotkeyHintOptions,
  HotkeyRegistrationView,
} from '@tanstack/hotkeys'
import type { ComputedRef, MaybeRefOrGetter } from 'vue'

/**
 * Returns a computed ref of the registrations whose hints show right now, app
 * hotkeys and one-off hotkeys alike, such as to list what the user can press
 * next. It follows the rules of `useHotkeyHint` and the hint mode. Alternates
 * are left out, so each action appears once. A sequence's `matchedStepCount`
 * is the number of steps already pressed. `delay` is read once, in setup.
 *
 * @example
 * ```vue
 * <script setup>
 * const hints = useHotkeyHints()
 * const formatForDisplay = useFormatForDisplay()
 * </script>
 * <template>
 *   <li v-for="hint in hints" :key="hint.id">
 *     {{ formatForDisplay(hint.hotkey) }}: {{ hint.options.meta?.name }}
 *   </li>
 * </template>
 * ```
 */
export function useHotkeyHints(
  options?: MaybeRefOrGetter<Omit<HotkeyHintOptions, 'platform'>>,
): ComputedRef<Array<HotkeyRegistrationView>> {
  const defaultOptions = useDefaultHotkeysOptionsSource()
  const getOptions = () =>
    definedOptions<HotkeyHintOptions>(
      defaultOptions().hotkeyHint,
      toValue(options),
    )
  const registrations = useStoreSelector(
    getHotkeyManager().registrations,
    (state) => state,
  )
  const hints = useStoreSelector(
    getHotkeyHintStore(getOptions().delay),
    (state) => state,
  )
  return computed(() => {
    void registrations.value
    return getVisibleHotkeyHints(hints.value, getOptions())
  })
}
