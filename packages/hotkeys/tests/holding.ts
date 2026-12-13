import type { HotkeyHintState } from '../src/hint-store'

/** The hint state while these keys are held, with the delay passed. */
export function holding(...heldKeys: Array<string>): HotkeyHintState {
  return { mode: 'matching', heldKeys, startedSequences: [], focusChanges: 0 }
}
