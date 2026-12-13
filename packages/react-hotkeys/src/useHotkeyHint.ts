'use client'

import { getHotkeyHintStore, getHotkeyManager } from '@tanstack/hotkeys'
import { definedOptions, isHotkeyHintVisible } from '@tanstack/hotkeys/adapter'
import { useDefaultHotkeysOptions } from './HotkeysProvider'
import { useAppHotkeysStoreState } from './_appHotkeysStore'
import { useSelector } from './_useSelector'
import type {
  AppHotkey,
  HotkeyHintOptions,
  IfTypeParameter,
  KnownHotkey,
  RegisterableHotkey,
} from '@tanstack/hotkeys'
import type {
  AdapterHotkeyInput,
  AdapterWrapperHotkey,
} from '@tanstack/hotkeys/adapter'

/**
 * Returns whether this shortcut's hint shows. By default it shows while the
 * user holds one of its modifiers, or after they start its sequence until the
 * sequence's `timeout` ends, and only while the hotkey can fire: some
 * registration of it is enabled, in an active scope, and has focus inside its
 * `target`. `delay` (default `250`) is how long it waits first, so a shortcut
 * the user already knows shows none. The hint mode, from
 * `useHotkeyHintMode`, can show hints at all times or never.
 *
 * An app hotkey matches its registrations by id and uses its effective hotkey
 * (false while unbound). No hotkey (`undefined`, `null`, or `''`) returns
 * false. Held modifiers follow the nonempty-subset/AltGr rules of
 * `matchesHeldModifiers`; `exact` requires every modifier. Options default to
 * the provider's `defaultOptions.hotkeyHint`. Only visibility changes cause a
 * rerender. This helper does not register a shortcut.
 *
 * @example
 * ```tsx
 * const showHint = useHotkeyHint('Mod+S')
 * const showAtOnce = useHotkeyHint('Mod+S', { delay: 0 })
 * ```
 */
export function useHotkeyHint<const T extends AdapterHotkeyInput>(
  hotkey: IfTypeParameter<
    T,
    AdapterWrapperHotkey,
    KnownHotkey<T, T | null | undefined>
  >,
  options?: HotkeyHintOptions,
): boolean
export function useHotkeyHint(
  hotkey: RegisterableHotkey | AppHotkey | null | undefined,
  options?: HotkeyHintOptions,
): boolean {
  const appHotkeysStore = useAppHotkeysStoreState()
  const merged = definedOptions<HotkeyHintOptions>(
    useDefaultHotkeysOptions().hotkeyHint,
    options,
  )
  const hints = getHotkeyHintStore(merged.delay)
  const isVisible = () =>
    isHotkeyHintVisible(hotkey, hints.get(), merged, appHotkeysStore)
  // Read again when either store changes. Both selections are booleans, so
  // only a hint that shows or hides re-renders.
  const registered = useSelector(getHotkeyManager().registrations, isVisible)
  const revealed = useSelector(hints, isVisible)
  return registered && revealed
}
