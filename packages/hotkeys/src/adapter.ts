// Import shared state by package name, not by path. A CDN such as jsDelivr
// bundles each entry on its own, and a relative import would give this entry
// a second HotkeyManager and app hotkeys factory.
import {
  areHotkeysEqual,
  formatForDisplay,
  formatHotkey,
  getAppHotkeyRegistrationOptions,
  getHotkeyManager,
  getKeyboardLayoutStore,
  isAppHotkey,
  isPlatformHotkeys,
  loadKeyboardLayout,
  matchesHeldModifiers,
  parseHotkey,
  resolveAppHotkey,
  resolveHotkeys,
  toHotkeyRegistrationView,
} from '@tanstack/hotkeys'
import { targetHasFocus } from './_event-target'
import { definedOptions } from './_registration'
// Stateless apart from a once-only dev warning, so a copy per entry is fine.
import { warnServerPlatform } from './_server'
import type {
  AppHotkey,
  AppHotkeysStore,
  CustomHotkeyActions,
  RegisteredAppHotkeys,
} from './app-hotkeys'
import type {
  DisplayHotkey,
  FormatDisplayOptions,
  formatForAria,
} from './format'
import type {
  HotkeyHintMode,
  HotkeyHintOptions,
  HotkeyHintState,
} from './hint-store'
import type {
  ActivateHotkeyScopeOptions,
  HotkeyChordOptions,
  HotkeyCommonOptions,
  HotkeyOptions,
  HotkeyRegistration,
  HotkeyRegistrationHandle,
  HotkeyRegistrationView,
  HotkeySequenceOptions,
} from './hotkey-manager'
import type {
  HotkeyChordRecorderOptions,
  HotkeyRecorder,
  HotkeyRecorderOptions,
  HotkeySequenceRecorderOptions,
} from './hotkey-recorder'
import type {
  HotkeyCallback,
  HotkeyCallbackContext,
  HotkeyCallbackContextFor,
  HotkeyChord,
  HotkeyMeta,
  HotkeySequence,
  IfTypeParameter,
  KnownHotkey,
  PlatformHotkeyEntries,
  PlatformHotkeys,
  RegisterableHotkey,
  RegisterableHotkeyChord,
  RegisterableHotkeySequence,
  Target,
} from './hotkey.types'
import type { KeyboardLayoutMap } from './keyboard-layout'
import type { HotkeyPlatform } from './platform'

export {
  createAppHotkeysStore,
  installAppHotkeysStore,
} from '@tanstack/hotkeys'
export { resolveMaybeGetter } from './_getter'
export { createStore } from './_store'
export { definedOptions, withDefaults } from './_registration'
export type { Store } from './_store'

/**
 * A hotkey and its callback, with optional per-binding options. Chords accept
 * `requireReset`; sequences accept `timeout`.
 */
export type HotkeyDefinition =
  | {
      hotkey: RegisterableHotkeyChord
      callback: HotkeyCallback
      options?: HotkeyChordOptions
    }
  | {
      hotkey: RegisterableHotkeySequence
      callback: HotkeyCallback
      options?: HotkeySequenceOptions
    }
  | {
      /** A hotkey per platform. Options apply to the kind it resolves to. */
      hotkey: PlatformHotkeys
      callback: HotkeyCallback
      options?: HotkeyCommonOptions
    }
  | {
      /** No hotkey. Registers nothing. */
      hotkey: null | undefined
      callback: HotkeyCallback
      options?: HotkeyCommonOptions
    }

/** Options shared by every definition. Each option applies only to the kinds that support it. */
export type HotkeyBindingsCommonOptions = HotkeyCommonOptions

/**
 * Reconciles adapter registrations while retaining handles for option updates.
 * Adapters for frameworks that delegate key events, such as React, pass
 * `{ afterDelegatedHandlers: true }`.
 */
