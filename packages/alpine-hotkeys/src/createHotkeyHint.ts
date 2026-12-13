import {
  getHotkeyHintStore,
  getHotkeyManager,
  isAppHotkey,
} from '@tanstack/hotkeys'
import {
  definedOptions,
  isHotkeyHintVisible,
  resolveMaybeGetter,
} from '@tanstack/hotkeys/adapter'
import type {
  AppHotkey,
  HotkeyHintOptions,
  MaybeGetter,
  RegisterableHotkey,
} from '@tanstack/hotkeys'
import type { HotkeysScope } from './scope'

export function createHotkeyHint(
  scope: HotkeysScope,
  hotkey: MaybeGetter<RegisterableHotkey | AppHotkey | null | undefined>,
  options?: MaybeGetter<HotkeyHintOptions>,
) {
  const getOptions = () =>
    definedOptions<HotkeyHintOptions>(
      scope.defaultOptions().hotkeyHint,
      resolveMaybeGetter(options),
    )
  // Tracks registration, enabled, and scope changes.
  const registrations = scope.select(
    getHotkeyManager().registrations,
    (state) => state,
  )
  return scope.select(getHotkeyHintStore(getOptions().delay), (state) => {
    const value = resolveMaybeGetter(hotkey)
    // Read the reactive sources first, so Alpine tracks them. Only app hotkeys
    // read the published store.
    void registrations.value
    const appHotkeysStore = isAppHotkey(value) ? scope.appHotkeys() : null
    // App hotkeys use their effective hotkey.
    return isHotkeyHintVisible(value, state, getOptions(), appHotkeysStore)
  })
}
