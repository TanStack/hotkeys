import type {
  IfTypeParameter,
  KnownHotkey,
  RegisterableHotkey,
} from './hotkey.types'
import type { HotkeyPlatform } from './platform'

// Whether a union member is a sequence of strings that carries the app hotkey
// brand. A separate alias makes the check run for each member.
type HasSequenceBrand<T> =
  T extends ReadonlyArray<string>
    ? '~appHotkey' extends keyof T
      ? true
      : false
    : false

// Whether the hotkey, an entry, an alternate, or a sequence step carries the
// app hotkey brand. `KnownHotkey` skips the unknown-key check on any branded
// object. Strings are answered first, so a union such as `Hotkey` is not walked;
// `keyof` still finds a brand on a sequence of strings.
type HasAppHotkeyBrand<T> = [T] extends [never]
  ? false
  : [T] extends [string | ReadonlyArray<string> | null | undefined]
    ? true extends HasSequenceBrand<T>
      ? true
      : false
    : T extends string | null | undefined
      ? false
      : T extends { readonly '~appHotkey': unknown }
        ? true
        : T extends ReadonlyArray<infer TPart>
          ? HasAppHotkeyBrand<TPart>
          : HasAppHotkeyBrand<
              T[Extract<keyof T, HotkeyPlatform | 'default' | 'alternates'>]
            >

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
    true extends HasAppHotkeyBrand<T> ? never : KnownHotkey<T>
  >,
): T {
  return hotkey as T
}