export function createHotkeyBindings(
  adapterOptions: Pick<HotkeyOptions, 'afterDelegatedHandlers'> = {},
) {
  const registrations = new Map<
    string,
    {
      handle: HotkeyRegistrationHandle
      target: HotkeyCommonOptions['target']
      platform: HotkeyCommonOptions['platform']
      options: HotkeyCommonOptions
    }
  >()

  return {
    /**
     * Registers new definitions, updates existing ones in place, and removes
     * stale ones. `HotkeyManager.register` validates each hotkey, so
     * definitions with no hotkey (undefined, null, empty string, or empty
     * sequence), an invalid hotkey, or a null target register nothing, and
     * are tried again on the next update.
     */
    update(
      definitions: ReadonlyArray<HotkeyDefinition>,
      commonOptions: HotkeyBindingsCommonOptions = {},
    ) {
      // How many times each hotkey has appeared so far in this update
      const seen = new Map<string, number>()
      const prepared = definitions.map((definition) => {
        // Hotkeys are plain strings, arrays, and objects, so a new array or
        // object each render keeps its key.
        const hotkey = JSON.stringify(definition.hotkey ?? null)
        const occurrence = seen.get(hotkey) ?? 0
        seen.set(hotkey, occurrence + 1)

        return {
          // Position is left out, so inserting other hotkeys keeps this key.
          key: `${occurrence}:${hotkey}`,
          definition,
          // `undefined` means "not set", so it keeps the default.
          options: {
            ...definedOptions<HotkeyCommonOptions>(
              commonOptions,
              definition.options,
            ),
            ...adapterOptions,
          },
        }
      })

      const keys = new Set(prepared.map((binding) => binding.key))
      // Remove stale entries before registering replacements to avoid conflicts.
      for (const [key, registration] of registrations) {
        if (!keys.has(key)) {
          registration.handle.unregister()
          registrations.delete(key)
        }
      }
      for (const { key, definition, options } of prepared) {
        const previous = registrations.get(key)
        const { target, platform } = options
        if (
          previous?.handle.isActive &&
          previous.target === target &&
          previous.platform === platform
        ) {
          previous.handle.callback = definition.callback
          // setOptions merges, so explicitly reset options removed by the caller.
          const reset = Object.fromEntries(
            Object.keys(previous.options).map((name) => [name, undefined]),
          )
          previous.handle.setOptions({ ...reset, ...options })
          previous.options = options
        } else {
          previous?.handle.unregister()
          registrations.set(key, {
            // `register` returns an inactive handle for no hotkey
            // (`undefined`, `null`, `''`, or `[]`), which its type leaves out.
            handle: getHotkeyManager().register(
              definition.hotkey as RegisterableHotkey,
              definition.callback,
              options,
            ),
            target,
            platform,
            options,
          })
        }
      }
    },
    destroy() {
      for (const { handle } of registrations.values()) handle.unregister()
      registrations.clear()
    },
  }
}

/** Options with a framework-specific target, such as a ref. */
export type WithTarget<TOptions, TTarget> = Omit<
  TOptions,
  'target' | 'appHotkeyId' | 'afterDelegatedHandlers'
> & {
  /** The element to listen on. Defaults to document. */
  target?: TTarget
}

/** Options shared by chords and sequences, with a framework target. */
export type AdapterHotkeyOptions<TTarget> = WithTarget<HotkeyOptions, TTarget>

/** Options for a chord such as `'Mod+S'`, with a framework target. */
export type AdapterChordOptions<TTarget> = WithTarget<
  HotkeyChordOptions,
  TTarget
>

/** Options for a sequence such as `['G', 'G']`, with a framework target. */
export type AdapterSequenceOptions<TTarget> = WithTarget<
  HotkeySequenceOptions,
  TTarget
>

/** Options applied to every hotkey, such as defaults. Each applies to the kinds that support it. */
export type AdapterCommonOptions<TTarget> = AdapterChordOptions<TTarget> &
  AdapterSequenceOptions<TTarget>

/** Chord options for chords, sequence options for sequences. */
export type AdapterOptionsFor<T, TTarget> = [PlatformHotkeyEntries<T>] extends [
  never,
]
  ? AdapterCommonOptions<TTarget>
  : PlatformHotkeyEntries<T> extends infer TEntry
    ? TEntry extends readonly [unknown]
      ? AdapterChordOptions<TTarget>
      : TEntry extends ReadonlyArray<unknown>
        ? AdapterSequenceOptions<TTarget>
        : AdapterChordOptions<TTarget>
    : never

/**
 * The constraint for a function that takes a hotkey or an app hotkey in one
 * signature. One signature puts a type error on the hotkey that caused it;
 * with an overload per kind, TypeScript reports the error on the call. The
 * app hotkey is named by its brand alone, so editors don't suggest its fields
 * inside a hotkey object. Pair it with `IfTypeParameter`, so a wrapper whose
 * hotkey is a type parameter still compiles.
 */
export type AdapterHotkeyInput =
  | RegisterableHotkey
  | { readonly '~appHotkey': true }

/**
 * What a hotkey function takes in a wrapper whose hotkey is a type parameter:
 * any hotkey, or none. Keep it a named type. Written inline in a signature,
 * TypeScript infers into the union member by member, which costs over a
 * second of type checking for each call with a hotkey typed `Hotkey`.
 */
export type AdapterWrapperHotkey =
  | RegisterableHotkey
  | AppHotkey
  | null
  | undefined

/** The callback context for an `AdapterHotkeyInput`. An app hotkey's kind can change, so it takes either. */
export type AdapterCallbackContextFor<T> = [T] extends [AppHotkey]
  ? HotkeyCallbackContext
  : HotkeyCallbackContextFor<T>

