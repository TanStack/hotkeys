import { getHotkeyManager } from '@tanstack/hotkeys'
import { setSuspendCharacterKeys } from '@tanstack/hotkeys/adapter'
import { useSelector } from './_useSelector'
import type { HotkeySetting } from '@tanstack/hotkeys'

/**
 * Returns an accessor for whether document-level character key shortcuts are
 * suspended, and a function that suspends or resumes them, for a user setting
 * that turns off single-key shortcuts (WCAG 2.1.4). The setter also takes a
 * function that returns the next value from the current one. Works without a
 * provider. See `HotkeyManager.setSuspendCharacterKeys`.
 *
 * @example
 * ```tsx
 * const [suspended, setSuspended] = createSuspendCharacterKeys()
 * <input
 *   type="checkbox"
 *   checked={!suspended()}
 *   onChange={(event) => setSuspended(!event.currentTarget.checked)}
 * />
 * ```
 */
export function createSuspendCharacterKeys(): [
  suspended: () => boolean,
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
