import {
  createHotkeyBindings,
  prepareHotkeyDefinitions,
  resolveMaybeGetter,
} from '@tanstack/hotkeys/adapter'
import { getAppHotkeysStore, subscribeAppHotkeys } from './_app-hotkeys'
import { isServer } from './_server'
import type {
  AppHotkey,
  HotkeyCallback,
  HotkeyCallbackContext,
  IfTypeParameter,
  KnownHotkey,
  MaybeGetter,
  RegisterableHotkey,
  Target,
} from '@tanstack/hotkeys'
import type {
  AdapterAppHotkeyOptions,
  AdapterCallbackContextFor,
  AdapterChordOptions,
  AdapterCommonOptions,
  AdapterHotkeyInput,
  AdapterHotkeyOptions,
  AdapterOptionsFor,
  AdapterSequenceOptions,
} from '@tanstack/hotkeys/adapter'
import type { ReactiveController, ReactiveControllerHost } from 'lit'

/**
 * The element to listen on. A `null` or `undefined` target skips registration
 * until it is set. Omit `target` for the document.
 */
export type HotkeyControllerTarget = Target | null

/** Options shared by chords and sequences. */
export type HotkeyControllerOptions =
  AdapterHotkeyOptions<HotkeyControllerTarget>

/** Options for a chord such as `'Mod+S'`. */
export type HotkeyControllerChordOptions =
  AdapterChordOptions<HotkeyControllerTarget>

/** Options for a sequence such as `['G', 'G']`. */
export type HotkeyControllerSequenceOptions =
  AdapterSequenceOptions<HotkeyControllerTarget>

/** Options for every kind; each applies to the kinds that support it. */
export type HotkeyControllerCommonOptions =
  AdapterCommonOptions<HotkeyControllerTarget>

/** The options type for a hotkey: chord options for chords, sequence options for sequences. */
export type HotkeyControllerOptionsFor<T> = AdapterOptionsFor<
  T,
  HotkeyControllerTarget
>

/** Call-site options for an app hotkey, typed by its declared default kind. */
export type AppHotkeyControllerOptions<T extends AppHotkey = AppHotkey> =
  AdapterAppHotkeyOptions<T, HotkeyControllerTarget>

/**
 * A Lit ReactiveController that registers a hotkey when the host element is
 * connected and unregisters it when the host is disconnected. The hotkey can
 * be a chord such as `'Mod+S'`, a sequence such as `['G', 'G']`, or an app
 * hotkey from `defineAppHotkeys`, which uses its custom hotkey from
 * `provideAppHotkeys`.
 *
 * Chords accept `requireReset`; sequences accept `timeout`. Pass a getter for
 * the hotkey or options to re-read them after each host update.
 *
 * Bind the intended character, such as `?` for Help. Use physical codes only
 * for fixed key positions.
 *
 * @example
 * ```ts
 * class MyElement extends LitElement {
 *   private save = new HotkeyController(this, 'Mod+S', () => this.doSave())
 *   private top = new HotkeyController(this, ['G', 'G'], () => this.scrollToTop())
 * }
 * ```
 */
export class HotkeyController<
  const T extends AdapterHotkeyInput = AdapterHotkeyInput,
> implements ReactiveController {
  private _bindings = createHotkeyBindings()
  private _connected = false
  private _boundCallback: HotkeyCallback
  private _unsubscribe: (() => void) | undefined

  /**
   * @param host - The Lit component that owns this controller. The controller adds itself to it.
   * @param hotkey - The chord, sequence, or app hotkey to register, or a getter. A getter is read on connection and after host updates. `undefined`, `null`, or `''` registers nothing, for an optional shortcut.
   * @param callback - Called with the host as `this`.
   * @param options - Options or a getter. Property getters are read on connection and after host updates.
   */
  constructor(
    host: ReactiveControllerHost,
    hotkey: IfTypeParameter<
      T,
      MaybeGetter<T | null | undefined>,
      KnownHotkey<T, MaybeGetter<T | null | undefined>>
    >,
    callback: HotkeyCallback<
      IfTypeParameter<T, HotkeyCallbackContext, AdapterCallbackContextFor<T>>
    >,
    options?: IfTypeParameter<
      T,
      MaybeGetter<HotkeyControllerOptions>,
      MaybeGetter<
        [T] extends [AppHotkey]
          ? AppHotkeyControllerOptions<Extract<T, AppHotkey>>
          : HotkeyControllerOptionsFor<T>
      >
    >,
  )
  constructor(
    private _host: ReactiveControllerHost,
    private _hotkey: MaybeGetter<
      RegisterableHotkey | AppHotkey | null | undefined
    >,
    callback: HotkeyCallback,
    private _options: MaybeGetter<HotkeyControllerCommonOptions> = {},
  ) {
    this._boundCallback = callback.bind(this._host)
    this._host.addController(this)
  }

  /** Registers when connected and a target is available. */
  public hostConnected(): void {
    // Server rendering registers nothing. Adding the controller again while
    // connected calls this twice, so skip the second call.
    if (this._connected || isServer()) return
    this._connected = true
    this._unsubscribe = subscribeAppHotkeys(() => this._sync())
    this._sync()
  }

  /** Refreshes options after rendering, when scoped targets are available. */
  public hostUpdated(): void {
    if (this._connected) this._sync()
  }

  private _sync(): void {
    const options = resolveMaybeGetter(this._options)
    this._bindings.update(
      prepareHotkeyDefinitions<HotkeyControllerTarget>(
        [
          {
            hotkey: resolveMaybeGetter(this._hotkey),
            callback: this._boundCallback,
            options,
          } as never,
        ],
        {
          appHotkeysStore: getAppHotkeysStore(),
          // An unset target skips registration until the element exists.
          resolveTarget: (target) => target,
        },
      ),
    )
  }

  /** Releases registrations when the host disconnects. */
  public hostDisconnected(): void {
    this._connected = false
    this._unsubscribe?.()
    this._unsubscribe = undefined
    this._bindings.destroy()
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
