import { getHotkeyHintModeSetting, setHotkeyHintMode } from '@tanstack/hotkeys'
import { select, subSlot } from './internal'
import type { HotkeyHintMode, HotkeySetting } from '@tanstack/hotkeys'

/**
 * Returns when hints show, for every hint in the app, and a function that sets
 * it: `'off'`, `'matching'` (the default), `'active'`, or `'all'`. See
 * `HotkeyHintMode`. The setter also takes a function that returns the next
 * mode from the current one, and keeps its identity between renders. Works
 * without a provider.
 *
 * @example
 * ```tsx
 * function ShowAllHints() @{
 *   const [hintMode, setHintMode] = useHotkeyHintMode()
 *
 *   <input
 *     type="checkbox"
 *     checked={hintMode === 'all'}
 *     onChange={(event) =>
 *       setHintMode(event.currentTarget.checked ? 'all' : 'matching')
 *     }
 *   />
 * }
 * ```
 */
export function useHotkeyHintMode(): [
  mode: HotkeyHintMode,
  setMode: HotkeySetting<HotkeyHintMode>['set'],
]
export function useHotkeyHintMode(
  slot?: symbol,
): [mode: HotkeyHintMode, setMode: HotkeySetting<HotkeyHintMode>['set']] {
  return [
    select(
      getHotkeyHintModeSetting().store,
      (mode) => mode,
      subSlot(slot, 'hint-mode'),
    ),
    setHotkeyHintMode,
  ]
}
