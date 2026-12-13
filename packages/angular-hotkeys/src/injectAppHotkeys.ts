import { computed } from '@angular/core'
import {
  bindCustomHotkeyActions,
  requireAppHotkeysStore,
} from '@tanstack/hotkeys/adapter'
import { injectHotkeysContext } from './hotkeys-provider'
import { injectHotkeyRegistrations } from './injectHotkeyRegistrations'
import type { Signal } from '@angular/core'
import type {
  CustomHotkeyActions,
  CustomHotkeys,
  RegisteredAppHotkeyListItem,
  RegisteredAppHotkeys,
} from '@tanstack/hotkeys'

function injectRequiredStore(name: string) {
  const context = injectHotkeysContext()
  return {
    store: requireAppHotkeysStore(
      context.appHotkeysStore,
      `${name} requires provideHotkeys with appHotkeys`,
    ),
    state: context.appHotkeysState,
  }
}

/**
 * Returns a signal of the effective app hotkeys from `provideHotkeys`, typed
 * by `Register`: each declaration with the user's custom hotkey applied.
 *
 * @example
 * ```ts
 * appHotkeys = injectAppHotkeys()
 * constructor() {
 *   injectHotkey(() => this.appHotkeys()['doc.save'], () => this.save())
 * }
 * ```
 */
export function injectAppHotkeys(): Signal<RegisteredAppHotkeys> {
  const { store, state } = injectRequiredStore('injectAppHotkeys')
  return computed(() => {
    state()
    return store.appHotkeys
  })
}

/**
 * Lists the catalog in object key order, with array index IDs first in ascending order.
 * Call the signal to read rows with
 * `appHotkey` and `status`. A shortcut without a binding is `unbound`. A
 * bound shortcut with no registration is `inactive`.
 */
export function injectAppHotkeyList(): Signal<
  Array<RegisteredAppHotkeyListItem>
> {
  const { store, state } = injectRequiredStore('injectAppHotkeyList')
  const registrations = injectHotkeyRegistrations()
  return computed(() => {
    state()
    return store.getList(registrations())
  })
}

/** Custom hotkey state and actions returned by `injectCustomHotkeys`. */
export interface InjectCustomHotkeysResult extends Readonly<CustomHotkeyActions> {
  /** The user's hotkeys that differ from the defaults. */
  readonly customHotkeys: Signal<CustomHotkeys>
}

/**
 * Read and update saved overrides. Pass the recorder's `context` to
 * `findConflicts` and `setCustomHotkey`. Save the complete
 * `onCustomHotkeysChange` snapshot so resets persist.
 */
export function injectCustomHotkeys(): InjectCustomHotkeysResult {
  const { store, state } = injectRequiredStore('injectCustomHotkeys')
  return {
    customHotkeys: computed(() => {
      state()
      return store.customHotkeys
    }),
    ...bindCustomHotkeyActions(() => store),
  }
}
