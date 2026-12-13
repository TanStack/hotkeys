import { getHotkeyManager } from '@tanstack/hotkeys'
import { setSuspendCharacterKeys } from '@tanstack/hotkeys/adapter'
import { select, subSlot } from './internal'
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
 * function SingleKeyShortcuts() @{
 *   const [suspended, setSuspended] = useSuspendCharacterKeys()
 *
 *   <input
 *     type="checkbox"
 *     checked={!suspended}
 *     onChange={(event) => setSuspended(!event.currentTarget.checked)}
 *   />
 * }
 * ```
 */
export function useSuspendCharacterKeys(): [
  suspended: boolean,
  setSuspended: HotkeySetting<boolean>['set'],
]
export function useSuspendCharacterKeys(
  slot?: symbol,
): [suspended: boolean, setSuspended: HotkeySetting<boolean>['set']] {
  return [
    select(
      getHotkeyManager().characterKeySetting.store,
      (suspended) => suspended,
      subSlot(slot, 'suspend-character-keys'),
    ),
    setSuspendCharacterKeys,
  ]
}
