import { resolveMaybeGetter } from '@tanstack/hotkeys/adapter'
import { createHotkeys } from './createHotkeys'
import type {
  AppHotkey,
  HotkeyCallback,
  HotkeyCallbackContext,
  IfTypeParameter,
  KnownHotkey,
  MaybeGetter,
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
} from '@tanstack/hotkeys/adapter'

/**
 * The element to listen on. A `null` or `undefined` target skips
 * registration, so pass an accessor such as `() => ({ target: element() })`
 * for elements that attach after mount. Omit `target` for the document.
 */
export type CreateHotkeyTarget = Target | null

/** Options shared by chords and sequences. */
export type CreateHotkeyOptions = AdapterHotkeyOptions<CreateHotkeyTarget>

/** Options for a chord such as `'Mod+S'`. */
export type CreateHotkeyChordOptions = AdapterChordOptions<CreateHotkeyTarget>

/** Options for a sequence such as `['G', 'G']`. */
export type CreateHotkeySequenceOptions =
  AdapterSequenceOptions<CreateHotkeyTarget>

/** Options applied to every hotkey, such as provider defaults. Each applies to the kinds that support it. */
export type CreateHotkeyCommonOptions = AdapterCommonOptions<CreateHotkeyTarget>

/** The options type for a hotkey: chord options for chords, sequence options for sequences. */
export type CreateHotkeyOptionsFor<T> = AdapterOptionsFor<T, CreateHotkeyTarget>

/** Call-site options for an app hotkey, typed by its declared default kind. */
export type CreateAppHotkeyOptions<T extends AppHotkey = AppHotkey> =
  AdapterAppHotkeyOptions<T, CreateHotkeyTarget>

/**
 * Solid primitive for registering a hotkey: a chord such as `'Mod+S'`, a
 * sequence such as `['G', 'G']`, or an app hotkey from `defineAppHotkeys`.
 * The hotkey and options may be accessors.
 *
 * Chords accept `requireReset`; sequences accept `timeout`. A one-step
 * sequence registers as its chord. An app hotkey uses its effective hotkey
 * from `HotkeysProvider` (including the user's custom hotkey) and its
 * declared meta and options, and registers nothing while unbound.
 * `undefined`, `null`, or `''` registers nothing, for an optional shortcut.
 *
 * Bind the intended character, such as `?` for Help. Use physical codes only
 * for fixed key positions.
 *
 * @example
 * ```tsx
 * createHotkey('Mod+S', () => save())
 * createHotkey(['G', 'G'], () => scrollToTop(), { timeout: 500 })
 * createHotkey('Escape', () => close(), () => ({ enabled: isOpen() }))
 * ```
 */
export function createHotkey<const T extends AdapterHotkeyInput>(
  hotkey: IfTypeParameter<
    T,
    MaybeGetter<T | null | undefined>,
    KnownHotkey<T, MaybeGetter<T | null | undefined>>
  >,
  callback: HotkeyCallback<
    IfTypeParameter<T, HotkeyCallbackContext, AdapterCallbackContextFor<T>>
  >,
  options?: IfTypeParameter<
    T,
    MaybeGetter<CreateHotkeyOptions>,
    MaybeGetter<
      [T] extends [AppHotkey]
        ? CreateAppHotkeyOptions<Extract<T, AppHotkey>>
        : CreateHotkeyOptionsFor<T>
    >
  >,
): void
export function createHotkey(
  hotkey: MaybeGetter<RegisterableHotkey | AppHotkey | null | undefined>,
  callback: HotkeyCallback,
  options: MaybeGetter<CreateHotkeyCommonOptions> = {},
): void {
  createHotkeys(
    () =>
      [
        {
          hotkey: resolveMaybeGetter(hotkey),
          callback,
          options: resolveMaybeGetter(options),
        },
      ] as never,
  )
}
