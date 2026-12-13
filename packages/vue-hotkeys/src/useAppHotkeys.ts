import {
  bindCustomHotkeyActions,
  requireAppHotkeysStore,
} from '@tanstack/hotkeys/adapter'
import { computed } from 'vue'
import { useAppHotkeysStoreSource } from './defaultOptions'
import { useHotkeyRegistrations } from './useHotkeyRegistrations'
import type {
  CustomHotkeyActions,
  CustomHotkeys,
  RegisteredAppHotkeyListItem,
  RegisteredAppHotkeys,
} from '@tanstack/hotkeys'
import type { ComputedRef } from 'vue'

function useRequiredStore(name: string) {
  const source = useAppHotkeysStoreSource()
  const message = `${name} requires a HotkeysProvider with app hotkeys`
  const initial = requireAppHotkeysStore(source.store, message)
  return {
    // The nearest provider's store, which changes if a nested provider gets
    // its app hotkeys later. Typed by `Register`, like `initial`.
    store: () => requireAppHotkeysStore(source.store ?? initial, message),
    state: source.state,
  }
}

/**
 * Returns a computed ref of the effective app hotkeys from `HotkeysProvider`,
 * typed by `Register`: each declaration with the user's custom hotkey applied.
 *
 * @example
 * ```ts
 * const appHotkeys = useAppHotkeys()
 * useHotkey(() => appHotkeys.value['doc.save'], () => save())
 * ```
 */
export function useAppHotkeys(): ComputedRef<RegisteredAppHotkeys> {
  const { store, state } = useRequiredStore('useAppHotkeys')
  return computed(() => {
    void state.value
    return store().appHotkeys
  })
}

/**
 * Lists the catalog in object key order, with array index IDs first in ascending order.
 * Read the computed ref's `.value`
 * for rows with `appHotkey` and `status`. A shortcut without a binding is
 * `unbound`. A bound shortcut with no registration is `inactive`.
 */
export function useAppHotkeyList(): ComputedRef<
  Array<RegisteredAppHotkeyListItem>
> {
  const { store, state } = useRequiredStore('useAppHotkeyList')
  const registrations = useHotkeyRegistrations()
  return computed(() => {
    void state.value
    return store().getList(registrations.value)
  })
}

/** Custom hotkey state and actions returned by `useCustomHotkeys`. */
export interface UseCustomHotkeysResult extends CustomHotkeyActions {
  /** The user's hotkeys that differ from the defaults. */
  customHotkeys: ComputedRef<CustomHotkeys>
}

/**
 * Read and update saved overrides. Pass the recorder's `context` to
 * `findConflicts` and `setCustomHotkey`. Save the complete
 * `custom-hotkeys-change` event payload so resets persist.
 */
export function useCustomHotkeys(): UseCustomHotkeysResult {
  const { store, state } = useRequiredStore('useCustomHotkeys')
  return {
    customHotkeys: computed(() => {
      void state.value
      return store().customHotkeys
    }),
    ...bindCustomHotkeyActions(store),
  }
}
