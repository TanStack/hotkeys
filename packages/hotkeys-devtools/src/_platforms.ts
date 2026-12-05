import { isPlatformHotkeys, resolveHotkeys } from '@tanstack/hotkeys'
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
    // `undefined` falls back to `default`, as when resolving.
    (PLATFORM_ROWS.some((row) => hotkey[row.id] !== undefined) ||
      !!hotkey.alternates?.some(differsByPlatform))
  )
}

/**
 * The hotkey to show for a platform: the first one, or the first alternate
 * where the platform has only alternates.
 */
export function shownHotkey<T>(hotkey: T, platform: HotkeyPlatform) {
  return resolveHotkeys(hotkey, platform)[0] ?? null
}

/**
 * The hotkey object to list by platform: one that names a platform or has
 * alternates. An object with a `default` alone reads like a plain hotkey.
 */
export function listedByPlatform<T>(hotkey: T): T | undefined {
  return isPlatformHotkeys(hotkey) &&
    (differsByPlatform(hotkey) || !!hotkey.alternates?.length)
    ? hotkey
    : undefined
}
