import { getHotkeyHintStore, getHotkeyManager } from '@tanstack/hotkeys'
import {
  getVisibleHotkeyHints,
  resolveMaybeGetter,
} from '@tanstack/hotkeys/adapter'
import { select } from './utils'
import type {
  HotkeyHintOptions,
  HotkeyRegistrationsResult,
  MaybeGetter,
} from '@tanstack/hotkeys'

/**
 * Read `.hotkeys` for the registrations whose hints show right now, app
 * hotkeys and one-off hotkeys alike, such as to list what the user can press
 * next. It follows the rules of `useHotkeyHint` and the hint mode. Alternates
 * are left out, so each action appears once. A sequence's `matchedStepCount`
 * is the number of steps already pressed. `delay` is read once, when the hints
 * are created. Pass the component as owner for cleanup.
 *
 * @example
 * ```ts
 * export default class NextKeys extends Component {
 *   hints = useHotkeyHints(this)
 *   formatForDisplay = useFormatForDisplay()
 *
 *   <template>
 *     <ul>
 *       {{#each this.hints.hotkeys key="id" as |hint|}}
 *         <li>
 *           {{this.formatForDisplay hint.hotkey}}:
 *           {{hint.options.meta.name}}
 *         </li>
 *       {{/each}}
 *     </ul>
 *   </template>
 * }
 * ```
 */
export function useHotkeyHints(
  owner: object,
  options: MaybeGetter<Omit<HotkeyHintOptions, 'platform'>> = {},
): HotkeyRegistrationsResult {
  const store = getHotkeyHintStore(resolveMaybeGetter(options).delay)
  // The same empty array while no hint shows, so it invalidates nothing.
  const getVisible = () =>
    getVisibleHotkeyHints(store.state, resolveMaybeGetter(options))
  const registered = select(owner, getHotkeyManager().registrations, getVisible)
  const hints = select(owner, store, () => {
    void registered.value
    return getVisible()
  })
  return {
    get hotkeys() {
      return hints.value
    },
  }
}
