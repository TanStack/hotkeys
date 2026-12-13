import { resolveMaybeGetter } from '@tanstack/hotkeys/adapter'
import { injectHotkeys } from './injectHotkeys'
import type { ElementRef, Signal } from '@angular/core'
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
 * The element to listen on: an element, an `ElementRef`, or a signal of
 * either, such as `viewChild<ElementRef>('panel')`. A `null` or `undefined`
 * target, or a signal of either, skips registration until the element exists.
 * Omit `target` for the document.
 */
export type InjectHotkeyTarget =
  | Target
  | ElementRef<Target>
  | Signal<Target | ElementRef<Target> | null | undefined>
  | null

/** Options shared by chords and sequences. */
export type InjectHotkeyOptions = AdapterHotkeyOptions<InjectHotkeyTarget>

/** Options for a chord such as `'Mod+S'`. */
export type InjectHotkeyChordOptions = AdapterChordOptions<InjectHotkeyTarget>

/** Options for a sequence such as `['G', 'G']`. */
export type InjectHotkeySequenceOptions =
  AdapterSequenceOptions<InjectHotkeyTarget>

/** Options applied to every hotkey, such as provider defaults. Each applies to the kinds that support it. */
export type InjectHotkeyCommonOptions = AdapterCommonOptions<InjectHotkeyTarget>

/** The options type for a hotkey: chord options for chords, sequence options for sequences. */
export type InjectHotkeyOptionsFor<T> = AdapterOptionsFor<T, InjectHotkeyTarget>

/** Call-site options for an app hotkey, typed by its declared default kind. */
export type InjectAppHotkeyOptions<T extends AppHotkey = AppHotkey> =
  AdapterAppHotkeyOptions<T, InjectHotkeyTarget>

/**
 * Angular inject-based API for registering a hotkey: a chord such as
 * `'Mod+S'`, a sequence such as `['G', 'G']`, or an app hotkey from
 * `defineAppHotkeys`. The hotkey and options may be getters that read signals.
 *
 * Chords accept `requireReset`; sequences accept `timeout`. A one-step
 * sequence registers as its chord. An app hotkey uses its effective hotkey
 * from `provideHotkeys` (including the user's custom hotkey) and its declared
 * meta and options, and registers nothing while unbound. A hotkey of
 * `undefined`, `null`, or `''` registers nothing, for an optional shortcut
 * such as `() => this.shortcut()`; when it changes to a hotkey, it registers.
 *
 * Bind the intended character, such as `?` for Help. Use physical codes only
 * for fixed key positions. Call in an injection context. Pass the `viewChild`
 * signal as `target` for a view that mounts later.
 *
 * @example
 * ```ts
 * @Component({ ... })
 * export class EditorComponent {
 *   constructor() {
 *     injectHotkey('Mod+S', () => this.save())
 *     injectHotkey(['G', 'G'], () => this.scrollToTop(), { timeout: 500 })
 *     injectHotkey('Escape', () => this.close(), () => ({ enabled: this.isOpen() }))
 *   }
 * }
 * ```
 */
export function injectHotkey<const T extends AdapterHotkeyInput>(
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
    MaybeGetter<InjectHotkeyOptions>,
    MaybeGetter<
      [T] extends [AppHotkey]
        ? InjectAppHotkeyOptions<Extract<T, AppHotkey>>
        : InjectHotkeyOptionsFor<T>
    >
  >,
): void
export function injectHotkey(
  hotkey: MaybeGetter<RegisterableHotkey | AppHotkey | null | undefined>,
  callback: HotkeyCallback,
  options: MaybeGetter<InjectHotkeyCommonOptions> = {},
): void {
  injectHotkeys(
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
