import { getHotkeyHintStore, getHotkeyManager } from '@tanstack/hotkeys'
import {
  getVisibleHotkeyHints,
  resolveMaybeGetter,
} from '@tanstack/hotkeys/adapter'
import { isServer } from './_server'
import type {
  HotkeyHintOptions,
  HotkeyRegistrationView,
  MaybeGetter,
} from '@tanstack/hotkeys'
import type { ReactiveController, ReactiveControllerHost } from 'lit'

/**
 * Read `.hotkeys` for the registrations whose hints show right now, app
 * hotkeys and one-off hotkeys alike, such as to list what the user can press
 * next. It follows the rules of `HotkeyHintController` and the hint mode.
 * Alternates are left out, so each action appears once. A sequence's
 * `matchedStepCount` is the number of steps already pressed. `delay` is read
 * when the host connects.
 *
 * @example
 * ```ts
 * class NextKeys extends LitElement {
 *   private hints = new HotkeyHintsController(this)
 *   private formatForDisplay = new FormatForDisplayController(this)
 *
 *   render() {
 *     return html`<ul>
 *       ${this.hints.hotkeys.map(
 *         (hint) => html`<li>${this.formatForDisplay.format(hint.hotkey)}: ${hint.options.meta?.name}</li>`,
 *       )}
 *     </ul>`
 *   }
 * }
 * ```
 */
export class HotkeyHintsController implements ReactiveController {
  private _unsubscribe: (() => void) | undefined
  private _hotkeys: Array<HotkeyRegistrationView> = []
  private _store = getHotkeyHintStore()

  /** The registrations whose hints show (public view, no callbacks). */
  public get hotkeys(): Array<HotkeyRegistrationView> {
    return this._hotkeys
  }

  constructor(
    private _host: ReactiveControllerHost,
    private _options: MaybeGetter<Omit<HotkeyHintOptions, 'platform'>> = {},
  ) {
    this._host.addController(this)
  }

  /**
   * Subscribes on connection, then updates the host when the hints change.
   * Connecting requests an update too, since hints may have changed while
   * disconnected.
   */
  public hostConnected(): void {
    // Adding the controller again while connected calls this twice.
    if (this._unsubscribe) return
    this._store = getHotkeyHintStore(resolveMaybeGetter(this._options).delay)
    this._update()
    this._host.requestUpdate()
    if (isServer()) return
    const refresh = () => {
      if (this._update()) this._host.requestUpdate()
    }
    const hints = this._store.subscribe(refresh)
    const registrations = getHotkeyManager().registrations.subscribe(refresh)
    this._unsubscribe = () => {
      hints.unsubscribe()
      registrations.unsubscribe()
    }
  }

  /** Reads the options again when host properties trigger an update. */
  public hostUpdate(): void {
    this._update()
  }

  /** Releases the subscriptions and clears the hints while disconnected. */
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

  /** Reads the hints and reports whether the host needs another render. */
  private _update(): boolean {
    // The same empty array while no hint shows, so it updates nothing.
    const next = getVisibleHotkeyHints(
      this._store.state,
      resolveMaybeGetter(this._options),
    )
    const changed = next !== this._hotkeys
    this._hotkeys = next
    return changed
  }
}
