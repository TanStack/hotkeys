import { getHotkeyManager } from '@tanstack/hotkeys'
import { injectSetting } from './_injectSetting'
import type { WritableSignal } from '@angular/core'

/**
 * Returns a writable signal of whether document-level character key shortcuts
 * are suspended, for a user setting that turns off single-key shortcuts (WCAG
 * 2.1.4). Works with two-way bindings such as `[(ngModel)]`, and without a
 * provider. See `HotkeyManager.setSuspendCharacterKeys`.
 *
 * @example
 * ```ts
 * @Component({
 *   template: `
 *     <label>
 *       <input
 *         type="checkbox"
 *         [checked]="suspended()"
 *         (change)="suspended.set(!suspended())"
 *       />
 *       Turn off single-key shortcuts
 *     </label>
 *   `,
 * })
 * export class SingleKeyShortcuts {
 *   suspended = injectSuspendCharacterKeys()
 * }
 * ```
 */
export function injectSuspendCharacterKeys(): WritableSignal<boolean> {
  return injectSetting(getHotkeyManager().characterKeySetting)
}
