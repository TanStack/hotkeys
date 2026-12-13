import { getKeyStateTracker } from '@tanstack/hotkeys'
import { resolveMaybeGetter } from '@tanstack/hotkeys/adapter'
import { createMemo } from 'solid-js'
import { useSelector } from './_useSelector'
import type { IndividualKey, MaybeGetter } from '@tanstack/hotkeys'

/**
 * Returns an accessor for whether the key is down. For the toggled state of
 * Caps Lock, use `createKeyLockState`.
 *
 * @param key - The key to check (e.g., 'Shift', 'Control', 'A') - can be an accessor function
 * @returns Signal accessor that returns true if the key is currently held down
 *
 * @example
 * ```tsx
 * function ShiftIndicator() {
 *   const isShiftHeld = createKeyHold('Shift')
 *
 *   return (
 *     <div style={{ opacity: isShiftHeld() ? 1 : 0.5 }}>
 *       {isShiftHeld() ? 'Shift is pressed!' : 'Press Shift'}
 *     </div>
 *   )
 * }
 * ```
 *
 * @example
 * ```tsx
 * function ModifierIndicators() {
 *   const ctrl = createKeyHold('Control')
 *   const shift = createKeyHold('Shift')
 *   const alt = createKeyHold('Alt')
 *
 *   return (
 *     <div>
 *       <span style={{ opacity: ctrl() ? 1 : 0.3 }}>Ctrl</span>
 *       <span style={{ opacity: shift() ? 1 : 0.3 }}>Shift</span>
 *       <span style={{ opacity: alt() ? 1 : 0.3 }}>Alt</span>
 *     </div>
 *   )
 * }
 * ```
 */
export function createKeyHold(key: MaybeGetter<IndividualKey>): () => boolean {
  const tracker = getKeyStateTracker()
  const heldKeysSelector = useSelector(tracker.store, (state) => state.heldKeys)

  return createMemo(() => {
    // Reading the held keys reruns this when they change.
    heldKeysSelector()
    return tracker.isKeyHeld(resolveMaybeGetter(key))
  })
}
