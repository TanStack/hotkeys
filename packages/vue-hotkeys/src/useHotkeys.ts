import {
  createHotkeyBindings,
  prepareHotkeyDefinitions,
} from '@tanstack/hotkeys/adapter'
import { getCurrentScope, onMounted, onScopeDispose, toValue, watch } from 'vue'
import { getOwnerInstance, useLive } from './_useLive'
import {
  useAppHotkeysStoreSource,
  useDefaultHotkeysOptionsSource,
} from './defaultOptions'
import type {
  AppHotkey,
  HotkeyCallback,
  HotkeyCallbackContext,
  IfTypeParameter,
  KnownHotkey,
  PlatformHotkeys,
  RegisterableHotkey,
  RegisterableHotkeyChord,
  RegisterableHotkeySequence,
} from '@tanstack/hotkeys'
import type {
  AdapterCallbackContextFor,
  AdapterCommonOptions,
  AdapterHotkeyDefinition,
  AdapterHotkeyInput,
} from '@tanstack/hotkeys/adapter'
import type { MaybeRefOrGetter } from 'vue'
import type {
  UseAppHotkeyOptions,
  UseHotkeyChordOptions,
  UseHotkeyCommonOptions,
  UseHotkeyOptions,
  UseHotkeyOptionsFor,
  UseHotkeySequenceOptions,
  UseHotkeyTarget,
} from './useHotkey'

/**
 * One hotkey for `useHotkeys`. The hotkey and options may be refs or getters.
 * Chords accept `requireReset`; sequences accept `timeout`; hotkeys of unknown
 * kind accept only shared options.
 */
export type UseHotkeyDefinition =
  | {
      /** A chord string such as `'Mod+S'`, or a chord object */
      hotkey: MaybeRefOrGetter<RegisterableHotkeyChord>
      /** The function to call when the hotkey is pressed */
      callback: HotkeyCallback
      /** Per-hotkey options (merged on top of commonOptions) */
      options?: MaybeRefOrGetter<UseHotkeyChordOptions>
    }
  | {
      /** A sequence such as `['G', 'G']`, with each step a string or an object */
      hotkey: MaybeRefOrGetter<RegisterableHotkeySequence>
      callback: HotkeyCallback
      options?: MaybeRefOrGetter<UseHotkeySequenceOptions>
    }
  | {
      /**
       * A hotkey object, whose hotkeys can mix chords and sequences. It takes
       * the options of both kinds, and each applies to the hotkeys of its kind.
       */
      hotkey: MaybeRefOrGetter<PlatformHotkeys>
      callback: HotkeyCallback
      options?: MaybeRefOrGetter<UseHotkeyCommonOptions>
    }
  | {
      /** An app hotkey from `defineAppHotkeys` */
      hotkey: MaybeRefOrGetter<AppHotkey>
      callback: HotkeyCallback
      options?: MaybeRefOrGetter<UseAppHotkeyOptions>
    }
  | {
      /**
       * A hotkey whose kind is not known statically. Accepts only shared
       * options. `undefined`, `null`, or `''` registers nothing.
       */
      hotkey: MaybeRefOrGetter<RegisterableHotkey | null | undefined>
      callback: HotkeyCallback
      options?: MaybeRefOrGetter<UseHotkeyOptions>
    }

/**
 * Checks one hotkey for `useHotkeys` as `useHotkey` checks its arguments, and
 * returns it unchanged. In an array, a hotkey object is checked only when it
 * is written inline, and it takes the options of both kinds. Here the hotkey
 * can be a variable, a key no hotkey object has is a type error, and the
 * callback context and the options follow the kind of the hotkey.
 * The hotkey and the options may be refs or getters.
 *
 * To define only the hotkey, use `defineHotkey`.
 *
 * @example
 * ```ts
 * const play = defineHotkeyEntry({
 *   hotkey: { default: 'Space', alternates: ['K'] },
 *   callback: () => togglePlay(),
 *   options: { requireReset: true },
 * })
 *
 * useHotkeys([play])
 * ```
 */
export function defineHotkeyEntry<
  const T extends AdapterHotkeyInput,
