import { getHotkeyHintModeSetting } from '@tanstack/hotkeys'
import { SettingController } from './_setting'
import type { HotkeyHintMode } from '@tanstack/hotkeys'
import type { ReactiveControllerHost } from 'lit'

/**
 * Read or assign `.value` for when hints show, for every hint in the app:
 * `'off'`, `'matching'` (the default), `'active'`, or `'all'`. See
 * `HotkeyHintMode`. The host updates when it changes.
 *
 * @example
 * ```ts
 * class ShowAllHints extends LitElement {
 *   private hintMode = new HotkeyHintModeController(this)
 *
 *   render() {
 *     return html`<button @click=${() => (this.hintMode.value = 'all')}>
 *       Show every shortcut
 *     </button>`
 *   }
 * }
 * ```
 */
export class HotkeyHintModeController extends SettingController<HotkeyHintMode> {
  constructor(host: ReactiveControllerHost) {
    super(host, getHotkeyHintModeSetting)
  }
}
