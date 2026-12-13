import {
  bindCustomHotkeyActions,
  requireAppHotkeysStore,
} from '@tanstack/hotkeys/adapter'
import { getHotkeysContext } from './HotkeysCtx.js'
import { getHotkeyRegistrations } from './getHotkeyRegistrations.svelte.js'
import { createAppHotkeysSource } from './internal.svelte.js'
import type {
  CustomHotkeyActions,
  CustomHotkeys,
  RegisteredAppHotkeyListItem,
  RegisteredAppHotkeys,
} from '@tanstack/hotkeys'

function requireStore(name: string) {
  const source = createAppHotkeysSource(getHotkeysContext())
  const message = `${name} requires a HotkeysProvider with appHotkeys`
  const initial = source.store
  requireAppHotkeysStore(initial, message)
  return {
    // The nearest provider's store, which changes if a nested provider gets
    // its app hotkeys later.
    store: () => requireAppHotkeysStore(source.store ?? initial, message),
    subscribe: source.subscribe,
  }
}

export interface SvelteAppHotkeys {
  /** Effective app hotkeys: each declaration with the user's custom hotkey applied. */
  readonly current: RegisteredAppHotkeys
}

/**
 * Read `.current` inside a getter to follow changes to the user's bindings.
 * Requires a `HotkeysProvider` with an `appHotkeys` catalog.
 *
 * @example
 * ```svelte
 * <script lang="ts">
 *   const appHotkeys = getAppHotkeys()
 *   createHotkey(() => appHotkeys.current['doc.save'], () => save())
 * </script>
 * ```
 */
export function getAppHotkeys(): SvelteAppHotkeys {
  const { store, subscribe } = requireStore('getAppHotkeys')
  return {
    get current() {
      subscribe()
      return store().appHotkeys
    },
  }
}

export interface SvelteAppHotkeyList {
  /** Every app hotkey with its live status, in object key order (array index IDs first, in ascending order). */
  readonly current: Array<RegisteredAppHotkeyListItem>
}

/**
 * Lists the catalog in object key order, with array index IDs first in ascending order.
 * Read `.current` reactively for rows
 * with `appHotkey` and `status`. A shortcut without a binding is `unbound`. A
 * bound shortcut with no registration is `inactive`.
 */
export function getAppHotkeyList(): SvelteAppHotkeyList {
  const { store, subscribe } = requireStore('getAppHotkeyList')
  const registrations = getHotkeyRegistrations()
  return {
    get current() {
      subscribe()
      return store().getList(registrations.hotkeys)
    },
  }
}

export interface SvelteCustomHotkeys extends CustomHotkeyActions {
  /** The user's hotkeys that differ from the defaults. */
  readonly current: CustomHotkeys
}

/**
 * Read and update saved overrides. Pass the recorder's `context` to
 * `findConflicts` and `setCustomHotkey`. Save the complete
 * `onCustomHotkeysChange` snapshot so resets persist.
 */
export function getCustomHotkeys(): SvelteCustomHotkeys {
  const { store, subscribe } = requireStore('getCustomHotkeys')
  return {
    get current() {
      subscribe()
      return store().customHotkeys
    },
    ...bindCustomHotkeyActions(store),
  }
}
