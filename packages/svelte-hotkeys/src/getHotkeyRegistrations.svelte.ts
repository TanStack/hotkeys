import { getHotkeyManager } from '@tanstack/hotkeys'
import { getHotkeyRegistrationViews } from '@tanstack/hotkeys/adapter'
import { createStoreSubscriber } from './internal.svelte.js'
import type {
  HotkeyRegistrationView,
  HotkeyRegistrationsResult,
} from '@tanstack/hotkeys'

export interface SvelteHotkeyRegistrations extends HotkeyRegistrationsResult {}

class HotkeyRegistrationsState implements SvelteHotkeyRegistrations {
  #manager = getHotkeyManager()
  #subscribe = createStoreSubscriber(this.#manager.registrations)

  get hotkeys(): Array<HotkeyRegistrationView> {
    this.#subscribe()
    return getHotkeyRegistrationViews(this.#manager.registrations.state)
  }
}

/**
 * Read `.hotkeys` for mounted registrations. Check `status` for disabled or
 * suspended shortcuts. Use `getAppHotkeyList` to include actions on unmounted
 * pages.
 * Changing the result of a core `enabled` getter alone does not notify subscribers.
 *
 * @example
 * ```svelte
 * <script lang="ts">
 *   const formatForDisplay = getFormatForDisplay()
 *   const registrations = getHotkeyRegistrations()
 * </script>
 *
 * {#each registrations.hotkeys as reg (reg.id)}
 *   <li>{reg.options.meta?.name}: {formatForDisplay(reg.hotkey)}</li>
 * {/each}
 * ```
 */
export function getHotkeyRegistrations(): SvelteHotkeyRegistrations {
  return new HotkeyRegistrationsState()
}
