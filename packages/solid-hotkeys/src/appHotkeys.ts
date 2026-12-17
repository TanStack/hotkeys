import {
  bindCustomHotkeyActions,
  requireAppHotkeysStore,
} from '@tanstack/hotkeys/adapter'
import { createMemo, untrack } from 'solid-js'
import { createHotkeyRegistrations } from './createHotkeyRegistrations'
import { useAppHotkeysStoreSource } from './defaultOptions'
import type {
  CustomHotkeyActions,
  CustomHotkeys,
  RegisteredAppHotkeyListItem,
  RegisteredAppHotkeys,
} from '@tanstack/hotkeys'

function useRequiredStore(name: string) {
  const source = useAppHotkeysStoreSource()
  const message = `${name} requires a HotkeysProvider with an appHotkeys prop`
  // Checked once, so a missing provider throws at the call. `store` below
  // stays reactive, so this read doesn't need to track.
  const initial = untrack(() => requireAppHotkeysStore(source.store, message))
  return {
    // The nearest provider's store, which changes if a nested provider gets
    // its app hotkeys later.
    store: () => requireAppHotkeysStore(source.store ?? initial, message),
    state: source.state,
  }
}

/**
 * Returns an accessor for the effective app hotkeys from `HotkeysProvider`,
 * typed by `Register`: each declaration with the user's custom hotkey applied.
 *
 * @example
 * ```tsx
 * const appHotkeys = useAppHotkeys()
 * createHotkey(() => appHotkeys()['doc.save'], () => save())
 * ```
 */
export function useAppHotkeys(): () => RegisteredAppHotkeys {
  const { store, state } = useRequiredStore('useAppHotkeys')
  return createMemo(() => {
    state()
    return store().appHotkeys
  })
}

/**
 * Lists the catalog in object key order, with array index IDs first in ascending order.
 * Call the accessor to read rows with
 * `appHotkey` and `status`. A shortcut without a binding is `unbound`. A
 * bound shortcut with no registration is `inactive`.
 */
export function createAppHotkeyList(): () => Array<RegisteredAppHotkeyListItem> {
  const { store, state } = useRequiredStore('createAppHotkeyList')
  const registrations = createHotkeyRegistrations()
  return createMemo(() => {
    state()
    return store().getList(registrations())
  })
}

/** Custom hotkey state and actions returned by `useCustomHotkeys`. */
export interface UseCustomHotkeysResult extends CustomHotkeyActions {
  /** The user's hotkeys that differ from the defaults. */
  customHotkeys: () => CustomHotkeys
}

/**
 * Read and update saved overrides. Pass the recorder's `context` to
 * `findConflicts` and `setCustomHotkey`. Save the complete
 * `onCustomHotkeysChange` snapshot so resets persist.
 */
export function useCustomHotkeys(): UseCustomHotkeysResult {
  const { store, state } = useRequiredStore('useCustomHotkeys')
  return {
    customHotkeys: createMemo(() => {
      state()
      return store().customHotkeys
    }),
    ...bindCustomHotkeyActions(store),
  }
}
