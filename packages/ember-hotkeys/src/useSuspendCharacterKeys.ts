import { getHotkeyManager } from '@tanstack/hotkeys'
import { selectSetting } from './utils'
import type { EmberHotkeySetting } from './types'

/**
 * Read or assign `.value` for whether document-level character key shortcuts
 * are suspended, for a user setting that turns off single-key shortcuts (WCAG
 * 2.1.4). Pass the component as owner for cleanup. The value stays set after
 * the component is destroyed. See `HotkeyManager.setSuspendCharacterKeys`.
 *
 * @example
 * ```ts
 * export default class SingleKeyShortcuts extends Component {
 *   suspended = useSuspendCharacterKeys(this)
 *   toggle = () => {
 *     this.suspended.value = !this.suspended.value
 *   }
 *
 *   <template>
 *     <label>
 *       <input
 *         type="checkbox"
 *         checked={{this.suspended.value}}
 *         {{on "change" this.toggle}}
 *       />
 *       Turn off single-key shortcuts
 *     </label>
 *   </template>
 * }
 * ```
 */
export function useSuspendCharacterKeys(
  owner: object,
): EmberHotkeySetting<boolean> {
  return selectSetting(owner, getHotkeyManager().characterKeySetting)
}
