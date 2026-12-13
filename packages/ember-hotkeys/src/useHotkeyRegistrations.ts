import { getHotkeyManager } from '@tanstack/hotkeys'
import { getHotkeyRegistrationViews } from '@tanstack/hotkeys/adapter'
import { select } from './utils'
import type { HotkeyRegistrationsResult } from '@tanstack/hotkeys'

/**
 * Read mounted registrations through `.hotkeys`. Pass the component as owner
 * for cleanup. Use `useAppHotkeyList` to include unmounted actions.
 */
export function useHotkeyRegistrations(
  owner: object,
): HotkeyRegistrationsResult {
  const hotkeys = select(owner, getHotkeyManager().registrations, (state) =>
    getHotkeyRegistrationViews(state),
  )
  return {
    get hotkeys() {
      return hotkeys.value
    },
  }
}
