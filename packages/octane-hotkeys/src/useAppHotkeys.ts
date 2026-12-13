import {
  bindCustomHotkeyActions,
  requireAppHotkeysStore,
} from '@tanstack/hotkeys/adapter'
import { useHotkeysContext } from './HotkeysProvider'
import { subSlot, useAppHotkeysStore } from './internal'
import { useHotkeyRegistrations } from './useHotkeyRegistrations'
import type {
  AppHotkeysStore,
  HotkeyRegistrationView,
  RegisteredAppHotkeyListItem,
  RegisteredAppHotkeys,
} from '@tanstack/hotkeys'
import type { UseCustomHotkeysResult } from './types'

function useRequiredStore(
  name: string,
  slot: symbol | undefined,
): AppHotkeysStore<RegisteredAppHotkeys> {
  return requireAppHotkeysStore(
    useAppHotkeysStore(
      useHotkeysContext()?.appHotkeysStore ?? null,
      subSlot(slot, `${name}-store`),
    ),
    `${name} requires a HotkeysProvider with appHotkeys`,
  )
}

/**
 * Returns the effective app hotkeys from `HotkeysProvider`, typed by
 * `Register`: each declaration with the user's custom hotkey applied.
 */
export function useAppHotkeys(): RegisteredAppHotkeys
export function useAppHotkeys(slot?: symbol): RegisteredAppHotkeys {
  return useRequiredStore('useAppHotkeys', slot).appHotkeys
}

/**
 * Lists the catalog in object key order, with array index IDs first in ascending order.
 * Each row pairs `appHotkey` with
 * `status`. A shortcut without a binding is `unbound`. A bound shortcut with
 * no registration is `inactive`.
 */
export function useAppHotkeyList(): Array<RegisteredAppHotkeyListItem>
export function useAppHotkeyList(
  slot?: symbol,
): Array<RegisteredAppHotkeyListItem> {
  const store = useRequiredStore('useAppHotkeyList', slot)
  const registrations = (
    useHotkeyRegistrations as (slot: symbol) => Array<HotkeyRegistrationView>
  )(subSlot(slot, 'registrations'))
  return store.getList(registrations)
}

/**
 * Read and update saved overrides. Pass the recorder's `context` to
 * `findConflicts` and `setCustomHotkey`. Save the complete
 * `onCustomHotkeysChange` snapshot so resets persist.
 */
export function useCustomHotkeys(): UseCustomHotkeysResult
export function useCustomHotkeys(slot?: symbol): UseCustomHotkeysResult {
  const store = useRequiredStore('useCustomHotkeys', slot)
  return {
    customHotkeys: store.customHotkeys,
    ...bindCustomHotkeyActions(() => store),
  }
}
