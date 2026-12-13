import { getHotkeyHintStore, getHotkeyManager } from '@tanstack/hotkeys'
import { definedOptions, isHotkeyHintVisible } from '@tanstack/hotkeys/adapter'
import { computed, toValue } from 'vue'
import {
  useAppHotkeysStoreSource,
  useDefaultHotkeysOptionsSource,
} from './defaultOptions'
import { useStoreSelector } from './useStoreSelector'
import type {
  AppHotkey,
  HotkeyHintOptions,
  IfTypeParameter,
  KnownHotkey,
  RegisterableHotkey,
} from '@tanstack/hotkeys'
import type { AdapterHotkeyInput } from '@tanstack/hotkeys/adapter'
import type { ComputedRef, MaybeRefOrGetter } from 'vue'

/**
 * Returns a computed ref of whether this shortcut's hint shows. By default it
 * shows while the user holds one of its modifiers, or after they start its
 * sequence until the sequence's `timeout` ends, and only while the hotkey can
 * fire: some registration of it is enabled, in an active scope, and has focus
 * inside its `target`. `delay` (default `250`) is how long it waits first, so
 * a shortcut the user already knows shows none. The hint mode, from
 * `useHotkeyHintMode`, can show hints at all times or never.
 *
 * Pass refs or getters to track changing hotkeys and options. `delay` is read
 * once, in setup. An app hotkey matches its registrations by id and uses its
 * effective hotkey (false while unbound). No hotkey (`undefined`, `null`, or
 * `''`) returns false. Options default to the provider's
 * `defaultOptions.hotkeyHint`. This helper does not register a shortcut.
 *
 * @example
 * ```ts
 * const showHint = useHotkeyHint('Mod+S')
 * const showAtOnce = useHotkeyHint('Mod+S', { delay: 0 })
 * ```
 */
export function useHotkeyHint<const T extends AdapterHotkeyInput>(
  hotkey: IfTypeParameter<
    T,
    MaybeRefOrGetter<T | null | undefined>,
    KnownHotkey<T, MaybeRefOrGetter<T | null | undefined>>
  >,
  options?: MaybeRefOrGetter<HotkeyHintOptions>,
): ComputedRef<boolean>
export function useHotkeyHint(
  hotkey: MaybeRefOrGetter<RegisterableHotkey | AppHotkey | null | undefined>,
  options?: MaybeRefOrGetter<HotkeyHintOptions>,
): ComputedRef<boolean> {
  const appHotkeys = useAppHotkeysStoreSource()
  const defaultOptions = useDefaultHotkeysOptionsSource()
  const getOptions = () =>
    definedOptions<HotkeyHintOptions>(
      defaultOptions().hotkeyHint,
      toValue(options),
    )
  // Tracks registration, enabled, and scope changes.
  const registrations = useStoreSelector(
    getHotkeyManager().registrations,
    (state) => state,
  )
  const hints = useStoreSelector(
    getHotkeyHintStore(getOptions().delay),
    (state) => state,
  )
  return computed(() => {
    void appHotkeys.state.value
    void registrations.value
    return isHotkeyHintVisible(
      toValue(hotkey),
      hints.value,
      getOptions(),
      appHotkeys.store,
    )
  })
}
