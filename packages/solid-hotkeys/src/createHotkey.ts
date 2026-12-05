import { resolveMaybeGetter } from '@tanstack/hotkeys/adapter'
import { createHotkeys } from './createHotkeys'
import type {
  AppHotkey,
  Hotkey,
  HotkeyCallback,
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
  AdapterWrapperHotkey,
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
 * @example
 * ```tsx
 * createHotkey('Mod+S', () => save())
 * createHotkey(['G', 'G'], () => scrollToTop(), { timeout: 500 })
 * createHotkey('Escape', () => close(), () => ({ enabled: isOpen() }))
 * ```
 */
export function createHotkey<const T extends AdapterHotkeyInput>(
  hotkey: KnownHotkey<T, MaybeGetter<T | null | undefined>>,
  callback: HotkeyCallback<AdapterCallbackContextFor<T>>,
  options?: MaybeGetter<
    [T] extends [AppHotkey]
      ? CreateAppHotkeyOptions<Extract<T, AppHotkey>>
      : CreateHotkeyOptionsFor<T>
  >,
): void
// For a hotkey whose type is a type parameter, as in a wrapper. The signature
// above can't check one. This one takes the options every kind shares. A
// getter can't return a hotkey object here, because an object a getter returns
// is not checked for unknown keys.
export function createHotkey(
  hotkey: AdapterWrapperHotkey<
    MaybeGetter<Hotkey | AppHotkey | null | undefined>
  >,
  callback: HotkeyCallback,
  options?: MaybeGetter<CreateHotkeyOptions>,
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
