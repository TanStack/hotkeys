import { resolveHotkeys } from './_alternates'
import { detectPlatform, resolvePlatformHotkey } from './platform'
import type { PlatformHotkeyEntries } from './hotkey.types'
import type { HotkeyPlatform } from './platform'

/**
 * Resolves the alternates of a hotkey object for one platform: the hotkeys
 * that fire the same callback besides the one `resolvePlatformHotkey`
 * returns. An alternate without a hotkey on the platform is left out, and so
 * is one equal to that hotkey or to an earlier alternate. A hotkey without
 * alternates returns an empty array.
 *
 * Registration resolves alternates itself. Call this to list them, such as
 * in a cheat sheet.
 *
 * @param hotkey - A hotkey object, or any other hotkey
 * @param platform - The target platform. Defaults to auto-detection.
 *
 * @example
 * ```ts
 * const redo = {
 *   default: 'Mod+Y',
 *   mac: 'Mod+Shift+Z',
 *   alternates: [{ default: 'Mod+Shift+Z', mac: null }],
 * }
 * resolveHotkeyAlternates(redo, 'windows') // ['Mod+Shift+Z']
 * resolveHotkeyAlternates(redo, 'mac') // []
 * ```
 */
export function resolveHotkeyAlternates<const T>(
  hotkey: T,
  platform: HotkeyPlatform = detectPlatform(),
): Array<PlatformHotkeyEntries<NonNullable<T>>> {
  return resolveHotkeys(hotkey, platform).slice(
    resolvePlatformHotkey(hotkey, platform) === null ? 0 : 1,
  )
}
