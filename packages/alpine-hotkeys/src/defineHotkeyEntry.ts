import type {
  AdapterHotkeyDefinitionInput,
  AdapterHotkeyInput,
} from '@tanstack/hotkeys/adapter'
import type { AlpineHotkeyDefinition, AlpineHotkeyTarget } from './types'

/**
 * Checks one hotkey for `createHotkeys` as `createHotkey` checks its arguments, and
 * returns it unchanged. In an array, a hotkey object is checked only when it
 * is written inline, and it takes the options of both kinds. Here the hotkey
 * can be a variable, a key no hotkey object has is a type error, and the
 * callback context and the options follow the kind of the hotkey. The hotkey
 * and the options are values, as in the array, not getters.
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
 * scope.createHotkeys([play])
 * ```
 */
export function defineHotkeyEntry<const T extends AdapterHotkeyInput>(
  definition: AdapterHotkeyDefinitionInput<T, AlpineHotkeyTarget>,
): Readonly<AlpineHotkeyDefinition> {
  return definition as never
}