/**
 * Call-site options for an app hotkey. `meta` merges over the declared meta
 * for this registration only, such as a page-specific `name` for a shared
 * hotkey. Registration lists show the merged meta; app hotkey lists keep the
 * declared one.
 * Kind-specific options follow the declared default: `requireReset` for a
 * chord, `timeout` for a sequence, both for an app hotkey without a default.
 * If the user rebinds it to the other kind, options for the old kind no
 * longer apply.
 */
export type AdapterAppHotkeyOptions<T extends AppHotkey, TTarget> = [
  T['defaultHotkey'],
] extends [HotkeySequence | PlatformHotkeys<HotkeySequence>]
  ? AdapterSequenceOptions<TTarget>
  : [T['defaultHotkey']] extends [HotkeyChord | PlatformHotkeys<HotkeyChord>]
    ? AdapterChordOptions<TTarget>
    : AdapterCommonOptions<TTarget>

/**
 * What an adapter's `defineHotkey` takes: one hotkey for an API such as
 * `useHotkeys`, checked as the adapter's hotkey function checks its
 * arguments. The callback context and the options follow the kind of the
 * hotkey. Where `T` is a wrapper's type parameter, the hotkey is not checked
 * and the options are the ones every kind shares.
 */
export interface AdapterHotkeyDefinitionInput<
  T extends AdapterHotkeyInput,
  TTarget,
> {
  /** A chord, a sequence, a hotkey object, or an app hotkey */
  hotkey: IfTypeParameter<
    T,
    AdapterWrapperHotkey,
    KnownHotkey<T, T | null | undefined>
  >
  /** The function to call when the hotkey is pressed */
  callback: HotkeyCallback<
    IfTypeParameter<T, HotkeyCallbackContext, AdapterCallbackContextFor<T>>
  >
  /** Per-hotkey options (merged on top of common options) */
  options?: IfTypeParameter<
    T,
    AdapterHotkeyOptions<TTarget>,
    [T] extends [AppHotkey]
      ? AdapterAppHotkeyOptions<Extract<T, AppHotkey>, TTarget>
      : AdapterOptionsFor<T, TTarget>
  >
}

/**
 * One hotkey and its callback for adapter APIs such as `useHotkeys`. Chords
 * accept `requireReset`; sequences accept `timeout`; a hotkey object accepts
 * both; hotkeys of unknown kind accept only shared options.
 */
export type AdapterHotkeyDefinition<TTarget> =
  | {
      /** A chord string such as `'Mod+S'`, or a chord object */
      hotkey: RegisterableHotkeyChord
      /** The function to call when the hotkey is pressed */
      callback: HotkeyCallback
      /** Per-hotkey options (merged on top of common options) */
      options?: AdapterChordOptions<TTarget>
    }
  | {
      /** A sequence such as `['G', 'G']`, with each step a string or an object */
      hotkey: RegisterableHotkeySequence
      callback: HotkeyCallback
      options?: AdapterSequenceOptions<TTarget>
    }
  | {
      /** A chord per platform, such as `{ default: 'Mod+Y', mac: 'Mod+Shift+Z' }` */
      hotkey: PlatformHotkeys<RegisterableHotkeyChord>
      callback: HotkeyCallback
      options?: AdapterChordOptions<TTarget>
    }
  | {
      /** A sequence per platform */
      hotkey: PlatformHotkeys<RegisterableHotkeySequence>
      callback: HotkeyCallback
      options?: AdapterSequenceOptions<TTarget>
    }
  | {
      /**
       * A hotkey object whose hotkeys can mix chords and sequences, such as
       * `{ default: 'Mod+K', alternates: [['G', 'S']] }`. It takes the
       * options of both kinds, and each applies to the hotkeys of its kind.
       */
      hotkey: PlatformHotkeys
      callback: HotkeyCallback
      options?: AdapterCommonOptions<TTarget>
    }
  | {
      /**
       * An app hotkey from `defineAppHotkeys`. Kind-specific options apply
       * only while its effective hotkey has that kind.
       */
      hotkey: AppHotkey
      callback: HotkeyCallback
      /** `meta` merges over the declared meta for this registration only. */
      options?: AdapterCommonOptions<TTarget>
    }
  | {
      /**
       * A hotkey whose kind is not known statically, such as user data typed
       * `Hotkey`. Accepts only shared options. `undefined`, `null`, and `''`
       * register nothing, for an optional shortcut.
       */
      hotkey: RegisterableHotkey | null | undefined
      callback: HotkeyCallback
      options?: AdapterHotkeyOptions<TTarget>
    }

