import { isServer } from './_server'
import type { HotkeySetting } from '@tanstack/hotkeys'
import type { ReactiveController, ReactiveControllerHost } from 'lit'

/** Reads and sets an app-wide setting through `.value`. */
export class SettingController<T> implements ReactiveController {
  private _unsubscribe: (() => void) | undefined

  constructor(
    private _host: ReactiveControllerHost,
    private _getSetting: () => HotkeySetting<T>,
  ) {
    this._host.addController(this)
  }

  /** The current value. Assign it to change the setting for the whole app. */
  public get value(): T {
    return this._getSetting().store.state
  }

  public set value(next: T) {
    this._getSetting().set(() => next)
  }

  /**
   * Subscribes to the setting and updates the host when it changes.
   * Connecting requests an update too, since it may have changed while
   * disconnected.
   */
  public hostConnected(): void {
    // Adding the controller again while connected calls this twice.
    if (this._unsubscribe) return
    this._host.requestUpdate()
    if (isServer()) return
    const subscription = this._getSetting().store.subscribe(() =>
      this._host.requestUpdate(),
    )
    this._unsubscribe = () => subscription.unsubscribe()
  }

  /** Unsubscribes from the setting. The value stays set. */
  public hostDisconnected(): void {
    this._unsubscribe?.()
    this._unsubscribe = undefined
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
