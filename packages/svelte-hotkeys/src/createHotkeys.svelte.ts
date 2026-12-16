import {
  createHotkeyBindings,
  prepareHotkeyDefinitions,
} from '@tanstack/hotkeys/adapter'
import { getHotkeysContext } from './HotkeysCtx.js'
import {
  createAppHotkeysSource,
  resolveMaybeGetter,
} from './internal.svelte.js'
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
  AdapterHotkeyDefinition,
  AdapterHotkeyInput,
} from '@tanstack/hotkeys/adapter'
import type { Attachment } from 'svelte/attachments'
import type {
  CreateAppHotkeyOptions,
  CreateHotkeyChordOptions,
  CreateHotkeyCommonOptions,
  CreateHotkeyOptions,
  CreateHotkeyOptionsFor,
  CreateHotkeySequenceOptions,
  CreateHotkeyTarget,
} from './createHotkey.svelte.js'
import type { MaybeGetter } from './internal.svelte.js'

/**
 * One hotkey for `createHotkeys`. The hotkey and options may be getters.
 * Chords accept `requireReset`; sequences accept `timeout`; hotkeys of unknown
 * kind accept only shared options.
 */
export type CreateHotkeyDefinition =
  | {
      /** A chord string such as `'Mod+S'`, or a chord object */
      hotkey: MaybeGetter<RegisterableHotkeyChord>
      /** The function to call when the hotkey is pressed */
      callback: HotkeyCallback
      /** Per-hotkey options (merged on top of commonOptions) */
      options?: MaybeGetter<CreateHotkeyChordOptions>
    }
  | {
      /** A sequence such as `['G', 'G']`, with each step a string or an object */
      hotkey: MaybeGetter<RegisterableHotkeySequence>
      callback: HotkeyCallback
      options?: MaybeGetter<CreateHotkeySequenceOptions>
    }
  | {
      /**
       * A hotkey object, whose hotkeys can mix chords and sequences. It takes
       * the options of both kinds, and each applies to the hotkeys of its kind.
       */
      hotkey: MaybeGetter<PlatformHotkeys>
      callback: HotkeyCallback
      options?: MaybeGetter<CreateHotkeyCommonOptions>
    }
  | {
      /** An app hotkey from `defineAppHotkeys` */
      hotkey: MaybeGetter<AppHotkey>
      callback: HotkeyCallback
      options?: MaybeGetter<CreateAppHotkeyOptions>
    }
  | {
      /**
       * A hotkey whose kind is not known statically. Accepts only shared
       * options. `undefined`, `null`, or `''` registers nothing.
       */
      hotkey: MaybeGetter<RegisterableHotkey | null | undefined>
      callback: HotkeyCallback
      options?: MaybeGetter<CreateHotkeyOptions>
    }

/**
 * Checks one hotkey for `createHotkeys` as `createHotkey` checks its arguments, and
 * returns it unchanged. In an array, a hotkey object is checked only when it
 * is written inline, and it takes the options of both kinds. Here the hotkey
 * can be a variable, a key no hotkey object has is a type error, and the
 * callback context and the options follow the kind of the hotkey.
 * The hotkey and the options may be getters.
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
 * createHotkeys([play])
 * ```
 */
export function defineHotkeyEntry<
  const T extends AdapterHotkeyInput,
>(definition: {
  /** A chord, a sequence, a hotkey object, or an app hotkey */
  hotkey: IfTypeParameter<
    T,
    MaybeGetter<T | null | undefined>,
    KnownHotkey<T, MaybeGetter<T | null | undefined>>
  >
  /** The function to call when the hotkey is pressed */
  callback: HotkeyCallback<
    IfTypeParameter<T, HotkeyCallbackContext, AdapterCallbackContextFor<T>>
  >
  /** Per-hotkey options (merged on top of commonOptions) */
  options?: IfTypeParameter<
    T,
    MaybeGetter<CreateHotkeyOptions>,
    MaybeGetter<
      [T] extends [AppHotkey]
        ? CreateAppHotkeyOptions<Extract<T, AppHotkey>>
        : CreateHotkeyOptionsFor<T>
    >
  >
}): Readonly<CreateHotkeyDefinition> {
  return definition as never
}