/** Context for `prepareHotkeyDefinitions`. */
export interface PrepareHotkeyDefinitionsOptions<TTarget> {
  /** The provider's app hotkeys store, so app hotkeys use custom hotkeys. */
  appHotkeysStore?: AppHotkeysStore | null
  /** Provider defaults, applied first. */
  defaults?: AdapterCommonOptions<TTarget>
  /** Options for every definition, applied after app hotkey declarations. */
  commonOptions?: AdapterCommonOptions<TTarget>
  /**
   * Resolves a framework target, such as a ref. Return `null` or `undefined`
   * to skip registration until the target exists. Without it, targets pass
   * through. Only an omitted `target` listens on the document; a `target` set
   * to `null` or `undefined` waits.
   */
  resolveTarget?: (target: TTarget) => Target | null | undefined
}

/**
 * Converts adapter definitions into `createHotkeyBindings` definitions.
 * Options merge in this order: defaults, app hotkey declaration, common
 * options, per-definition options. App hotkeys resolve their effective hotkey
 * from the store, and an unbound app hotkey keeps its position but registers
 * nothing.
 */
export function prepareHotkeyDefinitions<TTarget>(
  definitions: ReadonlyArray<AdapterHotkeyDefinition<TTarget>>,
  options: PrepareHotkeyDefinitionsOptions<TTarget> = {},
): Array<HotkeyDefinition> {
  return definitions.map((definition) => {
    let hotkey = definition.hotkey
    let declared: { meta?: HotkeyMeta } | undefined
    if (isAppHotkey(hotkey)) {
      const appHotkey = resolveAppHotkey(hotkey, options.appHotkeysStore)
      declared = getAppHotkeyRegistrationOptions(appHotkey)
      hotkey = appHotkey.hotkey ?? []
    }
    const layers = [
      options.defaults,
      declared,
      options.commonOptions,
      definition.options,
    ]
    // `undefined` means "not set", so it keeps the earlier layer's value.
    const { target, ...merged } = definedOptions<AdapterCommonOptions<TTarget>>(
      ...layers,
    )
    // An app hotkey's meta layers add to each other rather than replace, so
    // a page can rename a shared hotkey and keep the rest. A single layer
    // keeps its reference.
    if (declared) {
      const metas = [
        declared.meta,
        options.commonOptions?.meta,
        definition.options?.meta,
      ].filter((meta) => meta !== undefined)
      if (metas.length > 1) merged.meta = definedOptions<HotkeyMeta>(...metas)
    }
    // Only an omitted `target` means the document. A target that is set but
    // not there yet, such as an unmounted ref, waits like `null`.
    const resolved =
      target === undefined
        ? null
        : options.resolveTarget
          ? options.resolveTarget(target)
          : (target as Target | null)
    return {
      hotkey,
      callback: definition.callback,
      options: layers.some((layer) => layer && Object.hasOwn(layer, 'target'))
        ? { ...merged, target: resolved ?? null }
        : merged,
    } as HotkeyDefinition
  })
}

/**
 * Calls `onChange` when the store published with `publishAppHotkeysStore` or
 * `provideAppHotkeys` changes, or when its app hotkeys or custom hotkeys
 * change. For adapters that resolve app hotkeys without a provider. Returns an
 * unsubscribe function.
 */
export function subscribePublishedAppHotkeys(onChange: () => void): () => void {
  const slot = getHotkeyManager().appHotkeys
  let inner: { unsubscribe: () => void } | undefined
  const follow = () => {
    inner?.unsubscribe()
    inner = slot.state?.store.subscribe(onChange)
  }
  follow()
  const outer = slot.subscribe(() => {
    follow()
    onChange()
  })
  return () => {
    outer.unsubscribe()
    inner?.unsubscribe()
  }
}

