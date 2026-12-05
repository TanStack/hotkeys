import { getHotkeyManager, getKeyStateTracker } from '@tanstack/hotkeys'
import { isHotkeyHintVisible } from '@tanstack/hotkeys/adapter'
import { computed, toValue } from 'vue'
import { useAppHotkeysStoreSource } from './defaultOptions'
import { useStoreSelector } from './useStoreSelector'
import type {
  AppHotkey,
  HeldModifierOptions,
  IfTypeParameter,
  KnownHotkey,
  RegisterableHotkey,
} from '@tanstack/hotkeys'
import type { AdapterHotkeyInput } from '@tanstack/hotkeys/adapter'
import type { ComputedRef, MaybeRefOrGetter } from 'vue'

/**
 * Returns a computed ref indicating whether held modifiers reveal this shortcut.
 * The hint shows only while the hotkey can fire: some registration of it is
 * enabled and in an active scope. Pass refs or getters to track changing
 * hotkeys and options. A sequence reveals its hint from its first step, and
 * an app hotkey matches its registrations by id and uses its effective hotkey
 * (false while unbound). No hotkey (`undefined`, `null`, or `''`) returns
 * false. This helper does not register a shortcut. A hotkey on an element counts only while focus is inside it.
 */
export function useHotkeyHint<const T extends AdapterHotkeyInput>(
  hotkey: IfTypeParameter<
    T,
    MaybeRefOrGetter<T | null | undefined>,
    KnownHotkey<T, MaybeRefOrGetter<T | null | undefined>>
  >,
  options?: MaybeRefOrGetter<HeldModifierOptions>,
): ComputedRef<boolean>
export function useHotkeyHint(
  hotkey: MaybeRefOrGetter<RegisterableHotkey | AppHotkey | null | undefined>,
  options: MaybeRefOrGetter<HeldModifierOptions> = {},
): ComputedRef<boolean> {
  const appHotkeys = useAppHotkeysStoreSource()
  // Tracks registration, enabled, and scope changes.
  const registrations = useStoreSelector(
    getHotkeyManager().registrations,
    (state) => state,
  )
  const held = useStoreSelector(
    getKeyStateTracker().store,
    (state) => state.heldKeys,
  )
  return computed(() => {
    void appHotkeys.state.value
    void registrations.value
    return isHotkeyHintVisible(
      toValue(hotkey),
      held.value,
      toValue(options),
      appHotkeys.store,
    )
  })
}
