import { getHotkeyManager } from '@tanstack/hotkeys'
import { getHotkeyRegistrationViews } from '@tanstack/hotkeys/adapter'
import { isServer } from './_server'
import type { HotkeyRegistrationView } from '@tanstack/hotkeys'
import type { ReactiveController, ReactiveControllerHost } from 'lit'

/**
 * Read `.hotkeys` for mounted registrations. The host updates when they
 * change. Check `status` for disabled or suspended shortcuts. Use
 * `AppHotkeysController.list` to include actions on unmounted pages.
 * Changing the result of a core `enabled` getter alone does not notify subscribers.
 *
 * @example
 * ```ts
 * class ShortcutPalette extends LitElement {
 *   private registrations = new HotkeyRegistrationsController(this)
 *   private formatForDisplay = new FormatForDisplayController(this)
 *
 *   render() {
 *     return html`<ul>
 *       ${this.registrations.hotkeys.map(
 *         (reg) => html`<li>${reg.options.meta?.name}: ${this.formatForDisplay.format(reg.hotkey)}</li>`,
 *       )}
 *     </ul>`
 *   }
 * }
 * ```
 */
export class HotkeyRegistrationsController implements ReactiveController {
  private _unsubscribe: (() => void) | undefined
  private _hotkeys: Array<HotkeyRegistrationView> = []

  /** Every registration, chords and sequences (public view, no callbacks). */
  public get hotkeys(): Array<HotkeyRegistrationView> {
    return this._hotkeys
  }

  constructor(private _host: ReactiveControllerHost) {
    this._host.addController(this)
  }

  public hostConnected(): void {
    // Adding the controller again while connected calls this twice.
    if (this._unsubscribe) return
    const manager = getHotkeyManager()
    const read = () => getHotkeyRegistrationViews(manager.registrations.state)
    this._hotkeys = read()
    // Registrations may have changed while the host was disconnected.
    this._host.requestUpdate()
    if (isServer()) return
    const subscription = manager.registrations.subscribe(() => {
      this._hotkeys = read()
      this._host.requestUpdate()
    })
    this._unsubscribe = () => subscription.unsubscribe()
  }

  public hostDisconnected(): void {
    this._unsubscribe?.()
    this._unsubscribe = undefined
    this._hotkeys = []
  }

  /**
   * Releases the controller now and removes it from its host. Use it to
   * remove a controller early: Lit's `removeController` alone leaves it active.
   */
  public dispose(): void {
    this.hostDisconnected()
    this._host.removeController(this)
  }
}
