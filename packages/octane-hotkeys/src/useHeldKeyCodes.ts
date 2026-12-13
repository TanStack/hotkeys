import { getKeyStateTracker } from '@tanstack/hotkeys'
import { select, subSlot } from './internal'

/** Maps held key names to physical codes. Read the entry for `Shift` to distinguish `ShiftLeft` from `ShiftRight`. */
export function useHeldKeyCodes(): Record<string, string>
export function useHeldKeyCodes(slot?: symbol): Record<string, string> {
  return select(
    getKeyStateTracker().store,
    (state) => state.heldCodes,
    subSlot(slot, 'held-codes'),
  )
}
