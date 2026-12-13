import {
  bindCustomHotkeyActions,
  requireAppHotkeysStore,
} from '@tanstack/hotkeys/adapter'
import { useHotkeyRegistrations } from './useHotkeyRegistrations'
import { trackPublishedAppHotkeys } from './utils'
import type { AppHotkeysStore, RegisteredAppHotkeys } from '@tanstack/hotkeys'
import type {
  EmberAppHotkeyList,
  EmberCustomHotkeys,
  EmberHotkeyState,
} from './types'

function requireStore(
  store: () => AppHotkeysStore | null,
): AppHotkeysStore<RegisteredAppHotkeys> {
  return requireAppHotkeysStore(
    store(),
    'App hotkeys require provideAppHotkeys()',
  )
}

/**
 * Read the effective catalog through `.value` after `provideAppHotkeys`. Use
 * a getter for dotted IDs so templates follow rebinding.
 */
export function useAppHotkeys(
  owner: object,
): EmberHotkeyState<RegisteredAppHotkeys> {
  const store = trackPublishedAppHotkeys(owner)
  return {
    get value() {
      return requireStore(store).appHotkeys
    },
  }
}

/**
 * Lists the catalog in object key order, with array index IDs first in ascending order.
 * Read `.value` for rows with
 * `appHotkey` and `status`. A shortcut without a binding is `unbound`. A
 * bound shortcut with no registration is `inactive`.
 */
export function useAppHotkeyList(owner: object): EmberAppHotkeyList {
  const store = trackPublishedAppHotkeys(owner)
  const registrations = useHotkeyRegistrations(owner)
  return {
    get value() {
      return requireStore(store).getList(registrations.hotkeys)
    },
  }
}

/**
 * Read and update saved overrides. Pass the recorder's `context` to
 * `findConflicts` and `setCustomHotkey`. Save the complete
 * `onCustomHotkeysChange` snapshot so resets persist.
 */
export function useCustomHotkeys(owner: object): EmberCustomHotkeys {
  const store = trackPublishedAppHotkeys(owner)
  return {
    get value() {
      return requireStore(store).customHotkeys
    },
    ...bindCustomHotkeyActions(() => requireStore(store)),
  }
}
