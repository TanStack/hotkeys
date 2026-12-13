import { publishAppHotkeysStore } from '@tanstack/hotkeys'
import { activateHotkeysProviderScope } from '@tanstack/hotkeys/adapter'
import { untrack } from 'svelte'
import { createSubscriber } from 'svelte/reactivity'
import type {
  AppHotkeys,
  AppHotkeysStore,
  CustomHotkeys,
  HotkeyPlatform,
  HotkeySetting,
  getHotkeyHintStore,
} from '@tanstack/hotkeys'

export type { MaybeGetter } from '@tanstack/hotkeys'
export { resolveMaybeGetter } from '@tanstack/hotkeys/adapter'

interface SubscribableStore<TState> {
  state: TState
  subscribe: (
    listener: () => void,
  ) => (() => void) | { unsubscribe: () => void }
}

export function createStoreSubscriber<TState>(
  store: SubscribableStore<TState>,
): () => void {
  return createSubscriber((update) => {
    const subscription = store.subscribe(update)

    return typeof subscription === 'function'
      ? subscription
      : () => subscription.unsubscribe()
  })
}

/**
 * The nearest provider's app hotkeys store, read from the context each time.
 * A provider creates its store when its app hotkeys arrive, which can be after
 * a hotkey is created. `subscribe` makes the current reactive consumer re-run
 * when app hotkeys or custom hotkeys change.
 */
export function createAppHotkeysSource(
  context: { readonly appHotkeysStore: AppHotkeysStore | null } | null,
): { readonly store: AppHotkeysStore | null; subscribe: () => void } {
  const subscribers = new WeakMap<AppHotkeysStore, () => void>()
  return {
    get store() {
      return context?.appHotkeysStore ?? null
    },
    subscribe() {
      const store = context?.appHotkeysStore
      if (!store) return
      let subscribe = subscribers.get(store)
      if (!subscribe) {
        subscribe = createStoreSubscriber(store.store)
        subscribers.set(store, subscribe)
      }
      subscribe()
    },
  }
}

/**
 * Keeps a provider's own app hotkeys store current while the component is
 * mounted: publishes it for devtools, and applies changed declarations, saved
 * custom hotkeys and platform.
 */
export function syncAppHotkeysStore(
  getStore: () => AppHotkeysStore | null,
  getOptions: () => {
    appHotkeys?: AppHotkeys
    customHotkeys?: CustomHotkeys | null
    platform?: HotkeyPlatform
  },
): void {
  // Derived, so an effect runs again only when its own value changes, not for
  // every option the getters read.
  const store = $derived(getStore())
  const appHotkeys = $derived(getOptions().appHotkeys)
  const customHotkeys = $derived(getOptions().customHotkeys)
  const platform = $derived(getOptions().platform)
  // Publish the store so devtools can list declared hotkeys.
  $effect(() => (store ? publishAppHotkeysStore(store) : undefined))
  // Keep declarations current (for example after hot module replacement).
  $effect(() => {
    if (appHotkeys) store?.setAppHotkeys(appHotkeys)
  })
  // Apply the platform and saved custom hotkeys whose value changes, such as
  // data that loads after the first render.
  $effect(() => {
    store?.setOptions({ customHotkeys, platform })
  })
}

/**
 * Activates a provider's scope while the component is mounted, and again
 * whenever the key from `getHotkeysProviderScopeKey` changes.
 */
export function activateScopeWhileMounted(getKey: () => string | null): void {
  const key = $derived(getKey())
  $effect(() => (key ? activateHotkeysProviderScope(key) : undefined))
}

/**
 * Writes a provider option to an app-wide setting while the component is
 * mounted, and calls `onSet` after the setter changes it. An `undefined` value
 * writes nothing.
 */
export function holdSettingWhileMounted<T>(
  setting: HotkeySetting<T>,
  getValue: () => T | undefined,
  onSet: (value: T) => void,
): void {
  // Identifies this provider's write.
  const owner = {}
  const value = $derived(getValue())
  $effect(() => {
    const next = value
    // The write calls the setting's subscribers, whose reads are not ours.
    untrack(() => setting.hold(owner, next))
  })
  // Apart from the write, so a new value replaces the old one directly.
  $effect(() => {
    const unsubscribe = setting.onSet(onSet)
    return () => {
      unsubscribe()
      setting.hold(owner, undefined)
    }
  })
}

/** An app-wide setting. Read or assign `value`. */
export interface SvelteHotkeySetting<T> {
  value: T
}

/** A reactive `value` that reads and sets an app-wide setting. */
export function createSettingState<T>(
  setting: HotkeySetting<T>,
): SvelteHotkeySetting<T> {
  const subscribe = createStoreSubscriber(setting.store)
  return {
    get value() {
      subscribe()
      return setting.store.state
    },
    set value(next) {
      setting.set(() => next)
    },
  }
}

/**
 * Subscribes to a hint store while the component is mounted. The store follows
 * keys only while something subscribes, and code that runs outside an effect,
 * such as an event handler, reads a hint without subscribing.
 */
export function keepHintStoreRunning<
  T extends ReturnType<typeof getHotkeyHintStore>,
>(store: T): T {
  try {
    $effect(() => {
      const subscription = store.subscribe(() => {})
      return () => subscription.unsubscribe()
    })
  } catch {
    // Created outside a component, such as in a module. Effects that read the
    // hint subscribe on their own.
  }
  return store
}
