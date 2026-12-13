import { getHotkeyManager } from '@tanstack/hotkeys'
import { getHotkeyRegistrationViews } from '@tanstack/hotkeys/adapter'
import { select, subSlot } from './internal'
import type { HotkeyRegistrationView } from '@tanstack/hotkeys'

/**
 * Returns mounted registrations without requiring a provider. Changes to
 * trigger counts and sequence progress also cause renders. Check `status` for
 * disabled or suspended shortcuts. Use `useAppHotkeyList` to include actions
 * on unmounted pages. Narrow each view by `kind`.
 *
 * A core `enabled` getter can change without notifying subscribers.
 * In that case, `status` reflects the last registration update.
 *
 * @returns All registrations, without callbacks
 *
 * @example
 * ```tsx
 * function ShortcutPalette() @{
 *   const registrations = useHotkeyRegistrations()
 *   const formatForDisplay = useFormatForDisplay()
 *
 *   <ul>
 *     @for (const reg of registrations; key reg.id) {
 *       <li>
 *         {reg.options.meta?.name}: {formatForDisplay(reg.hotkey)}
 *       </li>
 *     }
 *   </ul>
 * }
 * ```
 */
export function useHotkeyRegistrations(): Array<HotkeyRegistrationView>
export function useHotkeyRegistrations(
  slot?: symbol,
): Array<HotkeyRegistrationView> {
  return select(
    getHotkeyManager().registrations,
    getHotkeyRegistrationViews,
    subSlot(slot, 'hotkeys'),
  )
}
