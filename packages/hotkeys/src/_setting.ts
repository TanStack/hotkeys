import { createStore } from './_store'
import type { Store } from './_store'

/**
 * An app-wide value, such as the hint mode, that a setter and any number of
 * providers can write. The last write wins. A provider's write lasts until the
 * provider unmounts or clears it, which brings back the write before it.
 */
export interface HotkeySetting<T> {
  /** The current value. */
  readonly store: Store<T>
  /** Sets the value, or updates it from the current one. */
  set: (value: T | ((current: T) => T)) => void
  /**
   * Writes a provider's value, or withdraws its write with `undefined`. Does
   * not call `onSet` listeners, because the value came from the app.
   */
  hold: (owner: object, value: T | undefined) => void
  /** Calls `listener` after `set` changes the value. Returns an unsubscribe function. */
  onSet: (listener: (value: T) => void) => () => void
}

export function createSetting<T extends string | boolean>(
  initial: T,
): HotkeySetting<T> {
  const store = createStore<T>(initial)
  /** Standing writes by writer, oldest first. */
  const writes = new Map<object, T>()
  const listeners = new Set<(value: T) => void>()
  const write = (owner: object, value: T | undefined) => {
    writes.delete(owner)
    if (value !== undefined) writes.set(owner, value)
    store.setState(() => [...writes.values()].pop() ?? initial)
  }
  return {
    store,
    set(value) {
      const previous = store.state
      const next = typeof value === 'function' ? value(previous) : value
      // `writes` itself is the key of the setter, its one writer without an owner.
      write(writes, next)
      if (next !== previous) {
        for (const listener of [...listeners]) listener(next)
      }
    },
    hold: write,
    onSet(listener) {
      // A new function each time, because two providers can pass the same one.
      const entry = (value: T) => listener(value)
      listeners.add(entry)
      return () => {
        listeners.delete(entry)
      }
    },
  }
}
