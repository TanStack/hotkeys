import { getKeyStateTracker } from '@tanstack/hotkeys'
import { select } from './utils'
import type { EmberHotkeyState } from './types'

/**
 * Read `.value` to map held key names to physical codes, such as `ShiftLeft`.
 */
export function useHeldKeyCodes(
  owner: object,
): EmberHotkeyState<Record<string, string>> {
  return select(owner, getKeyStateTracker().store, (state) => state.heldCodes)
}
