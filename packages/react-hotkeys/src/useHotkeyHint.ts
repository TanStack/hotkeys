'use client'

import {
  getHotkeyManager,
  getKeyStateTracker,
  isAppHotkey,
  matchesHeldModifiers,
  resolveAppHotkey,
} from '@tanstack/hotkeys'
import { canHintedHotkeyFire } from '@tanstack/hotkeys/adapter'
import { useAppHotkeysStoreState } from './_appHotkeysStore'
import { useSelector } from './_useSelector'
import type {
  AppHotkey,
  HeldModifierOptions,
  IfTypeParameter,
  KnownHotkey,
  RegisterableHotkey,
} from '@tanstack/hotkeys'
import type { AdapterHotkeyInput } from '@tanstack/hotkeys/adapter'

/**
 * Returns a boolean indicating whether held modifiers reveal this shortcut.
 * The hint shows only while the hotkey can fire: some registration of it is
 * enabled and in an active scope. An app hotkey matches its registrations by
 * id and uses its effective hotkey (false while unbound). No hotkey
 * (`undefined`, `null`, or `''`) returns false.
 * Uses the nonempty-subset/AltGr rules of `matchesHeldModifiers`; `exact`
 * requires every modifier. A sequence reveals its hint from its first step.
 * Only visibility changes cause a rerender. This helper does not register a shortcut. A hotkey on an element counts only while focus is inside it.
 */
export function useHotkeyHint<const T extends AdapterHotkeyInput>(
  hotkey: IfTypeParameter<
    T,
    RegisterableHotkey | AppHotkey | null | undefined,
    KnownHotkey<T, T | null | undefined>
  >,
  options?: HeldModifierOptions,
): boolean
export function useHotkeyHint(
  hotkey: RegisterableHotkey | AppHotkey | null | undefined,
  options: HeldModifierOptions = {},
): boolean {
  const store = useAppHotkeysStoreState()
  const resolved = isAppHotkey(hotkey)
    ? resolveAppHotkey(hotkey, store).hotkey
    : hotkey
  const manager = getHotkeyManager()
  // The hotkey the label shows must be able to fire, not just an alternate.
  const active = useSelector(manager.registrations, () =>
    canHintedHotkeyFire(hotkey, options, store),
  )
  const held = useSelector(
    getKeyStateTracker().store,
    (state) =>
      resolved !== null &&
      matchesHeldModifiers(resolved, state.heldKeys, options),
  )
  return active && held
}
