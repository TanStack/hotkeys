import {
  createHotkeys,
  createHotkeysAttachment,
} from './createHotkeys.svelte.js'
import type {
  AppHotkey,
  Hotkey,
  HotkeyCallback,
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
} from '@tanstack/hotkeys/adapter'
import type { Attachment } from 'svelte/attachments'
import type { MaybeGetter } from './internal.svelte.js'

/** The document or window to listen on. Use an attachment for elements. */
export type CreateHotkeyTarget = Document | Window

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
 * Svelte function for registering a hotkey on the document: a chord such as
 * `'Mod+S'`, a sequence such as `['G', 'G']`, or an app hotkey from
 * `defineAppHotkeys`. Pass getters for reactive values. Use
 * `createHotkeyAttachment` for element-scoped hotkeys.
 *
 * Chords accept `requireReset`; sequences accept `timeout`. A one-step
 * sequence registers as its chord. An app hotkey uses its effective hotkey
 * from `HotkeysProvider` (including the user's custom hotkey) and its
 * declared meta and options, and registers nothing while unbound.
 * `undefined`, `null`, or `''` registers nothing, for an optional shortcut.
 *
 * @example
 * ```svelte
 * <script lang="ts">
 *   createHotkey('Mod+S', () => save())
 *   createHotkey(['G', 'G'], () => scrollToTop(), { timeout: 500 })
 *   createHotkey('Escape', () => close(), () => ({ enabled: isOpen }))
 * </script>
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
  createHotkeys([{ hotkey, callback, options } as never])
}

/**
 * Create an attachment for an element-scoped hotkey: a chord, a sequence, or
 * an app hotkey that listens on the attached element. `undefined`, `null`,
 * or `''` registers nothing, for an optional shortcut.
 *
 * @example
 * ```svelte
 * <script lang="ts">
 *   const saveKey = createHotkeyAttachment('Mod+S', () => save())
 * </script>
 *
 * <div tabindex="0" {@attach saveKey}>Editor content</div>
 * ```
 */
export function createHotkeyAttachment<const T extends AdapterHotkeyInput>(
  hotkey: KnownHotkey<T, MaybeGetter<T | null | undefined>>,
  callback: HotkeyCallback<AdapterCallbackContextFor<T>>,
  options?: MaybeGetter<
    [T] extends [AppHotkey]
      ? CreateAppHotkeyOptions<Extract<T, AppHotkey>>
      : CreateHotkeyOptionsFor<T>
  >,
): Attachment<HTMLElement>
// For a hotkey whose type is a type parameter, as in a wrapper. The signature
// above can't check one. This one takes the options every kind shares. A
// getter can't return a hotkey object here, because an object a getter returns
// is not checked for unknown keys.
export function createHotkeyAttachment(
  hotkey: AdapterWrapperHotkey<
    MaybeGetter<Hotkey | AppHotkey | null | undefined>
  >,
  callback: HotkeyCallback,
  options?: MaybeGetter<CreateHotkeyOptions>,
): Attachment<HTMLElement>
export function createHotkeyAttachment(
  hotkey: MaybeGetter<RegisterableHotkey | AppHotkey | null | undefined>,
  callback: HotkeyCallback,
  options: MaybeGetter<CreateHotkeyCommonOptions> = {},
): Attachment<HTMLElement> {
  return createHotkeysAttachment([{ hotkey, callback, options } as never])
}
