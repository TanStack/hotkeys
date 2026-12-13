import { splitSlot, subSlot } from './internal'
import { useHotkeys } from './useHotkeys'
import type {
  AppHotkey,
  HotkeyCallback,
  HotkeyCallbackContext,
  IfTypeParameter,
  KnownHotkey,
  RegisterableHotkey,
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
  RefTarget,
} from '@tanstack/hotkeys/adapter'
import type { UseHotkeyDefinition } from './useHotkeys'

/**
 * A ref object, element, document, or window to listen on. A `null` or
 * `undefined` target, or a ref that is still unset, waits for the element.
 */
export type UseHotkeyTarget = RefTarget

/** Options shared by chords and sequences. */
export type UseHotkeyOptions = AdapterHotkeyOptions<UseHotkeyTarget>

/** Options for a chord such as `'Mod+S'`. */
export type UseHotkeyChordOptions = AdapterChordOptions<UseHotkeyTarget>

/** Options for a sequence such as `['G', 'G']`. */
export type UseHotkeySequenceOptions = AdapterSequenceOptions<UseHotkeyTarget>

/** Options applied to every hotkey, such as provider defaults. Each applies to the kinds that support it. */
export type UseHotkeyCommonOptions = AdapterCommonOptions<UseHotkeyTarget>

/** The options type for a hotkey: chord options for chords, sequence options for sequences. */
export type UseHotkeyOptionsFor<T> = AdapterOptionsFor<T, UseHotkeyTarget>

/** Call-site options for an app hotkey, typed by its declared default kind. */
export type UseAppHotkeyOptions<T extends AppHotkey = AppHotkey> =
  AdapterAppHotkeyOptions<T, UseHotkeyTarget>

/**
 * Registers one hotkey: a chord such as `'Mod+S'`, a sequence such as
 * `['G', 'G']`, or an app hotkey from `defineAppHotkeys`. The callback and
 * options are refreshed after every commit. `undefined`, `null`, or `''`
 * registers nothing, for an optional shortcut.
 *
 * Bind the intended character, such as `?` for Help. Use physical codes only
 * for fixed key positions. Call the hook in a compiled component. Use
 * `enabled` to pause it while mounted.
 */
export function useHotkey<const T extends AdapterHotkeyInput>(
  hotkey: IfTypeParameter<
    T,
    AdapterWrapperHotkey,
    KnownHotkey<T, T | null | undefined>
  >,
  callback: HotkeyCallback<
    IfTypeParameter<T, HotkeyCallbackContext, AdapterCallbackContextFor<T>>
  >,
  options?: IfTypeParameter<
    T,
    UseHotkeyOptions,
    [T] extends [AppHotkey]
      ? UseAppHotkeyOptions<Extract<T, AppHotkey>>
      : UseHotkeyOptionsFor<T>
  >,
): void
export function useHotkey(
  hotkey: RegisterableHotkey | AppHotkey | null | undefined,
  callback: HotkeyCallback,
  ...rest: [options?: UseHotkeyCommonOptions, slot?: symbol]
): void {
  const [args, slot] = splitSlot(rest)
  const register = useHotkeys as (
    definitions: ReadonlyArray<UseHotkeyDefinition>,
    options: undefined,
    slot: symbol,
  ) => void
  register(
    [
      {
        hotkey,
        callback,
        options: args[0] as UseHotkeyCommonOptions | undefined,
      } as UseHotkeyDefinition,
    ],
    undefined,
    subSlot(slot, 'hotkey'),
  )
}
