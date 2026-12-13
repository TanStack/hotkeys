'use client'

import { getHotkeyHintStore, getHotkeyManager } from '@tanstack/hotkeys'
import {
  definedOptions,
  getVisibleHotkeyHints,
} from '@tanstack/hotkeys/adapter'
import { useDefaultHotkeysOptions } from './HotkeysProvider'
import { useSelector } from './_useSelector'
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
 * function NextKeys() {
 *   const hints = useHotkeyHints()
 *   const formatForDisplay = useFormatForDisplay()
 *
 *   return (
 *     <ul>
 *       {hints.map((hint) => (
 *         <li key={hint.id}>
 *           {formatForDisplay(hint.hotkey)}: {hint.options.meta?.name}
 *         </li>
 *       ))}
 *     </ul>
 *   )
 * }
 * ```
 */
export function useHotkeyHints(
  options?: Omit<HotkeyHintOptions, 'platform'>,
): Array<HotkeyRegistrationView> {
  const merged = definedOptions<HotkeyHintOptions>(
    useDefaultHotkeysOptions().hotkeyHint,
    options,
  )
  const hints = getHotkeyHintStore(merged.delay)
  const getVisible = () => getVisibleHotkeyHints(hints.get(), merged)
  // Read again when either store changes. The result is the same empty array
  // while no hint shows.
  useSelector(getHotkeyManager().registrations, getVisible)
  return useSelector(hints, getVisible)
}
