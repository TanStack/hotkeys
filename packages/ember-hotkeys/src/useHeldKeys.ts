import { getKeyStateTracker } from '@tanstack/hotkeys'
import { select } from './utils'
import type { EmberHotkeyState } from './types'

/**
 * Read held key names through `.value`. Pass the component as owner so
 * destruction releases the subscription.
 */
export function useHeldKeys(owner: object): EmberHotkeyState<Array<string>> {
  return select(owner, getKeyStateTracker().store, (state) => state.heldKeys)
}
