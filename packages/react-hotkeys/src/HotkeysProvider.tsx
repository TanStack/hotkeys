'use client'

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
import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
} from 'react'
import { useIsomorphicLayoutEffect } from './_useIsomorphicLayoutEffect'
import { useProviderSetting } from './_useProviderSetting'
import type {
  AppHotkeys,
  AppHotkeysStore,
  CustomHotkeys,
  HotkeyHintOptions,
  HotkeyPlatform,
} from '@tanstack/hotkeys'
import type {
  FormatDisplayDefaults,
  HotkeyRecorderDefaults,
  HotkeysProviderScopeProps,
  HotkeysContextValue as SharedHotkeysContextValue,
} from '@tanstack/hotkeys/adapter'
import type { ReactElement, ReactNode } from 'react'
import type { UseHotkeyCommonOptions } from './useHotkey'

export interface HotkeysProviderOptions {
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
   * Defaults for every `useHotkeyHint` and `useHotkeyHints`, such as `delay`.
   * `platform` applies to `useHotkeyHint`.
   */
  hotkeyHint?: HotkeyHintOptions
  /**
   * Defaults for every label from `useFormatForDisplay`, such as
   * `useSymbols`, `keyLabels`, or `alternatesSeparator`. Options passed to
   * the formatter win.
   */
  formatForDisplay?: FormatDisplayDefaults
}

type HotkeysContextValue = SharedHotkeysContextValue<HotkeysProviderOptions>

const HotkeysContext = createContext<HotkeysContextValue | null>(null)

export interface HotkeysProviderProps<
  T extends AppHotkeys = AppHotkeys,
> extends HotkeysProviderScopeProps {
  children: ReactNode
  /**
   * Every app hotkey, from `defineAppHotkeys`. Listed by `useAppHotkeyList`
   * whether or not their components have mounted. It can start as `undefined`
   * and arrive later, such as from a lazy import.
   */
  appHotkeys?: T
  /**
   * The user's saved custom hotkeys. When the value changes, such as after
   * saved data loads or the user signs in, it replaces the current custom
   * hotkeys. `undefined` leaves them unchanged; `null` clears them. Unknown
   * ids and invalid entries are ignored.
   */
  customHotkeys?: CustomHotkeys<T> | null
  /** Called with the custom hotkeys after every change, ready to save. */
  onCustomHotkeysChange?: (customHotkeys: CustomHotkeys<T>) => void
  /** Merged with the parent provider's defaults. */
  defaultOptions?: HotkeysProviderOptions
}

const DEFAULT_OPTIONS: HotkeysProviderOptions = {}
const NO_PARENT: HotkeysContextValue = {
  appHotkeysStore: null,
  defaultOptions: DEFAULT_OPTIONS,
  enabled: true,
}

/**
 * Provides default options, app hotkeys, and the user's custom hotkeys.
 *
 * Nest providers to create hotkey scopes. A nested provider inherits app
 * hotkeys and merges default options. Use a named scope to control a group
 * of shortcuts together. Register them in descendants of the provider,
 * including children rendered through a portal.
 *
 * Providers with the same scope name share activation. Give stacked dialogs
 * distinct names (for example, with React's `useId`). An `exclusive` scope
 * suspends other scopes except its nested scopes and any names in `allow`.
 * Set `enabled={false}` to deactivate a mounted scope and its nested scopes.
 *
 * @example
 * ```tsx
 * <HotkeysProvider
 *   appHotkeys={appHotkeys}
 *   customHotkeys={JSON.parse(localStorage.getItem('hotkeys') ?? '{}')}
 *   onCustomHotkeysChange={(custom) =>
 *     localStorage.setItem('hotkeys', JSON.stringify(custom))
 *   }
 * >
 *   <App />
 * </HotkeysProvider>
 * ```
 *
 * @example
 * ```tsx
 * function EditDialog() {
 *   return (
 *     <HotkeysProvider scope="edit-dialog" exclusive={{ allow: ['global'] }}>
 *       <DialogBody />
 *     </HotkeysProvider>
 *   )
 * }
 * ```
 */