/** Scope props shared by framework providers. */
export interface HotkeysProviderScopeProps {
  /**
   * Scope for hotkeys registered inside this provider, active while it is
   * mounted and enabled. Defaults to the parent provider's scope, or
   * `'global'` at the root. App hotkeys that declare a scope keep it.
   */
  scope?: string
  /**
   * While mounted and enabled, suspend hotkeys in every other scope,
   * including `'global'`, except scopes of nested providers. Pass
   * `{ allow: [...] }` to keep other scopes active, such as `'global'`. Use
   * with `scope`, for dialogs and other overlays.
   */
  exclusive?: ActivateHotkeyScopeOptions['exclusive']
  /**
   * Set false to deactivate this provider's scope, and the scopes of
   * providers nested in it, without unmounting. Defaults to true.
   */
  enabled?: boolean
  /**
   * When hints show, for every hint in the app: `'off'`, `'matching'`,
   * `'active'`, or `'all'`. See `HotkeyHintMode`. Applies on mount and when
   * the value changes, over earlier writes from `setHotkeyHintMode` or another
   * provider. Unmounting the provider withdraws its value. Without it, the
   * provider leaves the mode alone.
   */
  hotkeyHintMode?: HotkeyHintMode
  /**
   * Called with the new mode after `setHotkeyHintMode`, or the adapter's own
   * setter, changes it. Not called when a provider's `hotkeyHintMode` applies.
   */
  onHotkeyHintModeChange?: (mode: HotkeyHintMode) => void
  /**
   * Suspend document-level character key shortcuts across the app, including
   * hotkeys such as `K`, `?`, `Shift+K`, `Space`, or `['G', 'H']` that use only
   * keys that type a character. Wire this option to a user setting so people
   * who use speech input or press keys by accident can turn single-key
   * shortcuts off for WCAG 2.1.4 (Character Key Shortcuts). Hotkeys with
   * `Control`, `Alt`, or `Meta`, non-character keys such as `Escape` or `F1`,
   * and hotkeys targeted at an element other than the body keep working. This
   * option applies even when the provider sets `enabled` to `false`, and to
   * every hotkey in the app, not only those under the provider.
   *
   * Applies on mount and when the value changes, over earlier writes from
   * `HotkeyManager.setSuspendCharacterKeys` or another provider. Unmounting
   * the provider withdraws its value. Without it, the provider leaves the
   * setting alone.
   */
  suspendCharacterKeys?: boolean
  /**
   * Called with the new value after `HotkeyManager.setSuspendCharacterKeys`,
   * or the adapter's own setter, changes it. Not called when a provider's
   * `suspendCharacterKeys` applies.
   */
  onSuspendCharacterKeysChange?: (suspended: boolean) => void
}

/**
 * Provider defaults for every recorder. Each recorder sets its own
 * `maxSteps`, `onRecord`, and `validate`.
 */
export type HotkeyRecorderDefaults = Partial<
  Omit<
    HotkeyChordRecorderOptions & HotkeySequenceRecorderOptions,
    'maxSteps' | 'onRecord' | 'validate'
  >
>

/**
 * Provider defaults for every label from an adapter's `formatForDisplay`.
 * The provider sets `platform` and the keyboard layout itself, and each call
 * sets its own `parts`.
 */
export type FormatDisplayDefaults = Omit<
  FormatDisplayOptions,
  'platform' | 'layoutMap' | 'parts'
>

/**
 * The shape of a provider's default options. Adapters declare their own
 * interface, documented with their API names, that satisfies this one.
 */
export interface HotkeysDefaultOptions<
  THotkeyOptions = object,
  TRecorderOptions = HotkeyRecorderDefaults,
> {
  platform?: HotkeyPlatform
  keyboardLayout?: boolean
  hotkey?: THotkeyOptions
  hotkeyRecorder?: TRecorderOptions
  hotkeyHint?: HotkeyHintOptions
  formatForDisplay?: FormatDisplayDefaults
}

/** The value a framework provider passes down to its hotkeys and labels. */
export interface HotkeysContextValue<TDefaults> {
  appHotkeysStore: AppHotkeysStore | null
  /** Merged with every ancestor provider's defaults, including `hotkey.scope`. */
  defaultOptions: TDefaults
  /** Whether this provider and every ancestor are enabled. */
  enabled: boolean
}

/**
 * Merges a provider's default options over its parent's. A provider with a
 * `scope` sets `hotkey.scope`, so hotkeys registered inside it use that scope.
 * A provider's `platform` is inherited, and is the default platform for its
 * hotkeys, recorders, and hints; `hotkey.platform`, `hotkeyRecorder.platform`,
 * and `hotkeyHint.platform` win.
 * `keyboardLayout` is inherited too, and `formatForDisplay` options merge one
 * by one.
 */
export function mergeHotkeysProviderDefaults<
  T extends HotkeysDefaultOptions<object, object>,
>(parent: T | undefined, own: T | undefined, scope: string | undefined): T {
  const parentPlatform = { platform: parent?.platform }
  const ownPlatform = { platform: own?.platform }
  return {
    ...definedOptions(
      { keyboardLayout: parent?.keyboardLayout },
      { keyboardLayout: own?.keyboardLayout },
    ),
    ...definedOptions(parentPlatform, ownPlatform),
    hotkey: {
      ...definedOptions(
        parentPlatform,
        parent?.hotkey,
        ownPlatform,
        own?.hotkey,
      ),
      ...(scope && { scope }),
    },
    hotkeyRecorder: definedOptions(
      parentPlatform,
      parent?.hotkeyRecorder,
      ownPlatform,
      own?.hotkeyRecorder,
    ),
    hotkeyHint: definedOptions(
      parentPlatform,
      parent?.hotkeyHint,
      ownPlatform,
      own?.hotkeyHint,
    ),
    formatForDisplay: definedOptions(
      parent?.formatForDisplay,
      own?.formatForDisplay,
    ),
  }
}

