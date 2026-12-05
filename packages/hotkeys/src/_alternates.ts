import { areHotkeysEqual } from './match'
import { isPlatformHotkeys, resolvePlatformHotkey } from './platform'
import type {
  PlatformHotkeyEntries,
  RegisterableChordOrSequence,
} from './hotkey.types'
import type { HotkeyPlatform } from './platform'

/**
 * Every hotkey a hotkey registers on one platform: the one
 * `resolvePlatformHotkey` returns, then its alternates, each once.
 */
export function resolveHotkeys<T>(
  hotkey: T,
  platform?: HotkeyPlatform,
): Array<PlatformHotkeyEntries<NonNullable<T>>> {
  const resolved: Array<RegisterableChordOrSequence> = []
  const alternates = isPlatformHotkeys(hotkey) ? (hotkey.alternates ?? []) : []
  for (const candidate of [hotkey, ...alternates]) {
    // Through `unknown`: comparing the two types costs TypeScript 0.7s.
    const entry = resolvePlatformHotkey(
      candidate,
      platform,
    ) as unknown as RegisterableChordOrSequence | null
    if (
      entry !== null &&
      !resolved.some((other) => areHotkeysEqual(other, entry, platform))
    ) {
      resolved.push(entry)
    }
  }
  return resolved as Array<PlatformHotkeyEntries<NonNullable<T>>>
}
