import { getHotkeyHintStore, getHotkeyManager } from '@tanstack/hotkeys'
import {
  definedOptions,
  getVisibleHotkeyHints,
} from '@tanstack/hotkeys/adapter'
import { createSubscriber } from 'svelte/reactivity'
import { getHotkeysContext } from './HotkeysCtx.js'
import { keepHintStoreRunning, resolveMaybeGetter } from './internal.svelte.js'
import type {
  HotkeyHintOptions,
  HotkeyRegistrationView,
  HotkeyRegistrationsResult,
} from '@tanstack/hotkeys'
import type { MaybeGetter } from './internal.svelte.js'

export interface SvelteHotkeyHints extends HotkeyRegistrationsResult {}

/**
 * Read `.hotkeys` for the registrations whose hints show right now, app
 * hotkeys and one-off hotkeys alike, such as to list what the user can press
 * next. It follows the rules of `getHotkeyHint` and the hint mode. Alternates
 * are left out, so each action appears once. A sequence's `matchedStepCount`
 * is the number of steps already pressed. `delay` is read once, during
 * component initialization.
 *
 * @example
 * ```svelte
 * <script lang="ts">
 *   const formatForDisplay = getFormatForDisplay()
 *   const hints = getHotkeyHints()
 * </script>
 *
 * {#each hints.hotkeys as hint (hint.id)}
 *   <li>{formatForDisplay(hint.hotkey)}: {hint.options.meta?.name}</li>
 * {/each}
 * ```
 */
export function getHotkeyHints(
  options?: MaybeGetter<Omit<HotkeyHintOptions, 'platform'>>,
): SvelteHotkeyHints {
  const context = getHotkeysContext()
  const getOptions = () =>
    definedOptions<HotkeyHintOptions>(
      context?.defaultOptions.hotkeyHint,
      resolveMaybeGetter(options),
    )
  const hints = keepHintStoreRunning(getHotkeyHintStore(getOptions().delay))
  const read = () => getVisibleHotkeyHints(hints.state, getOptions())
  let previous: Array<HotkeyRegistrationView> = []
  const subscribe = createSubscriber((update) => {
    previous = read()
    // The same empty array while no hint shows, so it updates nothing.
    const check = () => {
      const next = read()
      if (next !== previous) {
        previous = next
        update()
      }
    }
    const revealed = hints.subscribe(check)
    const registrations = getHotkeyManager().registrations.subscribe(check)
    return () => {
      revealed.unsubscribe()
      registrations.unsubscribe()
    }
  })
  return {
    get hotkeys() {
      subscribe()
      previous = read()
      return previous
    },
  }
}