/**
 * The platform to render with during server rendering and hydration when no
 * provider sets one, for a `useSyncExternalStore` server snapshot. Warns once
 * in development on the server.
 */
export function getServerPlatformSnapshot(): HotkeyPlatform {
  warnServerPlatform()
  return 'linux'
}

/**
 * A key for a provider's scope activation, or `null` when the scope should not
 * be active. Equal keys mean the same activation, so adapters reactivate only
 * when the key changes, not when an inline `exclusive` object is recreated.
 */
export function getHotkeysProviderScopeKey(options: {
  scope: string | undefined
  exclusive: ActivateHotkeyScopeOptions['exclusive']
  /** Whether this provider and every ancestor are enabled. */
  active: boolean
  /** The parent provider's scope. */
  parent: string | undefined
}): string | null {
  const { scope, exclusive, active, parent } = options
  if (!scope || !active) return null
  return JSON.stringify([
    scope,
    typeof exclusive === 'object' ? exclusive.allow : !!exclusive,
    parent ?? null,
  ])
}

/**
 * Activates the scope described by a key from `getHotkeysProviderScopeKey`.
 * Returns a function that releases the activation.
 */
export function activateHotkeysProviderScope(key: string): () => void {
  const [scope, exclusive, parent] = JSON.parse(key) as [
    string,
    boolean | Array<string>,
    string | null,
  ]
  return getHotkeyManager().activateScope(scope, {
    exclusive: Array.isArray(exclusive) ? { allow: exclusive } : exclusive,
    parent: parent ?? undefined,
  })
}

/**
 * Whether a hotkey to display names a physical position, such as `[KeyQ]` or
 * `{ code: 'KeyQ' }`. Only those labels follow the keyboard layout. A label
 * primitive that reads the layout reactively checks this first, so a label
 * such as `Mod+S` doesn't render again when the layout loads.
 */
export function namesPhysicalKey(hotkey: DisplayHotkey): boolean {
  // `Mod+[` names the character, not a position.
  if (typeof hotkey === 'string') return /\[\w+\]/.test(hotkey)
  if (Array.isArray(hotkey)) return hotkey.some(namesPhysicalKey)
  // Any platform's entry, so the label follows the layout on that platform.
  if (isPlatformHotkeys(hotkey)) {
    return Object.values(hotkey).some(
      (entry) => !!entry && namesPhysicalKey(entry as DisplayHotkey),
    )
  }
  return (hotkey as { code?: unknown }).code !== undefined
}

/**
 * The app hotkeys store, typed by `Register`, or throws when there is none.
 * `message` says which API needs it and how to provide one.
 */
export function requireAppHotkeysStore(
  store: AppHotkeysStore | null | undefined,
  message: string,
): AppHotkeysStore<RegisteredAppHotkeys> {
  if (!store) throw new Error(`[hotkeys] ${message}`)
  // Not a no-op once apps augment `Register`.
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion
  return store as unknown as AppHotkeysStore<RegisteredAppHotkeys>
}

/**
 * The store published with `publishAppHotkeysStore` or `provideAppHotkeys`,
 * or `null`. For adapters that resolve app hotkeys without a provider.
 */
export function getPublishedAppHotkeysStore(): AppHotkeysStore | null {
  return getHotkeyManager().appHotkeys.state
}

/**
 * Custom hotkey actions that call the store from `getStore` each time, so they
 * follow a store that changes.
 */
export function bindCustomHotkeyActions(
  getStore: () => AppHotkeysStore<RegisteredAppHotkeys>,
): CustomHotkeyActions {
  return {
    setCustomHotkey: (id, hotkey, recordedWith) =>
      getStore().setCustomHotkey(id, hotkey, recordedWith),
    resetCustomHotkey: (id) => getStore().resetCustomHotkey(id),
    resetCustomHotkeys: () => getStore().resetCustomHotkeys(),
    findConflicts: (id, hotkey, recordedWith) =>
      getStore().findConflicts(id, hotkey, recordedWith),
  }
}

/**
 * `HotkeyManager.setSuspendCharacterKeys` as a function that keeps its
 * identity, for the setter of an adapter's hook.
 */
export function setSuspendCharacterKeys(
  suspended: boolean | ((current: boolean) => boolean),
): void {
  getHotkeyManager().setSuspendCharacterKeys(suspended)
}

/** Views of every registration, chords and sequences, for registration lists. */
export function getHotkeyRegistrationViews(
  registrations: ReadonlyMap<string, HotkeyRegistration> = getHotkeyManager()
    .registrations.state,
): Array<HotkeyRegistrationView> {
  return Array.from(registrations.values()).map(toHotkeyRegistrationView)
}

