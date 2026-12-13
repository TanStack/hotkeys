import { registerDestructor } from '@ember/destroyable'
import {
  getPublishedAppHotkeysStore,
  subscribePublishedAppHotkeys,
} from '@tanstack/hotkeys/adapter'
import { trackedVersion } from './tracked'
import type { AppHotkeysStore, HotkeySetting } from '@tanstack/hotkeys'
import type { Store } from '@tanstack/hotkeys/adapter'
import type { DefaultHotkeysOptions, EmberHotkeySetting } from './types'

/** Reads the merged defaults behind each `createHotkeysScope` result. */
export const scopeDefaults = new WeakMap<object, () => DefaultHotkeysOptions>()

export function select<T, TSelected>(
  owner: object,
  store: Pick<Store<T>, 'state' | 'subscribe'>,
  selector: (value: T) => TSelected,
) {
  const state = trackedVersion()
  let last: TSelected | undefined
  // Invalidate consumers only when the selected value changes. The getter
  // still runs the selector while tracking, so getter inputs stay tracked.
  const subscription = store.subscribe(() => {
    const next = selector(store.state)
    if (!Object.is(next, last)) {
      last = next
      state.version++
    }
  })
  registerDestructor(owner, () => subscription.unsubscribe())
  return {
    get value() {
      void state.version
      return (last = selector(store.state))
    },
  }
}

/** A tracked `value` that reads and sets an app-wide setting. */
export function selectSetting<T>(
  owner: object,
  setting: HotkeySetting<T>,
): EmberHotkeySetting<T> {
  const state = select(owner, setting.store, (value) => value)
  return {
    get value() {
      return state.value
    },
    set value(next) {
      setting.set(() => next)
    },
  }
}

/**
 * Returns the store published by `provideAppHotkeys`. Reading it tracks app
 * hotkey and custom hotkey changes for the owner's lifetime.
 */
export function trackPublishedAppHotkeys(
  owner: object,
): () => AppHotkeysStore | null {
  const state = trackedVersion()
  registerDestructor(
    owner,
    subscribePublishedAppHotkeys(() => {
      state.version++
    }),
  )
  return () => {
    void state.version
    return getPublishedAppHotkeysStore()
  }
}