export function HotkeysProvider<T extends AppHotkeys = AppHotkeys>({
  children,
  appHotkeys,
  customHotkeys,
  onCustomHotkeysChange,
  defaultOptions = DEFAULT_OPTIONS,
  scope,
  exclusive = false,
  enabled = true,
  hotkeyHintMode,
  onHotkeyHintModeChange,
  suspendCharacterKeys,
  onSuspendCharacterKeysChange,
}: HotkeysProviderProps<T>): ReactElement {
  // eslint-disable-next-line @eslint-react/no-use-context -- React 19+ only; we support React >=18
  const parent = useContext(HotkeysContext) ?? NO_PARENT
  // App hotkeys compare hotkeys, such as for conflicts, on this platform.
  const platform = defaultOptions.platform ?? parent.defaultOptions.platform
  // Created on the first render that has app hotkeys. That can be a later
  // render, such as after a lazy import loads the declarations.
  const storeRef = useRef<AppHotkeysStore | null>(null)
  if (!storeRef.current && appHotkeys) {
    storeRef.current = createAppHotkeysStore(appHotkeys, {
      customHotkeys,
      onCustomHotkeysChange,
      platform,
    })
  }
  const store = storeRef.current
  const active = parent.enabled && enabled
  // Compared by value, so an inline `exclusive` object does not reactivate
  // the scope, and lose its precedence, on every render.
  const scopeKey = getHotkeysProviderScopeKey({
    scope,
    exclusive,
    active,
    parent: parent.defaultOptions.hotkey?.scope,
  })

  // Activate this provider's scope while mounted, shown, and enabled.
  useIsomorphicLayoutEffect(() => {
    return scopeKey ? activateHotkeysProviderScope(scopeKey) : undefined
  }, [scopeKey])

  // Apply the app-wide settings, and report changes from their setters.
  useProviderSetting(
    getHotkeyHintModeSetting(),
    hotkeyHintMode,
    onHotkeyHintModeChange,
  )
  useProviderSetting(
    getHotkeyManager().characterKeySetting,
    suspendCharacterKeys,
    onSuspendCharacterKeysChange,
  )

  // Keep the latest callback, platform, and saved custom hotkeys. Saved data
  // with the same value, such as an inline JSON.parse, keeps the user's
  // changes.
  useEffect(() => {
    store?.setOptions({ customHotkeys, onCustomHotkeysChange, platform })
  }, [store, customHotkeys, onCustomHotkeysChange, platform])
  useEffect(() => {
    if (appHotkeys) store?.setAppHotkeys(appHotkeys)
  }, [store, appHotkeys])

  // Publish the store so devtools can list declared hotkeys.
  useEffect(() => {
    if (!store) return
    return publishAppHotkeysStore(store)
  }, [store])

  const contextValue: HotkeysContextValue = useMemo(
    () => ({
      appHotkeysStore: store ?? parent.appHotkeysStore,
      defaultOptions: mergeHotkeysProviderDefaults(
        parent.defaultOptions,
        defaultOptions,
        scope,
      ),
      enabled: active,
    }),
    [store, parent, defaultOptions, scope, active],
  )

  return (
    // eslint-disable-next-line @eslint-react/no-context-provider -- React 19+ only; we support React >=18
    <HotkeysContext.Provider value={contextValue}>
      {children}
    </HotkeysContext.Provider>
  )
}

/** Returns the nearest hotkeys context, or `null` without a provider. */
export function useHotkeysContext() {
  // eslint-disable-next-line @eslint-react/no-use-context -- React 19+ only; we support React >=18
  return useContext(HotkeysContext)
}

/** Returns the merged provider defaults, or an empty object without a provider. */
export function useDefaultHotkeysOptions() {
  // eslint-disable-next-line @eslint-react/no-use-context -- React 19+ only; we support React >=18
  const context = useContext(HotkeysContext)
  return context?.defaultOptions ?? DEFAULT_OPTIONS
}
