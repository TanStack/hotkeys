import { getHotkeyHintModeSetting, setHotkeyHintMode } from '@tanstack/hotkeys'
import { useSelector } from './_useSelector'
import type { HotkeyHintMode, HotkeySetting } from '@tanstack/hotkeys'

/**
 * Returns an accessor for when hints show, for every hint in the app, and a
 * function that sets it: `'off'`, `'matching'` (the default), `'active'`, or
 * `'all'`. See `HotkeyHintMode`. The setter also takes a function that returns
 * the next mode from the current one. Works without a provider.
 *
 * @example
 * ```tsx
 * const [hintMode, setHintMode] = createHotkeyHintMode()
 * <input
 *   type="checkbox"
 *   checked={hintMode() === 'all'}
 *   onChange={(event) =>
 *     setHintMode(event.currentTarget.checked ? 'all' : 'matching')
 *   }
 * />
 * ```
 */
export function createHotkeyHintMode(): [
  mode: () => HotkeyHintMode,
  setMode: HotkeySetting<HotkeyHintMode>['set'],
] {
  return [
    useSelector(getHotkeyHintModeSetting().store, (mode) => mode),
    setHotkeyHintMode,
  ]
}
