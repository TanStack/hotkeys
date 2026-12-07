import { flushSync } from 'octane'
// Octane 0.31 moved these test helpers out of the public entry
import { drainPassiveEffects } from 'octane/internal/client'

/** Runs pending passive effects, commits, then runs the effects that commit queued. */
export function flush() {
  drainPassiveEffects()
  flushSync(() => {})
  drainPassiveEffects()
}
