import {
  DestroyRef,
  InjectionToken,
  Injector,
  computed,
  effect,
  inject,
  runInInjectionContext,
  signal,
  untracked,
} from '@angular/core'
import {
  getHotkeyHintModeSetting,
  getHotkeyManager,
  publishAppHotkeysStore,
} from '@tanstack/hotkeys'
import {
  activateHotkeysProviderScope,
  createAppHotkeysStore,
  getHotkeysProviderScopeKey,
  mergeHotkeysProviderDefaults,
} from '@tanstack/hotkeys/adapter'
import type { Provider, Signal } from '@angular/core'
import type {
  AppHotkeys,
  AppHotkeysState,
  AppHotkeysStore,
  CustomHotkeys,
  HotkeyHintOptions,
  HotkeyPlatform,
  HotkeySetting,
  MaybeGetter,
} from '@tanstack/hotkeys'
import type {
  FormatDisplayDefaults,
  HotkeyRecorderDefaults,
  HotkeysProviderScopeProps,
} from '@tanstack/hotkeys/adapter'
import type { InjectHotkeyCommonOptions } from './injectHotkey'

export interface HotkeysProviderOptions {
  /**
   * The user's platform, for labels from `injectFormatForDisplay`, hotkeys,
   * recorders, and app hotkey checks such as conflicts. Detected when unset. On
   * a server, set it from the request with `detectPlatform(userAgent)`.
   */
  platform?: HotkeyPlatform
  /**
   * Whether labels from `injectFormatForDisplay` follow the user's keyboard
   * layout, so `[KeyQ]` reads `A` on a French AZERTY keyboard. The layout
   * loads from the browser after the first label renders. Only Chromium
   * browsers report one. Set `false` to never ask the browser for it.
   * Default: `true`.
   */
  keyboardLayout?: boolean
  /**
   * Defaults for every hotkey registered by `injectHotkey` and `injectHotkeys`.
   * `requireReset` applies to chords and `timeout` applies to sequences.
   */
  hotkey?: InjectHotkeyCommonOptions
  /** Defaults for every `injectHotkeyRecorder`. */
  hotkeyRecorder?: HotkeyRecorderDefaults
  /**
   * Defaults for every `injectHotkeyHint` and `injectHotkeyHints`, such as
   * `delay`. `platform` applies to `injectHotkeyHint`.
   */
  hotkeyHint?: HotkeyHintOptions
  /**
   * Defaults for every label from `injectFormatForDisplay`, such as
   * `useSymbols`, `keyLabels`, or `alternatesSeparator`. Options passed to
   * the formatter win.
   */
  formatForDisplay?: FormatDisplayDefaults
}

/** Options for `provideHotkeys`. */
export interface ProvideHotkeysOptions {
  /**
   * Merged with the parent provider's defaults. A getter runs in the
   * provider's injection context, so it can `inject(REQUEST)` to set
   * `platform` from the request during server rendering.
   */
  defaultOptions?: MaybeGetter<HotkeysProviderOptions>
  /**
   * See `HotkeysProviderScopeProps['scope']`. Getters, here and for
   * `exclusive`, `enabled`, `hotkeyHintMode`, and `suspendCharacterKeys`, run
   * in the provider's injection context, so they can `inject()` the component
   * that provides them and read its signals.
   */
  scope?: MaybeGetter<HotkeysProviderScopeProps['scope']>
  /** See `HotkeysProviderScopeProps['exclusive']`. */
  exclusive?: MaybeGetter<HotkeysProviderScopeProps['exclusive']>
  /** See `HotkeysProviderScopeProps['enabled']`. */
  enabled?: MaybeGetter<HotkeysProviderScopeProps['enabled']>
  /** See `HotkeysProviderScopeProps['hotkeyHintMode']`. */
  hotkeyHintMode?: MaybeGetter<HotkeysProviderScopeProps['hotkeyHintMode']>
  /** See `HotkeysProviderScopeProps['onHotkeyHintModeChange']`. */
  onHotkeyHintModeChange?: HotkeysProviderScopeProps['onHotkeyHintModeChange']
  /** See `HotkeysProviderScopeProps['suspendCharacterKeys']`. */
  suspendCharacterKeys?: MaybeGetter<
    HotkeysProviderScopeProps['suspendCharacterKeys']
  >
  /** See `HotkeysProviderScopeProps['onSuspendCharacterKeysChange']`. */
  onSuspendCharacterKeysChange?: HotkeysProviderScopeProps['onSuspendCharacterKeysChange']
  /**
   * Every app hotkey, from `defineAppHotkeys`. Listed by
   * `injectAppHotkeyList` whether or not they are registered.
   */
  appHotkeys?: AppHotkeys
  /**
   * The user's saved custom hotkeys. When the value changes, such as after
   * saved data loads or the user signs in, it replaces the current custom
   * hotkeys. `undefined` leaves them unchanged; `null` clears them. Unknown
   * ids and invalid entries are ignored.
   */
  customHotkeys?: MaybeGetter<CustomHotkeys | null | undefined>
  /** Called with the custom hotkeys after every change, ready to save. */
  onCustomHotkeysChange?: (customHotkeys: CustomHotkeys) => void
}

