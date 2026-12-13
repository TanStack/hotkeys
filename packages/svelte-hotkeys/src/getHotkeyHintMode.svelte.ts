import { getHotkeyHintModeSetting } from '@tanstack/hotkeys'
import { createSettingState } from './internal.svelte.js'
import type { HotkeyHintMode } from '@tanstack/hotkeys'
import type { SvelteHotkeySetting } from './internal.svelte.js'

/**
 * Returns an object whose reactive `value` is when hints show, for every hint
 * in the app: `'off'`, `'matching'` (the default), `'active'`, or `'all'`. See
 * `HotkeyHintMode`. Assign `value` or use it with `bind:value` to set it.
 * Works without a provider.
 *
 * @example
 * ```svelte
 * <script lang="ts">
 *   const hintMode = getHotkeyHintMode()
 * </script>
 *
 * <select bind:value={hintMode.value}>
 *   <option value="matching">While I hold a modifier</option>
 *   <option value="all">Always</option>
 * </select>
 * ```
 */
export function getHotkeyHintMode(): SvelteHotkeySetting<HotkeyHintMode> {
  return createSettingState(getHotkeyHintModeSetting())
}
