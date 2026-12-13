'use client'

import { getKeyStateTracker } from '@tanstack/hotkeys'
import { useSelector } from './_useSelector'
import type { IndividualKey } from '@tanstack/hotkeys'

/**
 * Returns whether the key is down. For the toggled state of Caps Lock, use
 * `useKeyLockState`.
 *
 * @param key - The key to check (e.g., 'Shift', 'Control', 'A')
 * @returns True if the key is currently held down
 *
 * @example
 * ```tsx
 * function ShiftIndicator() {
 *   const isShiftHeld = useKeyHold('Shift')
 *
 *   return (
 *     <div style={{ opacity: isShiftHeld ? 1 : 0.5 }}>
 *       {isShiftHeld ? 'Shift is pressed!' : 'Press Shift'}
 *     </div>
 *   )
 * }
 * ```
 *
 * @example
 * ```tsx
 * function ModifierIndicators() {
 *   const ctrl = useKeyHold('Control')
 *   const shift = useKeyHold('Shift')
 *   const alt = useKeyHold('Alt')
 *
 *   return (
 *     <div>
 *       <span style={{ opacity: ctrl ? 1 : 0.3 }}>Ctrl</span>
 *       <span style={{ opacity: shift ? 1 : 0.3 }}>Shift</span>
 *       <span style={{ opacity: alt ? 1 : 0.3 }}>Alt</span>
 *     </div>
 *   )
 * }
 * ```
 */
export function useKeyHold(key: IndividualKey): boolean {
  const tracker = getKeyStateTracker()

  return useSelector(tracker.store, () => tracker.isKeyHeld(key))
}
