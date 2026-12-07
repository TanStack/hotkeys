import { flushSync } from 'octane'
// Octane 0.31 exports this only from its internal entry. Its public `act` is
// async, and these tests flush synchronously.
import { drainPassiveEffects } from 'octane/internal/client'

/** Runs pending passive effects, commits, then runs the effects that commit queued. */
export function flush() {
  drainPassiveEffects()
  flushSync(() => {})
  drainPassiveEffects()
}
