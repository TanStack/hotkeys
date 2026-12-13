import { computed, untracked } from '@angular/core'
import { getHotkeyHintStore, getHotkeyManager } from '@tanstack/hotkeys'
import {
  definedOptions,
  getVisibleHotkeyHints,
  resolveMaybeGetter,
} from '@tanstack/hotkeys/adapter'
import { injectSelector } from './_injectSelector'
import { runOutsideZone } from './_zone'
import { injectHotkeysContext } from './hotkeys-provider'
import type { Signal } from '@angular/core'
import type {
  HotkeyHintOptions,
  HotkeyRegistrationView,
  MaybeGetter,
} from '@tanstack/hotkeys'

/**
 * Returns a signal of the registrations whose hints show right now, app
 * hotkeys and one-off hotkeys alike, such as to list what the user can press
 * next. It follows the rules of `injectHotkeyHint` and the hint mode.
 * Alternates are left out, so each action appears once. A sequence's
 * `matchedStepCount` is the number of steps already pressed. `delay` is read
 * once, when the hints are injected.
 *
 * @example
 * ```ts
 * @Component({
 *   template: `
 *     @for (hint of hints(); track hint.id) {
 *       <li>{{ formatForDisplay(hint.hotkey) }}: {{ hint.options.meta?.name }}</li>
 *     }
 *   `,
 * })
 * export class NextKeys {
 *   formatForDisplay = injectFormatForDisplay()
 *   hints = injectHotkeyHints()
 * }
 * ```
 */
export function injectHotkeyHints(
  options?: MaybeGetter<Omit<HotkeyHintOptions, 'platform'>>,
): Signal<Array<HotkeyRegistrationView>> {
  const context = injectHotkeysContext()
  const getOptions = () =>
    definedOptions<HotkeyHintOptions>(
      context.defaultOptions.hotkeyHint,
      resolveMaybeGetter(options),
    )
  const registrations = injectSelector(
    getHotkeyManager().registrations,
    (state) => state,
  )
  const hints = runOutsideZone(() =>
    injectSelector(
      getHotkeyHintStore(untracked(getOptions).delay),
      (state) => state,
    ),
  )
  return computed(() => {
    registrations()
    return getVisibleHotkeyHints(hints(), getOptions())
  })
}
