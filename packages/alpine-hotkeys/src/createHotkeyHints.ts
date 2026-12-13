import { getHotkeyHintStore, getHotkeyManager } from '@tanstack/hotkeys'
import {
  definedOptions,
  getVisibleHotkeyHints,
  resolveMaybeGetter,
} from '@tanstack/hotkeys/adapter'
import type {
  HotkeyHintOptions,
  HotkeyRegistrationsResult,
  MaybeGetter,
} from '@tanstack/hotkeys'
import type { HotkeysScope } from './scope'

export function createHotkeyHints(
  scope: HotkeysScope,
  options?: MaybeGetter<Omit<HotkeyHintOptions, 'platform'>>,
): HotkeyRegistrationsResult {
  const getOptions = () =>
    definedOptions<HotkeyHintOptions>(
      scope.defaultOptions().hotkeyHint,
      resolveMaybeGetter(options),
    )
  const registrations = scope.select(
    getHotkeyManager().registrations,
    (state) => state,
  )
  const hints = scope.select(
    getHotkeyHintStore(getOptions().delay),
    (state) => {
      void registrations.value
      return getVisibleHotkeyHints(state, getOptions())
    },
  )
  return {
    get hotkeys() {
      return hints.value
    },
  }
}
