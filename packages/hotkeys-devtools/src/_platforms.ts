import {
  isPlatformHotkeys,
  resolveHotkeyAlternates,
  resolvePlatformHotkey,
} from '@tanstack/hotkeys'
import type { HotkeyPlatform } from '@tanstack/hotkeys'

export const PLATFORM_ROWS: ReadonlyArray<{
  id: HotkeyPlatform
  label: string
}> = [
  { id: 'mac', label: 'macOS' },
  { id: 'windows', label: 'Windows' },
  { id: 'linux', label: 'Linux' },
]

export function platformLabel(platform: HotkeyPlatform): string {
  return PLATFORM_ROWS.find((row) => row.id === platform)!.label
}

/**
 * Whether a hotkey object names a platform, in itself or in an alternate, so
 * its hotkeys can differ from one platform to the next.
 */
export function differsByPlatform(hotkey: unknown): boolean {
  return (
    isPlatformHotkeys(hotkey) &&
    (PLATFORM_ROWS.some((row) => row.id in hotkey) ||
      !!hotkey.alternates?.some(differsByPlatform))
  )
}

/**
 * The hotkey to show for a platform: the first one, or the first alternate
 * where the platform has only alternates.
 */
export function shownHotkey<T>(hotkey: T, platform: HotkeyPlatform) {
  return (
    resolvePlatformHotkey(hotkey, platform) ??
    resolveHotkeyAlternates(hotkey, platform)[0] ??
    null
  )
}