/**
 * Registers definitions in an effect. With an element, every hotkey listens on
 * that element; otherwise each uses its own target (document by default).
 */
function bindHotkeys(
  hotkeys: MaybeGetter<ReadonlyArray<CreateHotkeyDefinition>>,
  commonOptions: MaybeGetter<CreateHotkeyCommonOptions>,
  element?: HTMLElement,
) {
  const context = getHotkeysContext()
  const appHotkeys = createAppHotkeysSource(context)
  const bindings = createHotkeyBindings({ afterDelegatedHandlers: true })

  $effect(() => {
    if (typeof document === 'undefined') {
      return
    }
    // Track app hotkeys so registrations move with custom hotkeys.
    appHotkeys.subscribe()
    const definitions = resolveMaybeGetter(hotkeys).map(
      (definition) =>
        ({
          hotkey: resolveMaybeGetter(definition.hotkey),
          callback: definition.callback,
          options: definition.options
            ? resolveMaybeGetter(definition.options)
            : undefined,
        }) as AdapterHotkeyDefinition<CreateHotkeyTarget | HTMLElement>,
    )
    bindings.update(
      prepareHotkeyDefinitions(definitions, {
        appHotkeysStore: appHotkeys.store,
        defaults: context?.defaultOptions.hotkey,
        commonOptions: element
          ? { ...resolveMaybeGetter(commonOptions), target: element }
          : resolveMaybeGetter(commonOptions),
        resolveTarget: element ? () => element : undefined,
      }),
    )
  })

  return bindings
}

/**
 * Svelte function for registering several hotkeys at once on the document:
 * chords, sequences, and app hotkeys. Pass getters for reactive values. Use
 * `createHotkeysAttachment` for element-scoped hotkeys.
 *
 * Options merge in this order: provider defaults, app hotkey declaration,
 * commonOptions, per-hotkey options. Each option applies only to the kinds
 * that support it. Unbound app hotkeys, empty sequences, and `undefined`,
 * `null`, or `''` hotkeys register nothing.
 *
 * @example
 * ```svelte
 * <script lang="ts">
 *   createHotkeys([
 *     { hotkey: 'Mod+S', callback: () => save() },
 *     { hotkey: ['G', 'G'], callback: () => scrollToTop(), options: { timeout: 500 } },
 *   ])
 * </script>
 * ```
 */
export function createHotkeys(
  hotkeys: MaybeGetter<ReadonlyArray<CreateHotkeyDefinition>>,
  commonOptions: MaybeGetter<CreateHotkeyCommonOptions> = {},
): void {
  const bindings = bindHotkeys(hotkeys, commonOptions)
  // Unlike onDestroy, an effect teardown also runs when an $effect.root that
  // owns these hotkeys is destroyed.
  $effect(() => () => bindings.destroy())
}

/**
 * Create an attachment for element-scoped hotkeys: chords, sequences, and app
 * hotkeys listen on the attached element.
 *
 * @example
 * ```svelte
 * <script lang="ts">
 *   const editorKeys = createHotkeysAttachment([
 *     { hotkey: 'Mod+S', callback: () => save() },
 *     { hotkey: ['G', 'G'], callback: () => scrollToTop() },
 *   ])
 * </script>
 *
 * <div tabindex="0" {@attach editorKeys}>Editor content</div>
 * ```
 */
export function createHotkeysAttachment(
  hotkeys: MaybeGetter<ReadonlyArray<CreateHotkeyDefinition>>,
  commonOptions: MaybeGetter<CreateHotkeyCommonOptions> = {},
): Attachment<HTMLElement> {
  return (element) => {
    const bindings = bindHotkeys(hotkeys, commonOptions, element)
    return () => bindings.destroy()
  }
}