export interface HotkeysContextValue {
  /**
   * Merged with every ancestor provider's defaults, including `hotkey.scope`.
   * Reading it in a `computed` or `effect` tracks changes to the defaults.
   */
  readonly defaultOptions: HotkeysProviderOptions
  /** Whether this provider and every ancestor are enabled. */
  readonly enabled: Signal<boolean>
  readonly appHotkeysStore: AppHotkeysStore | null
  /** Tracks app hotkeys and custom hotkeys so signals and effects re-run. */
  readonly appHotkeysState: Signal<AppHotkeysState | null>
}

const NO_APP_HOTKEYS = signal<AppHotkeysState | null>(null).asReadonly()
const ROOT_CONTEXT: HotkeysContextValue = {
  defaultOptions: {},
  enabled: signal(true).asReadonly(),
  appHotkeysStore: null,
  appHotkeysState: NO_APP_HOTKEYS,
}

/** Token for the nearest hotkeys context. Use `injectHotkeysContext()` in an injection context. */
export const HOTKEYS_INJECTION_TOKEN = new InjectionToken<HotkeysContextValue>(
  'HOTKEYS_INJECTION_TOKEN',
  {
    providedIn: 'root',
    factory: () => ROOT_CONTEXT,
  },
)

/** Creates a provider's context. Runs in an injection context. */
function createHotkeysContext(
  options: ProvideHotkeysOptions,
): HotkeysContextValue {
  const injector = inject(Injector)
  const read = <T>(value: MaybeGetter<T>): T =>
    typeof value === 'function'
      ? runInInjectionContext(injector, value as () => T)
      : value
  const parent =
    inject(HOTKEYS_INJECTION_TOKEN, { skipSelf: true, optional: true }) ??
    ROOT_CONTEXT
  const destroyRef = inject(DestroyRef)
  const { appHotkeys, customHotkeys, onCustomHotkeysChange } = options

  let store: AppHotkeysStore | null = null
  let appHotkeysState = parent.appHotkeysState
  if (appHotkeys) {
    const owned = createAppHotkeysStore(appHotkeys, {
      customHotkeys: read(customHotkeys),
      onCustomHotkeysChange,
      // App hotkeys compare hotkeys, such as for conflicts, on this platform.
      platform:
        read(options.defaultOptions)?.platform ??
        parent.defaultOptions.platform,
    })
    store = owned
    const state = signal<AppHotkeysState | null>(store.store.state)
    const subscription = store.store.subscribe(() =>
      state.set(store!.store.state),
    )
    destroyRef.onDestroy(() => subscription.unsubscribe())
    // Publish the store so devtools can list declared hotkeys.
    if (typeof document !== 'undefined') {
      destroyRef.onDestroy(publishAppHotkeysStore(store))
    }
    appHotkeysState = state.asReadonly()
  }

  const enabled = computed(
    () => parent.enabled() && read(options.enabled) !== false,
  )
  const defaultOptions = computed(() =>
    mergeHotkeysProviderDefaults(
      parent.defaultOptions,
      read(options.defaultOptions),
      read(options.scope),
    ),
  )
  if (store) {
    const owned = store
    // Apply the platform and saved custom hotkeys whose value changes, such as
    // data that loads after the app starts. One call applies both together.
    effect(() => {
      const next =
        typeof customHotkeys === 'function' ? read(customHotkeys) : undefined
      const platform = defaultOptions().platform
      untracked(() => owned.setOptions({ customHotkeys: next, platform }))
    })
  }
  // Compared by value, so a new `exclusive` object does not reactivate the
  // scope and lose its precedence.
  const scopeKey = computed(() =>
    getHotkeysProviderScopeKey({
      scope: read(options.scope),
      exclusive: read(options.exclusive),
      active: enabled(),
      parent: parent.defaultOptions.hotkey?.scope,
    }),
  )

  // Activate the scope while this injector lives and the provider is enabled.
  if (typeof document !== 'undefined') {
    effect((onCleanup) => {
      const key = scopeKey()
      if (key) onCleanup(activateHotkeysProviderScope(key))
    })
    // Apply the app-wide settings while this injector lives, and report
    // changes from their setters. Angular creates the context when something
    // under the provider first injects it, so a provider nothing injects never
    // applies its values.
    holdSetting(
      getHotkeyHintModeSetting(),
      () => read(options.hotkeyHintMode),
      options.onHotkeyHintModeChange,
    )
    holdSetting(
      getHotkeyManager().characterKeySetting,
      () => read(options.suspendCharacterKeys),
      options.onSuspendCharacterKeysChange,
    )
  }

  return {
    get defaultOptions() {
      return defaultOptions()
    },
    enabled,
    appHotkeysStore: store ?? parent.appHotkeysStore,
    appHotkeysState,
  }
}

