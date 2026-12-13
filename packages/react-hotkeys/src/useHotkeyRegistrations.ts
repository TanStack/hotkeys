'use client'

import { getHotkeyManager } from '@tanstack/hotkeys'
import { getHotkeyRegistrationViews } from '@tanstack/hotkeys/adapter'
import { useSelector } from './_useSelector'
import type { HotkeyRegistrationView } from '@tanstack/hotkeys'

/**
 * Returns mounted registrations without requiring a provider. Changes to
 * trigger counts and sequence progress also cause renders. Check `status` for
 * disabled or suspended shortcuts. Use `useAppHotkeyList` to include actions
 * on unmounted pages. Narrow each view by `kind`.
 * Changing the result of a core `enabled` getter alone does not notify subscribers.
 *
 * @returns All registrations, without callbacks
 *
 * @example
 * ```tsx
 * function ShortcutPalette() {
 *   const registrations = useHotkeyRegistrations()
 *   const formatForDisplay = useFormatForDisplay()
 *
 *   return (
 *     <ul>
 *       {registrations.map((reg) => (
 *         <li key={reg.id}>
 *           {reg.options.meta?.name}: {formatForDisplay(reg.hotkey)}
 *         </li>
 *       ))}
 *     </ul>
 *   )
 * }
 * ```
 */
export function useHotkeyRegistrations(): Array<HotkeyRegistrationView> {
  return useSelector(getHotkeyManager().registrations, (state) =>
    getHotkeyRegistrationViews(state),
  )
}
