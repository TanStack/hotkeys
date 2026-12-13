import { getKeyStateTracker } from '@tanstack/hotkeys'
import { resolveMaybeGetter } from '@tanstack/hotkeys/adapter'
import { select } from './utils'
import type { IndividualKey, MaybeGetter } from '@tanstack/hotkeys'
import type { EmberHotkeyState } from './types'

/**
 * Read `.value` to check whether the key is down. Pass a getter for a tracked
 * key. For Caps Lock state use `useKeyLockState`.
 */
export function useKeyHold(
  owner: object,
  key: MaybeGetter<IndividualKey>,
): EmberHotkeyState<boolean> {
  const tracker = getKeyStateTracker()
  return select(owner, tracker.store, () =>
    tracker.isKeyHeld(resolveMaybeGetter(key)),
  )
}
