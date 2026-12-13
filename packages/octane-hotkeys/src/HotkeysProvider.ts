import { getHotkeyManager, publishAppHotkeysStore } from '@tanstack/hotkeys'
import {
  activateHotkeysProviderScope,
  createAppHotkeysStore,
  getHotkeysProviderScopeKey,
  mergeHotkeysProviderDefaults,
} from '@tanstack/hotkeys/adapter'
import {
  createContext,
  createElement,
  useContext,
  useLayoutEffect,
  useRef,
} from 'octane'
import { subSlot } from './internal'
import type {
  AppHotkeys,
  AppHotkeysStore,
  CustomHotkeys,
  HotkeyPlatform,
} from '@tanstack/hotkeys'
import type {
  FormatDisplayDefaults,
  HotkeyRecorderDefaults,
  HotkeysContextValue,
  HotkeysProviderScopeProps,
} from '@tanstack/hotkeys/adapter'
import type { UseHotkeyCommonOptions } from './useHotkey'

export interface DefaultHotkeysOptions {
  /**
   * The user's platform, for labels from `useFormatForDisplay`, hotkeys,
   * recorders, and app hotkey checks such as conflicts. Defaults to detection.
   * When server rendering, set it from the request with
   * `detectPlatform(userAgent)`.
   */
  platform?: HotkeyPlatform
  /**
   * Whether labels from `useFormatForDisplay` follow the user's keyboard
   * layout, so `[KeyQ]` reads `A` on a French AZERTY keyboard. The layout
   * loads from the browser when the first label mounts. Only Chromium
   * browsers report one. Set `false` to never ask the browser for it.
   * Default: `true`.
   */
  keyboardLayout?: boolean
  /**
   * Defaults for every hotkey registered by `useHotkey` and `useHotkeys`.
   * `requireReset` applies to chords and `timeout` applies to sequences.
   */
  hotkey?: UseHotkeyCommonOptions
  /** Defaults for every `useHotkeyRecorder`. */
  hotkeyRecorder?: HotkeyRecorderDefaults
  /**
   * Defaults for every label from `useFormatForDisplay`, such as
   * `useSymbols`, `keyLabels`, or `alternatesSeparator`. Options passed to
   * the formatter win.
   */
  formatForDisplay?: FormatDisplayDefaults
}

const HotkeysContext =
  createContext<HotkeysContextValue<DefaultHotkeysOptions> | null>(null)

export type HotkeysProviderOptions = DefaultHotkeysOptions

export interface HotkeysProviderProps extends HotkeysProviderScopeProps {
  children?: unknown
  /** Merged with the parent provider's defaults. */
  defaultOptions?: HotkeysProviderOptions
  /**
   * Every app hotkey, from `defineAppHotkeys`. Listed by `useAppHotkeyList`
   * whether or not they are registered. It can start as `undefined` and arrive
   * later, such as from a lazy import.
   */
  appHotkeys?: AppHotkeys
  /**
   * The user's saved custom hotkeys. When the value changes, such as after
   * saved data loads or the user signs in, it replaces the current custom
   * hotkeys. `undefined` leaves them unchanged; `null` clears them. Unknown
   * ids and invalid entries are ignored.
   */
  customHotkeys?: CustomHotkeys | null
  /** Called with the custom hotkeys after every change, ready to save. */
  onCustomHotkeysChange?: (customHotkeys: CustomHotkeys) => void
}

/** Reads the nearest provider, or null outside a provider. */
export function useHotkeysContext(): HotkeysContextValue<DefaultHotkeysOptions> | null {
  return useContext(HotkeysContext)
}

/** Reads the nearest provider's defaults, or an empty object. */
export function useDefaultHotkeysOptions(): DefaultHotkeysOptions {
  return useContext(HotkeysContext)?.defaultOptions ?? {}
}

/**
 * Sets defaults, app hotkeys, and custom hotkeys for descendant components.
 *
 * Nest providers to create hotkey scopes. A nested provider inherits app
 * hotkeys and merges default options. With `scope`, its hotkeys fire only
 * while it is mounted and enabled. An `exclusive` scope suspends other scopes
 * except nested scopes and those listed in `allow`. Give stacked dialogs
 * distinct scope names.
 */
export function HotkeysProvider({
  children,
  defaultOptions,
  appHotkeys,
  customHotkeys,
  onCustomHotkeysChange,
  scope,
  exclusive,
  enabled = true,
  suspendCharacterKeys = false,
}: HotkeysProviderProps) {
  const parent = useContext(HotkeysContext)
  const callbackRef = useRef(
    onCustomHotkeysChange,
    subSlot(undefined, 'provider-callback'),
  )
  callbackRef.current = onCustomHotkeysChange
  // App hotkeys compare hotkeys, such as for conflicts, on this platform.
  const platform = defaultOptions?.platform ?? parent?.defaultOptions.platform
  const storeRef = useRef<AppHotkeysStore | null | undefined>(
    undefined,
    subSlot(undefined, 'provider-store'),
  )
  storeRef.current ??= appHotkeys
    ? createAppHotkeysStore(appHotkeys, {
        customHotkeys,
        onCustomHotkeysChange: (custom) => callbackRef.current?.(custom),
        platform,
      })
    : null
  const store = storeRef.current
  useLayoutEffect(
    () => {
      if (appHotkeys) store?.setAppHotkeys(appHotkeys)
    },
    [store, appHotkeys],
    subSlot(undefined, 'provider-declarations'),
  )
  // Apply the platform and saved custom hotkeys whose value changes, such as
  // data that loads after the first render.
  useLayoutEffect(
    () => {
      store?.setOptions({ customHotkeys, platform })
    },
    [store, customHotkeys, platform],
    subSlot(undefined, 'provider-custom-hotkeys'),
  )
  // Publish the store so devtools can list declared hotkeys.
  useLayoutEffect(
    () => (store ? publishAppHotkeysStore(store) : undefined),
    [store],
    subSlot(undefined, 'provider-publish'),
  )
  const active = (parent?.enabled ?? true) && enabled
  // Compared by value, so an inline `exclusive` object does not reactivate
  // the scope, and lose its precedence, on every render.
  const scopeKey = getHotkeysProviderScopeKey({
    scope,
    exclusive,
    active,
    parent: parent?.defaultOptions.hotkey?.scope,
  })
  // Activate this provider's scope while mounted and enabled.
  useLayoutEffect(
    () => (scopeKey ? activateHotkeysProviderScope(scopeKey) : undefined),
    [scopeKey],
    subSlot(undefined, 'provider-scope'),
  )
  // Suspend character key shortcuts while mounted, as the user's setting asks.
  useLayoutEffect(
    () =>
      suspendCharacterKeys
        ? getHotkeyManager().suspendCharacterKeys()
        : undefined,
    [suspendCharacterKeys],
    subSlot(undefined, 'provider-character-keys'),
  )
  return createElement(HotkeysContext, {
    value: {
      defaultOptions: mergeHotkeysProviderDefaults(
        parent?.defaultOptions,
        defaultOptions,
        scope,
      ),
      appHotkeysStore: store ?? parent?.appHotkeysStore ?? null,
      enabled: active,
    },
    children,
  })
}
