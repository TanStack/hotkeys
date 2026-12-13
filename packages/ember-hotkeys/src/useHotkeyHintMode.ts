import { getHotkeyHintModeSetting } from '@tanstack/hotkeys'
import { selectSetting } from './utils'
import type { HotkeyHintMode } from '@tanstack/hotkeys'
import type { EmberHotkeySetting } from './types'

/**
 * Read or assign `.value` for when hints show, for every hint in the app:
 * `'off'`, `'matching'` (the default), `'active'`, or `'all'`. See
 * `HotkeyHintMode`. Pass the component as owner for cleanup. The mode stays
 * set after the component is destroyed.
 *
 * @example
 * ```ts
 * export default class ShowAllHints extends Component {
 *   hintMode = useHotkeyHintMode(this)
 *   showAll = () => {
 *     this.hintMode.value = 'all'
 *   }
 *
 *   <template>
 *     <button type="button" {{on "click" this.showAll}}>
 *       Show every shortcut
 *     </button>
 *   </template>
 * }
 * ```
 */
export function useHotkeyHintMode(
  owner: object,
): EmberHotkeySetting<HotkeyHintMode> {
  return selectSetting(owner, getHotkeyHintModeSetting())
}
