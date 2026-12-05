import { getHotkeyManager, getKeyStateTracker } from '@tanstack/hotkeys'
import { isHotkeyHintVisible } from '@tanstack/hotkeys/adapter'
import { createSubscriber } from 'svelte/reactivity'
import { getHotkeysContext } from './HotkeysCtx.js'
import { resolveMaybeGetter } from './internal.svelte.js'
import type {
  AppHotkey,
  AppHotkeysStore,
  HeldModifierOptions,
  IfTypeParameter,
  KnownHotkey,
  RegisterableHotkey,
} from '@tanstack/hotkeys'
import type { AdapterHotkeyInput } from '@tanstack/hotkeys/adapter'
import type { MaybeGetter } from './internal.svelte.js'

export interface SvelteHotkeyHint {
  readonly visible: boolean
}

/**
 * Returns an object with a reactive `visible` getter indicating whether held
 * modifiers reveal this shortcut. The hint shows only while the hotkey can
 * fire: some registration of it is enabled and in an active scope. Pass
 * getters to track changing hotkeys and options. A sequence reveals its hint
 * from its first step, and an app hotkey matches its registrations by id and
 * uses its effective hotkey (false while unbound). No hotkey (`undefined`,
 * `null`, or `''`) returns false. This helper does not register a shortcut. A hotkey on an element counts only while focus is inside it.
 */
export function getHotkeyHint<const T extends AdapterHotkeyInput>(
  hotkey: IfTypeParameter<
    T,
    MaybeGetter<T | null | undefined>,
    KnownHotkey<T, MaybeGetter<T | null | undefined>>
  >,
  options?: MaybeGetter<HeldModifierOptions>,
): SvelteHotkeyHint
export function getHotkeyHint(
  hotkey: MaybeGetter<RegisterableHotkey | AppHotkey | null | undefined>,
  options: MaybeGetter<HeldModifierOptions> = {},
): SvelteHotkeyHint {
  const tracker = getKeyStateTracker()
  const manager = getHotkeyManager()
  const context = getHotkeysContext()
  // Read each time: a provider creates its store when its app hotkeys arrive.
  const getStore = () => context?.appHotkeysStore ?? null
  // Resolve current reactive arguments without caching a stale hotkey.
  const read = () =>
    isHotkeyHintVisible(
      resolveMaybeGetter(hotkey),
      tracker.store.state.heldKeys,
      resolveMaybeGetter(options),
      getStore(),
    )
  let previous = false
  // Notify Svelte only when visibility changes, not for every unrelated held key.
  const track = (store: AppHotkeysStore | null) =>
    createSubscriber((update) => {
      previous = read()
      const check = () => {
        const next = read()
        if (next !== previous) {
          previous = next
          update()
        }
      }
      const keys = tracker.store.subscribe(check)
      const registrations = manager.registrations.subscribe(check)
      const custom = store?.store.subscribe(check)
      return () => {
        keys.unsubscribe()
        registrations.unsubscribe()
        custom?.unsubscribe()
      }
    })
  // One subscriber for each store, so a store that arrives later is tracked.
  const withoutStore = track(null)
  const subscribers = new WeakMap<AppHotkeysStore, () => void>()
  const subscribe = () => {
    const store = getStore()
    if (!store) return withoutStore()
    let tracked = subscribers.get(store)
    if (!tracked) subscribers.set(store, (tracked = track(store)))
    tracked()
  }
  return {
    /** Reads visibility and subscribes the current reactive consumer when needed. */
    get visible() {
      subscribe()
      previous = read()
      return previous
    },
  }
}
