'use client'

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

/**
 * A React ref, element, document, or window to listen on. A `null` or
 * `undefined` target, or a ref that is still unset, waits for the element.
 */
export type UseHotkeyTarget = RefTarget<
  React.RefObject<HTMLElement | null | undefined>
>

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

/**
 * Options for an app hotkey at the call site. `meta` comes from the declaration.
 * Kind-specific options follow the declared default: `requireReset` for a chord,
 * `timeout` for a sequence, both for an app hotkey without a default. If the
 * user rebinds it to the other kind, options for the old kind no longer apply.
 */
export type UseAppHotkeyOptions<T extends AppHotkey = AppHotkey> =
  AdapterAppHotkeyOptions<T, UseHotkeyTarget>

/**
 * React hook for registering a hotkey: a chord such as `'Mod+S'`, a sequence
 * such as `['G', 'G']`, or an app hotkey from `defineAppHotkeys`.
 *
 * For a help shortcut, bind `'?'`. The spelling `'Shift+/'` is invalid because
 * layouts differ. Reserve physical codes for fixed key positions.
 *
 * The hook unregisters on unmount. Use `enabled` when the component stays
 * mounted but its shortcut is temporarily unavailable. For a local shortcut,
 * pass the ref as `target` so the hook can read it after render. Reading
 * `ref.current` during render can pass a stale element or null.
 *
 * The callback and options sync on every render, so callbacks that reference
 * React state always see the latest values. `enabled: false` keeps the registration
 * (visible in devtools) and only suppresses firing.
 *
 * Chords accept `requireReset`; sequences accept `timeout`. A one-step
 * sequence registers as its chord. An app hotkey uses its effective hotkey
 * from `HotkeysProvider` (including the user's custom hotkey) and its declared
 * meta and options, and registers nothing while unbound.
 *
 * Options merge in this order: provider defaults, app hotkey declaration,
 * call-site options.
 *
 * @param hotkey - A chord string, RawHotkeyChord object, sequence, hotkey object
 *   with a `default`, platforms, and `alternates`, or app hotkey.
 *   `undefined`, `null`, or `''` registers nothing, for an optional shortcut.
 * @param callback - The function to call when the hotkey is pressed
 * @param options - Options for the hotkey behavior
 *
 * @example
 * ```tsx
 * function Editor() {
 *   const [count, setCount] = useState(0)
 *
 *   useHotkey('Mod+S', () => save(count))
 *   useHotkey(['G', 'G'], () => scrollToTop(), { timeout: 500 })
 *   useHotkey('Escape', () => close(), { enabled: isOpen })
 * }
 * ```
 *
 * @example
 * ```tsx
 * function Toolbar() {
 *   const appHotkeys = useAppHotkeys()
 *   useHotkey(appHotkeys['doc.save'], () => save())
 * }
 * ```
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
  options?: UseHotkeyCommonOptions,
): void {
  useHotkeys([{ hotkey, callback, options } as never])
}
