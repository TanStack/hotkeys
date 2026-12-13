import { getHotkeyHintStore, getHotkeyManager } from '@tanstack/hotkeys'
import { definedOptions, isHotkeyHintVisible } from '@tanstack/hotkeys/adapter'
import { createSubscriber } from 'svelte/reactivity'
import { getHotkeysContext } from './HotkeysCtx.js'
import { keepHintStoreRunning, resolveMaybeGetter } from './internal.svelte.js'
import type {
  AppHotkey,
  AppHotkeysStore,
  HotkeyHintOptions,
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
 * Returns an object with a reactive `visible` getter for whether this
 * shortcut's hint shows. By default it shows while the user holds one of its
 * modifiers, or after they start its sequence until the sequence's `timeout`
 * ends, and only while the hotkey can fire: some registration of it is
 * enabled, in an active scope, and has focus inside its `target`. `delay`
 * (default `250`) is how long it waits first, so a shortcut the user already
 * knows shows none. The hint mode, from `getHotkeyHintMode`, can show hints at
 * all times or never.
 *
 * Pass getters to track changing hotkeys and options. `delay` is read once,
 * during component initialization. An app hotkey matches its registrations by
 * id and uses its effective hotkey (false while unbound). No hotkey
 * (`undefined`, `null`, or `''`) returns false. Options default to the
 * provider's `defaultOptions.hotkeyHint`. This helper does not register a
 * shortcut.
 *
 * @example
 * ```svelte
 * <script lang="ts">
 *   const hint = getHotkeyHint('Mod+S')
 *   const hintAtOnce = getHotkeyHint('Mod+S', { delay: 0 })
 * </script>
 *
 * {#if hint.visible}<kbd>{formatForDisplay('Mod+S')}</kbd>{/if}
 * ```
 */
export function getHotkeyHint<const T extends AdapterHotkeyInput>(
  hotkey: IfTypeParameter<
    T,
    MaybeGetter<T | null | undefined>,
    KnownHotkey<T, MaybeGetter<T | null | undefined>>
  >,
  options?: MaybeGetter<HotkeyHintOptions>,
): SvelteHotkeyHint
export function getHotkeyHint(
  hotkey: MaybeGetter<RegisterableHotkey | AppHotkey | null | undefined>,
  options?: MaybeGetter<HotkeyHintOptions>,
): SvelteHotkeyHint {
  const manager = getHotkeyManager()
  const context = getHotkeysContext()
  const getOptions = () =>
    definedOptions<HotkeyHintOptions>(
      context?.defaultOptions.hotkeyHint,
      resolveMaybeGetter(options),
    )
  const hints = keepHintStoreRunning(getHotkeyHintStore(getOptions().delay))
  // Read each time: a provider creates its store when its app hotkeys arrive.
  const getStore = () => context?.appHotkeysStore ?? null
  // Resolve current reactive arguments without caching a stale hotkey.
  const read = () =>
    isHotkeyHintVisible(
      resolveMaybeGetter(hotkey),
      hints.state,
      getOptions(),
      getStore(),
    )
  let previous = false
  // Notify Svelte only when visibility changes, not for every change of a registration.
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
      const revealed = hints.subscribe(check)
      const registrations = manager.registrations.subscribe(check)
      const custom = store?.store.subscribe(check)
      return () => {
        revealed.unsubscribe()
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