>(definition: {
  /** A chord, a sequence, a hotkey object, or an app hotkey */
  hotkey: IfTypeParameter<
    T,
    MaybeRefOrGetter<T | null | undefined>,
    KnownHotkey<T, MaybeRefOrGetter<T | null | undefined>>
  >
  /** The function to call when the hotkey is pressed */
  callback: HotkeyCallback<
    IfTypeParameter<T, HotkeyCallbackContext, AdapterCallbackContextFor<T>>
  >
  /** Per-hotkey options (merged on top of commonOptions) */
  options?: IfTypeParameter<
    T,
    MaybeRefOrGetter<UseHotkeyOptions>,
    MaybeRefOrGetter<
      [T] extends [AppHotkey]
        ? UseAppHotkeyOptions<Extract<T, AppHotkey>>
        : UseHotkeyOptionsFor<T>
    >
  >
}): Readonly<UseHotkeyDefinition> {
  return definition as never
}

/**
 * Resolves a ref or getter `enabled` so the core sees a boolean. In Vue a
 * getter is a reactive source, as for other options, so the watcher reruns
 * when its reactive state changes. The core never stores the getter.
 */
function resolveEnabled<T extends { enabled?: MaybeRefOrGetter<boolean> }>(
  options: T | undefined,
): AdapterCommonOptions<UseHotkeyTarget> | undefined {
  if (!options) return options
  const { enabled, ...rest } = options
  return enabled === undefined ? rest : { ...rest, enabled: toValue(enabled) }
}

/**
 * Vue composable for registering several hotkeys at once: chords, sequences,
 * and app hotkeys. The list, each hotkey, and options may be refs or getters.
 *
 * Options merge in this order: provider defaults, app hotkey declaration,
 * commonOptions, per-hotkey options. Each option applies only to the kinds
 * that support it. Unbound app hotkeys, empty sequences, and `undefined`,
 * `null`, or `''` hotkeys register nothing.
 * A target that resolves to `null` or `undefined` skips registration until it
 * is set. A component target listens on its root element.
 *
 * @example
 * ```ts
 * useHotkeys([
 *   { hotkey: 'Mod+S', callback: () => save() },
 *   { hotkey: ['G', 'G'], callback: () => scrollToTop(), options: { timeout: 500 } },
 * ])
 * ```
 */
export function useHotkeys(
  hotkeys: MaybeRefOrGetter<ReadonlyArray<UseHotkeyDefinition>>,
  commonOptions: MaybeRefOrGetter<UseHotkeyCommonOptions> = {},
): void {
  const defaultOptions = useDefaultHotkeysOptionsSource()
  const appHotkeys = useAppHotkeysStoreSource()
  const bindings = createHotkeyBindings()
  const live = useLive()

  const start = () => {
    watch(
      () => {
        // A page cached by <KeepAlive> unregisters while hidden.
        if (!live.value) return []
        // Track app hotkeys so registrations move with custom hotkeys.
        void appHotkeys.state.value
        const definitions: Array<AdapterHotkeyDefinition<UseHotkeyTarget>> =
          toValue(hotkeys).map(
            (definition) =>
              ({
                hotkey: toValue(definition.hotkey),
                callback: definition.callback,
                options: resolveEnabled(toValue(definition.options)),
              }) as AdapterHotkeyDefinition<UseHotkeyTarget>,
          )
        return prepareHotkeyDefinitions(definitions, {
          appHotkeysStore: appHotkeys.store,
          defaults: resolveEnabled(defaultOptions().hotkey),
          commonOptions: resolveEnabled(toValue(commonOptions)),
          // A target that resolves to null skips registration until it is set.
          resolveTarget: (target) => {
            const value = toValue(target)
            if (!value || !('$el' in value)) return value
            // A component listens on its root element. A fragment or text root
            // has no single element, so it waits.
            const element = value.$el as Node | null
            return element?.nodeType === 1 ? (element as HTMLElement) : null
          },
        })
      },
      (definitions) => bindings.update(definitions),
      { immediate: true },
    )
  }

  // `<Suspense>` runs setup for a page that isn't on screen yet, so a
  // component registers once it mounts. `render` is set after setup. From then
  // on, such as in `onBeforeMount`, Vue may ignore a new mounted hook.
  const instance: any = getOwnerInstance()
  if (instance && !instance.isMounted && !instance.render) {
    // The watcher belongs to the calling scope, which may be a nested one.
    const scope = getCurrentScope()
    onMounted(() => scope?.active && scope.run(start))
  } else start()

  onScopeDispose(() => {
    bindings.destroy()
  })
}