/**
 * Whether a hotkey's hint shows, from the state of `getHotkeyHintStore`: its
 * modifiers are held or its sequence has started, and it can fire. The hint
 * mode can drop either condition. App hotkeys resolve through
 * `appHotkeysStore`. Adapters read the hint store and registrations
 * reactively, then call this.
 */
export function isHotkeyHintVisible(
  hotkey: RegisterableHotkey | AppHotkey | null | undefined,
  state: HotkeyHintState,
  options: HotkeyHintOptions = {},
  appHotkeysStore?: AppHotkeysStore | null,
): boolean {
  const { mode } = state
  if (mode === 'off') return false
  const shown = resolveHintedHotkey(hotkey, options, appHotkeysStore)
  if (!shown) return false
  const appHotkey = isAppHotkey(hotkey) ? hotkey : undefined
  const manager = getHotkeyManager()
  const isHinted = (registration: HotkeyRegistration | undefined) =>
    !!registration &&
    (!appHotkey || registration.options.appHotkeyId === appHotkey.id) &&
    areHotkeysEqual(registration.hotkey, shown, registration.options.platform)
  if (mode === 'all') {
    return [...manager.registrations.state.values()].some(isHinted)
  }
  return (
    (mode === 'active' ||
      matchesHeldModifiers(shown, state.heldKeys, options) ||
      state.startedSequences.some((id) =>
        isHinted(manager.registrations.state.get(id)),
      )) &&
    manager.hasActiveRegistration(shown, appHotkey)
  )
}

/**
 * Views of the registrations whose hints show, from the state of
 * `getHotkeyHintStore`, in registration order. Leaves out alternates, so each
 * action appears once. Each registration resolves `Mod` on its own platform.
 * Returns the same empty array while no hint shows, so a key press that shows
 * none doesn't render again.
 */
export function getVisibleHotkeyHints(
  state: HotkeyHintState,
  options: Pick<HotkeyHintOptions, 'exact'> = {},
): Array<HotkeyRegistrationView> {
  const { mode, heldKeys, startedSequences } = state
  if (mode === 'off') return NO_HINTS
  const visible = getHotkeyRegistrationViews().filter(
    (view) =>
      view.alternateOf === undefined &&
      (mode === 'all' ||
        (view.status === 'active' &&
          (mode === 'active' ||
            startedSequences.includes(view.id) ||
            matchesHeldModifiers(view.hotkey, heldKeys, {
              exact: options.exact,
              platform: view.options.platform,
            })) &&
          targetHasFocus(view.target))),
  )
  return visible.length ? visible : NO_HINTS
}

const NO_HINTS: Array<HotkeyRegistrationView> = []

/**
 * The hotkey that a hint's label shows, not an alternate of it. `Mod` is
 * spelled out for the hint's platform, because a registration made for another
 * platform would read `Mod` as its own modifier.
 */
function resolveHintedHotkey(
  hotkey: RegisterableHotkey | AppHotkey | null | undefined,
  options: HotkeyHintOptions,
  appHotkeysStore: AppHotkeysStore | null | undefined,
): RegisterableHotkeyChord | RegisterableHotkeySequence | undefined {
  const resolved = isAppHotkey(hotkey)
    ? resolveAppHotkey(hotkey, appHotkeysStore).hotkey
    : hotkey
  const shown = resolveHotkeys(resolved, options.platform)[0]
  if (shown === undefined) return undefined
  try {
    return formatHotkey(parseHotkey(shown, options.platform)) as
      | RegisterableHotkeyChord
      | RegisterableHotkeySequence
  } catch {
    return undefined
  }
}

/** The options a formatter takes from its adapter: a platform and a layout. */
interface FormatterOptions {
  platform?: HotkeyPlatform
  layoutMap?: { get: (code: string) => string | undefined }
}

/**
 * Returns `format`, such as `formatForDisplay` or `formatForAria`, with a
 * provider's platform and keyboard layout used when the call doesn't pass
 * them. Only a hotkey that names a physical key reads `getLayoutMap`, so
 * other hotkeys don't depend on the layout.
 *
 * @example
 * ```ts
 * const format = createFormatter(formatForAria, () => provider.platform, () => layoutMap)
 * ```
 */
export function createFormatter<
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- each formatter's own hotkey and return types
  TFormat extends (hotkey: any, options?: FormatterOptions) => unknown,
>(
  format: TFormat,
  getPlatform: () => HotkeyPlatform | undefined,
  getLayoutMap: () => KeyboardLayoutMap | null | undefined,
): TFormat {
  return ((
    hotkey: DisplayHotkey | null | undefined,
    options?: FormatterOptions,
  ) =>
    format(hotkey, {
      ...options,
      platform: options?.platform ?? getPlatform(),
      layoutMap:
        options?.layoutMap ??
        (hotkey && namesPhysicalKey(hotkey)
          ? (getLayoutMap() ?? undefined)
          : undefined),
    })) as TFormat
}

