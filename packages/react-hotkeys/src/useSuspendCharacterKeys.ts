'use client'

import { getHotkeyManager } from '@tanstack/hotkeys'
import { setSuspendCharacterKeys } from '@tanstack/hotkeys/adapter'
import { useSelector } from './_useSelector'
import type { HotkeySetting } from '@tanstack/hotkeys'

/**
 * Returns whether document-level character key shortcuts are suspended, and a
 * function that suspends or resumes them, for a user setting that turns off
 * single-key shortcuts (WCAG 2.1.4). The setter also takes a function that
 * returns the next value from the current one, and keeps its identity between
 * renders. Works without a provider. See `HotkeyManager.setSuspendCharacterKeys`.
 *
 * @example
 * ```tsx
 * function SingleKeyShortcuts() {
 *   const [suspended, setSuspended] = useSuspendCharacterKeys()
 *
 *   return (
 *     <input
 *       type="checkbox"
 *       checked={!suspended}
 *       onChange={(event) => setSuspended(!event.currentTarget.checked)}
 *     />
 *   )
 * }
 * ```
 */
export function useSuspendCharacterKeys(): [
  suspended: boolean,
  setSuspended: HotkeySetting<boolean>['set'],
] {
  return [
    useSelector(
      getHotkeyManager().characterKeySetting.store,
      (suspended) => suspended,
    ),
    setSuspendCharacterKeys,
  ]
}
