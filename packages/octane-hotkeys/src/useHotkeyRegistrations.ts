import { getHotkeyManager } from '@tanstack/hotkeys'
import { getHotkeyRegistrationViews } from '@tanstack/hotkeys/adapter'
import { select, subSlot } from './internal'
import type { HotkeyRegistrationView } from '@tanstack/hotkeys'

/**
 * Octane hook that reactively reads every hotkey registration, chords and
 * sequences, from the singleton HotkeyManager. Narrow each view with `kind`.
 *
 * This hook does NOT require the HotkeysProvider. It re-renders when
 * registrations change, including trigger counts and sequence progress.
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
