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
