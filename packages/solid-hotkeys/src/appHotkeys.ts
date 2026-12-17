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
  // `getList` builds every row again on each change. Reusing a row whose
  // values are unchanged keeps its identity, so `<For>` leaves its DOM (and
  // focus) alone when another shortcut is rebound.
  let previous = new Map<string, RegisteredAppHotkeyListItem>()
  return createMemo(() => {
    state()
    const rows = new Map<string, RegisteredAppHotkeyListItem>()
    const list = store()
      .getList(registrations())
      .map((row) => {
        const old = previous.get(row.appHotkey.id)
        const same =
          old !== undefined &&
          old.appHotkey === row.appHotkey &&
          old.status === row.status &&
          old.isCustom === row.isCustom &&
          old.registrations.length === row.registrations.length &&
          old.registrations.every((r, i) => r === row.registrations[i])
        const item = same ? old : row
        rows.set(row.appHotkey.id, item)
        return item
      })
    previous = rows
    return list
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
