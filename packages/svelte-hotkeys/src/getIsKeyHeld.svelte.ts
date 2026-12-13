import { getKeyStateTracker } from '@tanstack/hotkeys'
import { createStoreSubscriber } from './internal.svelte.js'
import type { IndividualKey } from '@tanstack/hotkeys'

export interface SvelteHeldKeyState {
  readonly held: boolean
}

class HeldKeyState implements SvelteHeldKeyState {
  #tracker = getKeyStateTracker()
  #key: IndividualKey
  #subscribe = createStoreSubscriber(this.#tracker.store)

  constructor(key: IndividualKey) {
    this.#key = key
  }

  get held(): boolean {
    this.#subscribe()
    return this.#tracker.isKeyHeld(this.#key)
  }
}

/**
 * Read `.held` reactively to check whether the key is down. For the toggled
 * state of Caps Lock, use `getKeyLockState`.
 *
 * @param key - The key to check (e.g., 'Shift', 'Control', 'A')
 * @returns Object with a reactive `held` property
 *
 * @example
 * ```svelte
 * <script>
 *   import { getIsKeyHeld } from '@tanstack/svelte-hotkeys'
 *
 *   const isShiftHeld = getIsKeyHeld('Shift')
 * </script>
 *
 * <div>
 *   {isShiftHeld.held ? 'Shift is pressed!' : 'Press Shift'}
 * </div>
 * ```
 *
 * @example
 * ```svelte
 * <script>
 *   import { getIsKeyHeld } from '@tanstack/svelte-hotkeys'
 *
 *   const isCtrlHeld = getIsKeyHeld('Control')
 *   const isShiftHeld = getIsKeyHeld('Shift')
 *   const isAltHeld = getIsKeyHeld('Alt')
 * </script>
 *
 * <div>
 *   <span style:opacity={isCtrlHeld.held ? 1 : 0.3}>Ctrl</span>
 *   <span style:opacity={isShiftHeld.held ? 1 : 0.3}>Shift</span>
 *   <span style:opacity={isAltHeld.held ? 1 : 0.3}>Alt</span>
 * </div>
 * ```
 */

export function getIsKeyHeld(key: IndividualKey): SvelteHeldKeyState {
  return new HeldKeyState(key)
}
