import { getHotkeyManager } from '@tanstack/hotkeys'
import { createSettingState } from './internal.svelte.js'
import type { SvelteHotkeySetting } from './internal.svelte.js'

/**
 * Returns an object whose reactive `value` is whether document-level character
 * key shortcuts are suspended, for a user setting that turns off single-key
 * shortcuts (WCAG 2.1.4). Assign `value` or use it with `bind:checked` to set
 * it. Works without a provider. See `HotkeyManager.setSuspendCharacterKeys`.
 *
 * @example
 * ```svelte
 * <script lang="ts">
 *   const suspended = getSuspendCharacterKeys()
 * </script>
 *
 * <label>
 *   <input type="checkbox" bind:checked={suspended.value} />
 *   Turn off single-key shortcuts
 * </label>
 * ```
 */
export function getSuspendCharacterKeys(): SvelteHotkeySetting<boolean> {
  return createSettingState(getHotkeyManager().characterKeySetting)
}
