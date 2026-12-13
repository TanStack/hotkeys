import { computed, untracked } from '@angular/core'
import { getHotkeyHintStore, getHotkeyManager } from '@tanstack/hotkeys'
import {
  definedOptions,
  isHotkeyHintVisible,
  resolveMaybeGetter,
} from '@tanstack/hotkeys/adapter'
import { injectSelector } from './_injectSelector'
import { runOutsideZone } from './_zone'
import { injectHotkeysContext } from './hotkeys-provider'
import type { Signal } from '@angular/core'
import type {
  AppHotkey,
  HotkeyHintOptions,
  IfTypeParameter,
  KnownHotkey,
  MaybeGetter,
  RegisterableHotkey,
} from '@tanstack/hotkeys'
import type { AdapterHotkeyInput } from '@tanstack/hotkeys/adapter'

/**
 * Returns a signal of whether this shortcut's hint shows. By default it shows
 * while the user holds one of its modifiers, or after they start its sequence
 * until the sequence's `timeout` ends, and only while the hotkey can fire:
 * some registration of it is enabled, in an active scope, and has focus inside
 * its `target`. `delay` (default `250`) is how long it waits first, so a
 * shortcut the user already knows shows none. The hint mode, from
 * `injectHotkeyHintMode`, can show hints at all times or never.
 *
 * Pass getters to track changing hotkeys and options. `delay` is read once,
 * when the hint is injected. An app hotkey matches its registrations by id and
 * uses its effective hotkey (false while unbound). No hotkey (`undefined`,
 * `null`, or `''`) returns false. Options default to the provider's
 * `defaultOptions.hotkeyHint`. This helper does not register a shortcut.
 *
 * @example
 * ```ts
 * @Component({
 *   template: `@if (showHint()) { <kbd>{{ formatForDisplay('Mod+S') }}</kbd> }`,
 * })
 * export class SaveHint {
 *   formatForDisplay = injectFormatForDisplay()
 *   showHint = injectHotkeyHint('Mod+S')
 * }
 * ```
 */
export function injectHotkeyHint<const T extends AdapterHotkeyInput>(
  hotkey: IfTypeParameter<
    T,
    MaybeGetter<T | null | undefined>,
    KnownHotkey<T, MaybeGetter<T | null | undefined>>
  >,
  options?: MaybeGetter<HotkeyHintOptions>,
): Signal<boolean>
export function injectHotkeyHint(
  hotkey: MaybeGetter<RegisterableHotkey | AppHotkey | null | undefined>,
  options?: MaybeGetter<HotkeyHintOptions>,
): Signal<boolean> {
  const context = injectHotkeysContext()
  const getOptions = () =>
    definedOptions<HotkeyHintOptions>(
      context.defaultOptions.hotkeyHint,
      resolveMaybeGetter(options),
    )
  // Tracks registration, enabled, and scope changes.
  const registrations = injectSelector(
    getHotkeyManager().registrations,
    (state) => state,
  )
  const hints = runOutsideZone(() =>
    injectSelector(
      getHotkeyHintStore(untracked(getOptions).delay),
      (state) => state,
    ),
  )
  return computed(() => {
    context.appHotkeysState()
    registrations()
    return isHotkeyHintVisible(
      resolveMaybeGetter(hotkey),
      hints(),
      getOptions(),
      context.appHotkeysStore,
    )
  })
}
