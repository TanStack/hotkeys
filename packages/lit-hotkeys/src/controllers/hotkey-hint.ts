import { getHotkeyHintStore, getHotkeyManager } from '@tanstack/hotkeys'
import {
  isHotkeyHintVisible,
  resolveMaybeGetter,
} from '@tanstack/hotkeys/adapter'
import { getAppHotkeysStore, subscribeAppHotkeys } from './_app-hotkeys'
import { isServer } from './_server'
import type {
  AppHotkey,
  HotkeyHintOptions,
  IfTypeParameter,
  KnownHotkey,
  MaybeGetter,
  RegisterableHotkey,
} from '@tanstack/hotkeys'
import type { AdapterHotkeyInput } from '@tanstack/hotkeys/adapter'
import type { ReactiveController, ReactiveControllerHost } from 'lit'

/**
 * Read `.value` for whether this shortcut's hint shows. By default it shows
 * while the user holds one of its modifiers, or after they start its sequence
 * until the sequence's `timeout` ends, and only while the hotkey can fire.
 * `delay` (default `250`) is how long it waits first, so a shortcut the user
 * already knows shows none. The hint mode, from `HotkeyHintModeController`,
 * can show hints at all times or never.
 *
 * Register the shortcut separately. Pass getters for changing host
 * properties. `delay` is read when the host connects. An empty or missing
 * hotkey hides the hint.
 *
 * @example
 * ```ts
 * class SaveButton extends LitElement {
 *   private hint = new HotkeyHintController(this, 'Mod+S')
 *   private hintAtOnce = new HotkeyHintController(this, 'Mod+S', { delay: 0 })
 * }
 * ```
 */
export class HotkeyHintController<
  const T extends AdapterHotkeyInput = AdapterHotkeyInput,
> implements ReactiveController {
  private unsubscribe?: () => void
  private visible = false
  private hints = getHotkeyHintStore()

  /** Attaches to the host; getter arguments can read changing reactive properties. */
  constructor(
    host: ReactiveControllerHost,
    hotkey: IfTypeParameter<
      T,
      MaybeGetter<T | null | undefined>,
      KnownHotkey<T, MaybeGetter<T | null | undefined>>
    >,
    options?: MaybeGetter<HotkeyHintOptions>,
  )
  constructor(
    private host: ReactiveControllerHost,
    private hotkey: MaybeGetter<
      RegisterableHotkey | AppHotkey | null | undefined
    >,
    private options: MaybeGetter<HotkeyHintOptions> = {},
  ) {
    host.addController(this)
  }

  /**
   * Current visibility. Outside the `'all'` mode, true only while the hotkey
   * can fire: some registration of it is enabled, in an active scope, and has
   * focus inside its `target`.
   */
  get value(): boolean {
    return this.visible
  }

  /**
   * Subscribes on connection, then requests renders only when hint visibility
   * changes. Reconnecting always requests one, since the hint may have changed
   * while disconnected.
   */
  hostConnected(): void {
    // Adding the controller again while connected calls this twice.
    if (this.unsubscribe) return
    this.hints = getHotkeyHintStore(resolveMaybeGetter(this.options).delay)
    this.update()
    this.host.requestUpdate()
    if (isServer()) return
    const refresh = () => {
      if (this.update()) this.host.requestUpdate()
    }
    const subscription = this.hints.subscribe(refresh)
    const registrations = getHotkeyManager().registrations.subscribe(refresh)
    const unsubscribeAppHotkeys = subscribeAppHotkeys(refresh)
    this.unsubscribe = () => {
      subscription.unsubscribe()
      registrations.unsubscribe()
      unsubscribeAppHotkeys()
    }
  }

  /** Re-evaluates getter arguments when host properties trigger an update. */
  hostUpdate(): void {
    this.update()
  }

  /** Releases the subscription and clears cached visibility while disconnected. */
  hostDisconnected(): void {
    this.unsubscribe?.()
    this.unsubscribe = undefined
    this.visible = false
  }

  /**
   * Releases the controller now and removes it from its host. Use it to
   * remove a controller early: Lit's `removeController` alone leaves it active.
   */
  dispose(): void {
    this.hostDisconnected()
    this.host.removeController(this)
  }

  /** Recomputes visibility and reports whether the host needs another render. */
  private update(): boolean {
    // App hotkeys use their effective hotkey.
    const next = isHotkeyHintVisible(
      resolveMaybeGetter(this.hotkey),
      this.hints.state,
      resolveMaybeGetter(this.options),
      getAppHotkeysStore(),
    )
    const changed = next !== this.visible
    this.visible = next
    return changed
  }
}