/**
 * Writes a provider option to an app-wide setting until the injector is
 * destroyed, and calls `onSet` after the setter changes it. An `undefined`
 * value writes nothing. Runs in an injection context.
 */
function holdSetting<T>(
  setting: HotkeySetting<T>,
  getValue: () => T | undefined,
  onSet: ((value: T) => void) | undefined,
): void {
  // Identifies this provider's write.
  const owner = {}
  const value = computed(getValue)
  effect(() => {
    const next = value()
    untracked(() => setting.hold(owner, next))
  })
  const destroyRef = inject(DestroyRef)
  if (onSet) destroyRef.onDestroy(setting.onSet(onSet))
  destroyRef.onDestroy(() => setting.hold(owner, undefined))
}

/**
 * Provides default options, app hotkeys, and the user's custom hotkeys to an
 * injector, such as the application or a component.
 *
 * Provide it in a component to create a hotkey scope. A nested provider
 * inherits app hotkeys and merges default options. With `scope`, hotkeys
 * injected in the component and its children fire only while it exists and is
 * enabled. An `exclusive` scope suspends other scopes except nested scopes
 * and those listed in `allow`. The scope activates when the first hotkey in
 * it is injected. Angular creates the provider lazily, so a component with no
 * hotkeys of its own calls `injectHotkeysContext()` to activate its scope.
 *
 * Put a scoped provider in a component's `providers`, not `Route.providers`.
 * By default, the router keeps a route's injector after navigation, so the
 * scope would stay active.
 *
 * @example
 * ```ts
 * bootstrapApplication(App, {
 *   providers: [
 *     provideHotkeys({
 *       appHotkeys,
 *       customHotkeys: JSON.parse(localStorage.getItem('hotkeys') ?? '{}'),
 *       onCustomHotkeysChange: (custom) =>
 *         localStorage.setItem('hotkeys', JSON.stringify(custom)),
 *     }),
 *   ],
 * })
 * ```
 *
 * @example
 * ```ts
 * @Component({
 *   selector: 'app-edit-dialog',
 *   providers: [provideHotkeys({ scope: 'edit-dialog', exclusive: true })],
 *   template: `...`,
 * })
 * export class EditDialog {
 *   constructor() {
 *     injectHotkey('Escape', () => this.close())
 *   }
 * }
 * ```
 *
 * @example
 * ```ts
 * // An overlay with no hotkeys that suspends the page's hotkeys.
 * @Component({
 *   selector: 'app-loading-overlay',
 *   providers: [provideHotkeys({ scope: 'loading', exclusive: true })],
 *   template: `...`,
 * })
 * export class LoadingOverlay {
 *   constructor() {
 *     injectHotkeysContext()
 *   }
 * }
 * ```
 *
 * @example
 * ```ts
 * // A scope that follows the providing component's input.
 * @Component({
 *   selector: 'app-folder',
 *   providers: [
 *     provideHotkeys({
 *       scope: () => inject(Folder).name(),
 *       enabled: () => inject(Folder).current(),
 *     }),
 *   ],
 *   template: `...`,
 * })
 * export class Folder {
 *   readonly name = input.required<string>()
 *   readonly current = input(false)
 * }
 * ```
 */
export function provideHotkeys(options: ProvideHotkeysOptions = {}): Provider {
  return {
    provide: HOTKEYS_INJECTION_TOKEN,
    useFactory: () => createHotkeysContext(options),
  }
}

/**
 * Returns the nearest provider's context. Injecting it activates that
 * provider's scope.
 */
export function injectHotkeysContext(): HotkeysContextValue {
  return inject(HOTKEYS_INJECTION_TOKEN)
}

/**
 * Returns the nearest provider's default options as they are when injected.
 * The value doesn't update when signal-driven defaults change. To follow
 * changes, keep `injectHotkeysContext()` and read its `defaultOptions` in a
 * `computed` or `effect`.
 */
export function injectDefaultHotkeysOptions(): HotkeysProviderOptions {
  return injectHotkeysContext().defaultOptions
}