/**
 * Wraps an ARIA formatter so it returns `undefined` for a hotkey that can't
 * fire, so screen readers announce only working shortcuts. A hotkey counts
 * when any enabled registration in an active scope announces the same keys,
 * so a disabled control's shortcut is still announced while another
 * registration uses it. Suspended character keys and hotkeys nothing has
 * registered aren't announced. Focus isn't checked, because the attribute
 * sits on the control the shortcut acts on. Read the adapter's registrations
 * reactively in `getRegistrations`, so the value updates when they change.
 */
export function announceLiveHotkeys(
  format: typeof formatForAria,
  getRegistrations: () => ReadonlyArray<HotkeyRegistrationView>,
): typeof formatForAria {
  return (hotkey, options) => {
    const value = format(hotkey, options)
    if (value === undefined) return undefined
    const registrations = getRegistrations()
    // A hotkey with alternates formats as a list, so each shortcut is checked
    // on its own. A registration matches when it announces the same keys on
    // its own platform, so `Mod+S` registered for Windows doesn't match
    // `Meta+S`.
    const live = value.split(' ').filter((shortcut) =>
      registrations.some(
        (registration) =>
          registration.status === 'active' &&
          format(registration.hotkey, {
            ...options,
            platform: registration.options.platform,
          }) === shortcut,
      ),
    )
    return live.length > 0 ? live.join(' ') : undefined
  }
}

/**
 * A `formatForDisplay` that uses a provider's platform, keyboard layout, and
 * `formatForDisplay` defaults when the call doesn't pass them. Options passed
 * to a call win. `getDefaults` is read on each call.
 */
export function createFormatForDisplay(
  getPlatform: () => HotkeyPlatform | undefined,
  getLayoutMap: () => KeyboardLayoutMap | null | undefined,
  getDefaults?: () => FormatDisplayDefaults | undefined,
): typeof formatForDisplay {
  const format = createFormatter(formatForDisplay, getPlatform, getLayoutMap)
  return getDefaults ? withFormatDisplayDefaults(format, getDefaults) : format
}

/**
 * Wraps a display formatter so it uses a provider's `formatForDisplay`
 * defaults when the call doesn't pass them. Options passed to a call win.
 * `getDefaults` is read on each call.
 */
export function withFormatDisplayDefaults(
  format: typeof formatForDisplay,
  getDefaults: () => FormatDisplayDefaults | undefined,
): typeof formatForDisplay {
  return ((hotkey: DisplayHotkey, options?: FormatDisplayOptions) =>
    format(
      hotkey,
      definedOptions<FormatDisplayOptions>(getDefaults(), options),
    )) as typeof formatForDisplay
}

/**
 * Loads the browser's keyboard layout and calls `onChange` when it changes.
 * Pass `load` to run the load differently, such as outside Angular's zone.
 * Returns a function that stops following and releases the load.
 */
export function followKeyboardLayout(
  onChange: (layoutMap: KeyboardLayoutMap | null) => void,
  load: () => () => void = loadKeyboardLayout,
): () => void {
  const stop = load()
  const { unsubscribe } = getKeyboardLayoutStore().subscribe(onChange)
  return () => {
    unsubscribe()
    stop()
  }
}

/**
 * A framework ref, element, document, or window to listen on. A `null` or
 * `undefined` target, or a ref that is still unset, waits for the element.
 */
export type RefTarget<TRef = { current: HTMLElement | null | undefined }> =
  | TRef
  | Target
  | null

/**
 * Resolves a ref object to its current element; other targets pass through.
 * An unset ref resolves to `null` or `undefined`, so registration waits.
 */
export function resolveRefTarget(
  target: RefTarget<{ current: HTMLElement | null | undefined }>,
): Target | null | undefined {
  return target !== null && typeof target === 'object' && 'current' in target
    ? target.current
    : target
}

/** The option keys each recorder last received from `syncRecorderOptions`. */
const syncedRecorderKeys = new WeakMap<HotkeyRecorder, Array<string>>()

/**
 * Gives a recorder the full set of options an adapter resolved. Unlike
 * `setOptions`, which merges, an option the caller stopped passing, such as
 * a conditional `validate`, stops applying.
 */
export function syncRecorderOptions(
  recorder: HotkeyRecorder,
  options: HotkeyRecorderOptions,
): void {
  const next: Record<string, unknown> = { ...options }
  for (const key of syncedRecorderKeys.get(recorder) ?? []) {
    if (!(key in next)) next[key] = undefined
  }
  syncedRecorderKeys.set(recorder, Object.keys(next))
  recorder.setOptions(next)
}
