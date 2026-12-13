import { getHotkeyHintStore, getHotkeyManager } from '@tanstack/hotkeys'
import {
  definedOptions,
  getVisibleHotkeyHints,
} from '@tanstack/hotkeys/adapter'
import { useDefaultHotkeysOptions } from './HotkeysProvider'
import { select, splitSlot, subSlot } from './internal'
import type {
  HotkeyHintOptions,
  HotkeyRegistrationView,
} from '@tanstack/hotkeys'

/**
 * Returns the registrations whose hints show right now, app hotkeys and
 * one-off hotkeys alike, such as to list what the user can press next. It
 * follows the rules of `useHotkeyHint` and the hint mode. Alternates are left
 * out, so each action appears once. A sequence's `matchedStepCount` is the
 * number of steps already pressed. A key press that shows no hint doesn't
 * cause a rerender.
 *
 * @example
 * ```tsx
 * function NextKeys() @{
 *   const hints = useHotkeyHints()
 *   const formatForDisplay = useFormatForDisplay()
 *
 *   <ul>
 *     @for (const hint of hints; key hint.id) {
 *       <li>
 *         {formatForDisplay(hint.hotkey)}: {hint.options.meta?.name}
 *       </li>
 *     }
 *   </ul>
 * }
 * ```
 */
export function useHotkeyHints(
  options?: Omit<HotkeyHintOptions, 'platform'>,
): Array<HotkeyRegistrationView>
export function useHotkeyHints(
  ...rest: [options?: Omit<HotkeyHintOptions, 'platform'>, slot?: symbol]
): Array<HotkeyRegistrationView> {
  const [args, slot] = splitSlot(rest)
  const options = definedOptions<HotkeyHintOptions>(
    useDefaultHotkeysOptions().hotkeyHint,
    args[0] as HotkeyHintOptions | undefined,
  )
  const hints = getHotkeyHintStore(options.delay)
  const getVisible = () => getVisibleHotkeyHints(hints.get(), options)
  // Read again when either store changes. The result is the same empty array
  // while no hint shows.
  select(
    getHotkeyManager().registrations,
    getVisible,
    subSlot(slot, 'hints-registered'),
  )
  return select(hints, getVisible, subSlot(slot, 'hints'))
}
