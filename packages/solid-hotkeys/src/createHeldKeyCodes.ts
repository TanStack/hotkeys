import { getKeyStateTracker } from '@tanstack/hotkeys'
import { useSelector } from './_useSelector'

/**
 * SolidJS primitive that returns a signal of a map from currently held key names to their physical `event.code` values.
 *
 * If both Shift keys are held, `Shift` shows only the last one pressed
 * (`ShiftLeft` or `ShiftRight`).
 *
 * This primitive subscribes to the global KeyStateTracker.
 *
 * @returns Signal accessor for record mapping normalized key names to their `event.code` values
 *
 * @example
 * ```tsx
 * function KeyDebugDisplay() {
 *   const heldKeys = createHeldKeys()
 *   const heldCodes = createHeldKeyCodes()
 *
 *   return (
 *     <div>
 *       <For each={heldKeys()}>
 *         {(key) => (
 *           <kbd>
 *             {key} <small>{heldCodes()[key]}</small>
 *           </kbd>
 *         )}
 *       </For>
 *     </div>
 *   )
 * }
 * ```
 */
export function createHeldKeyCodes(): () => Record<string, string> {
  const tracker = getKeyStateTracker()
  return useSelector(tracker.store, (state) => state.heldCodes)
}
