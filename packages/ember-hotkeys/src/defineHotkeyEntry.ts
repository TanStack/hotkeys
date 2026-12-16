import type {
  AdapterHotkeyDefinitionInput,
  AdapterHotkeyInput,
} from '@tanstack/hotkeys/adapter'
import type { EmberHotkeyDefinition, EmberHotkeyTarget } from './types'

/**
 * Checks one hotkey for `useHotkeys` or `onHotkeys` by the kind of its hotkey,
 * and returns it unchanged. In an array, a hotkey object is checked only when it
 * is written inline, and it takes the options of both kinds. Here the hotkey
 * can be a variable, a key no hotkey object has is a type error, and the
 * callback context and the options follow the kind of the hotkey.
 *
 * To define only the hotkey, use `defineHotkey`.
 *
 * @example
 * ```ts
 * const play = defineHotkeyEntry({
 *   hotkey: { default: 'Space', alternates: ['K'] },
 *   callback: () => togglePlay(),
 *   options: { requireReset: true },
 * })
 *
 * // In a component: `shortcuts = [play]`, then `{{useHotkeys this.shortcuts}}`
 * ```
 */
export function defineHotkeyEntry<const T extends AdapterHotkeyInput>(
  definition: AdapterHotkeyDefinitionInput<T, EmberHotkeyTarget>,
): Readonly<EmberHotkeyDefinition> {
  return definition as never
}
