import { useHotkeys } from './useHotkeys'
import type {
  AppHotkey,
  HotkeyCallback,
  HotkeyCallbackContextFor,
  KnownHotkey,
  RegisterableHotkey,
  Target,
} from '@tanstack/hotkeys'
import type {
  AdapterAppHotkeyOptions,
  AdapterChordOptions,
  AdapterCommonOptions,
  AdapterHotkeyOptions,
  AdapterOptionsFor,
  AdapterSequenceOptions,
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

/** Lets `enabled` be a ref or getter. */
type WithReactiveEnabled<TOptions> = Omit<TOptions, 'enabled'> & {
  /** Whether the hotkey is active. Can be a ref, getter, or boolean. Defaults to true. */
  enabled?: MaybeRefOrGetter<boolean>
}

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
export type UseHotkeyOptionsFor<T extends RegisterableHotkey> =
  WithReactiveEnabled<AdapterOptionsFor<T, UseHotkeyTarget>>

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
// The plain-hotkey overload comes first. While TypeScript tries an overload it
// fixes the return type of a getter such as `() => 'Mod+S'`, and the app-hotkey
// overload would fix it to `string`, which no later overload accepts.
export function useHotkey<const T extends RegisterableHotkey>(
  hotkey: KnownHotkey<T, MaybeRefOrGetter<T | null | undefined>>,
  callback: HotkeyCallback<HotkeyCallbackContextFor<T>>,
  options?: MaybeRefOrGetter<UseHotkeyOptionsFor<T>>,
): void
export function useHotkey<T extends AppHotkey>(
  hotkey: MaybeRefOrGetter<T | null | undefined>,
  callback: HotkeyCallback,
  options?: MaybeRefOrGetter<UseAppHotkeyOptions<T>>,
): void
export function useHotkey(
  hotkey: MaybeRefOrGetter<RegisterableHotkey | AppHotkey | null | undefined>,
  callback: HotkeyCallback,
  options: MaybeRefOrGetter<UseHotkeyCommonOptions> = {},
): void {
  useHotkeys([{ hotkey, callback, options } as never])
}
