import { getKeyStateTracker } from '@tanstack/hotkeys'
import { select, subSlot } from './internal'

/** Maps held key names to physical codes. If both Shift keys are held, `Shift` shows only the one pressed last. */
export function useHeldKeyCodes(): Record<string, string>
export function useHeldKeyCodes(slot?: symbol): Record<string, string> {
  return select(
    getKeyStateTracker().store,
    (state) => state.heldCodes,
    subSlot(slot, 'held-codes'),
  )
}
