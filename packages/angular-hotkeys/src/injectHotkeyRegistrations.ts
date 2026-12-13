import { getHotkeyManager } from '@tanstack/hotkeys'
import { getHotkeyRegistrationViews } from '@tanstack/hotkeys/adapter'
import { injectSelector } from './_injectSelector'
import type { Signal } from '@angular/core'
import type { HotkeyRegistrationView } from '@tanstack/hotkeys'

/**
 * Returns a signal of mounted registrations without requiring a provider.
 * Check `status` for disabled or suspended shortcuts. Use
 * `injectAppHotkeyList` to include actions on unmounted pages. Narrow each
 * view by `kind`.
 * Changing the result of a core `enabled` getter alone does not notify subscribers.
 *
 * @returns A signal of all registrations, without callbacks
 *
 * @example
 * ```ts
 * @Component({
 *   template: `
 *     @for (reg of registrations(); track reg.id) {
 *       <li>{{ reg.options.meta?.name }}</li>
 *     }
 *   `,
 * })
 * export class ShortcutPalette {
 *   registrations = injectHotkeyRegistrations()
 * }
 * ```
 */
export function injectHotkeyRegistrations(): Signal<
  Array<HotkeyRegistrationView>
> {
  return injectSelector(
    getHotkeyManager().registrations,
    getHotkeyRegistrationViews,
  )
}
