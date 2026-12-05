import { useHotkeys } from './useHotkeys'
import type {
  AppHotkey,
  Hotkey,
  HotkeyCallback,
  KnownHotkey,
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
  AdapterWrapperHotkey,
} from '@tanstack/hotkeys/adapter'
import type { ComponentPublicInstance, MaybeRefOrGetter } from 'vue'

/**
 * The element to listen on: a ref, getter, element, or component instance,
 * such as a template ref on a component, which listens on its root element.
 * A target that resolves to `null` or `undefined`, or a component without a
 * single root element, skips registration until it is set. Omit it for the
 * document.
 */
export type UseHotkeyTarget = MaybeRefOrGetter<
  Target | ComponentPublicInstance | null | undefined
>

/**
 * Lets `enabled` be a ref or getter. Applied to each member of a union, so a
 * hotkey per platform that mixes chords and sequences keeps both kinds'
 * options.
 */
type WithReactiveEnabled<TOptions> = TOptions extends unknown
  ? Omit<TOptions, 'enabled'> & {
      /** Whether the hotkey is active. Can be a ref, getter, or boolean. Defaults to true. */
      enabled?: MaybeRefOrGetter<boolean>
    }
  : never

/** Options shared by chords and sequences. */
export type UseHotkeyOptions = WithReactiveEnabled<
  AdapterHotkeyOptions<UseHotkeyTarget>
>

/** Options for a chord such as `'Mod+S'`. */
export type UseHotkeyChordOptions = WithReactiveEnabled<
  AdapterChordOptions<UseHotkeyTarget>
>

/** Options for a sequence such as `['G', 'G']`. */
export type UseHotkeySequenceOptions = WithReactiveEnabled<
  AdapterSequenceOptions<UseHotkeyTarget>
>

/** Options applied to every hotkey, such as provider defaults. Each applies to the kinds that support it. */
export type UseHotkeyCommonOptions = WithReactiveEnabled<
  AdapterCommonOptions<UseHotkeyTarget>
>

/** The options type for a hotkey: chord options for chords, sequence options for sequences. */
export type UseHotkeyOptionsFor<T> = WithReactiveEnabled<
  AdapterOptionsFor<T, UseHotkeyTarget>
>

/** Call-site options for an app hotkey, typed by its declared default kind. */
export type UseAppHotkeyOptions<T extends AppHotkey = AppHotkey> =
  WithReactiveEnabled<AdapterAppHotkeyOptions<T, UseHotkeyTarget>>

/**
 * Vue composable for registering a hotkey: a chord such as `'Mod+S'`, a
 * sequence such as `['G', 'G']`, or an app hotkey from `defineAppHotkeys`.
 * The hotkey and options may be refs or getters.
 *
 * Chords accept `requireReset`; sequences accept `timeout`. A one-step
 * sequence registers as its chord. An app hotkey uses its effective hotkey
 * from `HotkeysProvider` (including the user's custom hotkey) and its
 * declared meta and options, and registers nothing while unbound.
 * `undefined`, `null`, or `''` registers nothing, for an optional shortcut.
 *
 * @example
 * ```ts
 * useHotkey('Mod+S', () => save())
 * useHotkey(['G', 'G'], () => scrollToTop(), { timeout: 500 })
 * useHotkey('Escape', () => close(), { enabled: isOpen })
 * ```
 */
export function useHotkey<const T extends AdapterHotkeyInput>(
  hotkey: KnownHotkey<T, MaybeRefOrGetter<T | null | undefined>>,
  callback: HotkeyCallback<AdapterCallbackContextFor<T>>,
  options?: MaybeRefOrGetter<
    [T] extends [AppHotkey]
      ? UseAppHotkeyOptions<Extract<T, AppHotkey>>
      : UseHotkeyOptionsFor<T>
  >,
): void
// For a hotkey whose type is a type parameter, as in a wrapper. The signature
// above can't check one. This one takes the options every kind shares. A
// getter can't return a hotkey object here, because an object a getter returns
// is not checked for unknown keys.
export function useHotkey(
  hotkey: AdapterWrapperHotkey<
    MaybeRefOrGetter<Hotkey | AppHotkey | null | undefined>
  >,
  callback: HotkeyCallback,
  options?: MaybeRefOrGetter<UseHotkeyOptions>,
): void
export function useHotkey(
  hotkey: MaybeRefOrGetter<RegisterableHotkey | AppHotkey | null | undefined>,
  callback: HotkeyCallback,
  options: MaybeRefOrGetter<UseHotkeyCommonOptions> = {},
): void {
  useHotkeys([{ hotkey, callback, options } as never])
}
