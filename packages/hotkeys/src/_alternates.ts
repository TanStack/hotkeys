import { hotkeySteps, parsedStepsEqual } from './_chord'
import { parseHotkey } from './parse'
import { isPlatformHotkeys, resolvePlatformHotkey } from './platform'
import type {
  PlatformHotkeyEntries,
  RawHotkeyChord,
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
  // Equal as `areHotkeysEqual` has it. Importing that would put the matcher
  // in the bundle of a label.
  const parse = (entry: RegisterableChordOrSequence) =>
    hotkeySteps(entry).map((step) => parseHotkey(step, platform))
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
      // An empty sequence, string, or chord object is no hotkey.
      (entry as { length?: number }).length !== 0 &&
      (typeof entry !== 'object' ||
        Array.isArray(entry) ||
        !!((entry as RawHotkeyChord).key || (entry as RawHotkeyChord).code)) &&
      !resolved.some((other) => parsedStepsEqual(parse(other), parse(entry)))
    ) {
      resolved.push(entry)
    }
  }
  return resolved as Array<PlatformHotkeyEntries<NonNullable<T>>>
}
