import type {
  IfTypeParameter,
  KnownHotkey,
  RegisterableHotkey,
} from './hotkey.types'

/**
 * Checks a hotkey as `useHotkey` checks its first argument, and returns it
 * unchanged. Use it to define a hotkey once, as a constant, and pass it to
 * `useHotkey`, `useHotkeys`, `formatForDisplay`, hints, and tests. The result
 * keeps its literal type, so `as const satisfies PlatformHotkeys` is not
 * needed.
 *
 * The hotkey is a chord, a sequence, or a hotkey object with a `default`,
 * platforms, and `alternates`. A misspelled platform or modifier, an unknown
 * key, and Shift with a symbol in a chord string (`Shift+/`, write `?`) are
 * type errors. `null`, `undefined`, and app hotkeys are not accepted. Declare
 * app hotkeys with `defineAppHotkeys`.
 *
 * In `@tanstack/lit-hotkeys`, `hotkey` is the method decorator. Import this
 * function from `@tanstack/hotkeys` there.
 *
 * @example
 * ```ts
 * export const OPEN_EXPLORER_HOTKEY = hotkey({
 *   default: 'Mod+/',
 *   alternates: ['Mod+.', { default: null, mac: 'Mod+Shift+7' }],
 * })
 *
 * useHotkey(OPEN_EXPLORER_HOTKEY, () => openExplorer())
 * formatForDisplay(OPEN_EXPLORER_HOTKEY) // '⌘ /' on macOS
 * ```
 */
export function hotkey<const T extends RegisterableHotkey>(
  hotkey: IfTypeParameter<
    T,
    RegisterableHotkey,
    // An object with the app hotkey brand skips the unknown-key check.
    [Extract<T, { readonly '~appHotkey': unknown }>] extends [never]
      ? KnownHotkey<T>
      : never
  >,
): T {
  return hotkey as T
}
