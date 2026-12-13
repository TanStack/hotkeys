import { getHotkeyManager } from '@tanstack/hotkeys'
import { SettingController } from './_setting'
import type { ReactiveControllerHost } from 'lit'

/**
 * Read or assign `.value` for whether document-level character key shortcuts
 * are suspended, for a user setting that turns off single-key shortcuts (WCAG
 * 2.1.4). The host updates when it changes. See
 * `HotkeyManager.setSuspendCharacterKeys`.
 *
 * @example
 * ```ts
 * class SingleKeyShortcuts extends LitElement {
 *   private suspended = new SuspendCharacterKeysController(this)
 *
 *   render() {
 *     return html`<button
 *       aria-pressed=${!this.suspended.value}
 *       @click=${() => (this.suspended.value = !this.suspended.value)}
 *     >
 *       Single-key shortcuts
 *     </button>`
 *   }
 * }
 * ```
 */
export class SuspendCharacterKeysController extends SettingController<boolean> {
  constructor(host: ReactiveControllerHost) {
    super(host, () => getHotkeyManager().characterKeySetting)
  }
}
