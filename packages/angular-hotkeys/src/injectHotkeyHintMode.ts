import { getHotkeyHintModeSetting } from '@tanstack/hotkeys'
import { injectSetting } from './_injectSetting'
import type { WritableSignal } from '@angular/core'
import type { HotkeyHintMode } from '@tanstack/hotkeys'

/**
 * Returns a writable signal of when hints show, for every hint in the app:
 * `'off'`, `'matching'` (the default), `'active'`, or `'all'`. See
 * `HotkeyHintMode`. Works with two-way bindings such as `[(ngModel)]`, and
 * without a provider.
 *
 * @example
 * ```ts
 * @Component({
 *   template: `
 *     <button (click)="hintMode.set('all')">Show every shortcut</button>
 *   `,
 * })
 * export class ShowAllHints {
 *   hintMode = injectHotkeyHintMode()
 * }
 * ```
 */
export function injectHotkeyHintMode(): WritableSignal<HotkeyHintMode> {
  return injectSetting(getHotkeyHintModeSetting())
}
