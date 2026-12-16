import { formatForDisplay } from '@tanstack/hotkeys'
import { PLATFORM_ROWS, platformLabel } from './_platforms'
import type { AppHotkeyConflict, HotkeyPlatform } from '@tanstack/hotkeys'

/** Selection ids for app hotkeys, kept distinct from registration ids. */
export function appHotkeySelectionId(id: string): string {
  return `app:${id}`
}

/** One platform two app hotkeys collide on. */
export interface AppHotkeyConflictPlatform {
  platform: HotkeyPlatform
  /** Each hotkey that collides, formatted for the platform. */
  hotkeys: [string, string]
}

/** Two app hotkeys that collide, with every platform they collide on. */
export interface AppHotkeyConflictPair {
  ids: [string, string]
  platforms: Array<AppHotkeyConflictPlatform>
}

/**
 * Groups the result of `findAppHotkeyConflicts`, which has one entry per
 * platform, into one entry per pair of app hotkeys.
 */
export function groupAppHotkeyConflicts(
  conflicts: ReadonlyArray<AppHotkeyConflict>,
): Array<AppHotkeyConflictPair> {
  const pairs = new Map<string, AppHotkeyConflictPair>()
  for (const { ids, platform, hotkeys } of conflicts) {
    const key = JSON.stringify(ids)
    let pair = pairs.get(key)
    if (!pair) {
      pair = { ids, platforms: [] }
      pairs.set(key, pair)
    }
    const format = (hotkey: (typeof hotkeys)[number]) =>
      formatForDisplay(hotkey, { platform, sequenceSeparator: ' → ' })
    pair.platforms.push({
      platform,
      hotkeys: [format(hotkeys[0]), format(hotkeys[1])],
    })
  }
  return [...pairs.values()]
}

/** One app hotkey another collides with, from the other's side. */
export interface AppHotkeyConflictEntry {
  /** The id of the app hotkey it collides with. */
  other: string
  platforms: Array<AppHotkeyConflictPlatform>
}

/** Each app hotkey's conflicts, by its id. */
export function indexAppHotkeyConflicts(
  pairs: ReadonlyArray<AppHotkeyConflictPair>,
): Map<string, Array<AppHotkeyConflictEntry>> {
  const byId = new Map<string, Array<AppHotkeyConflictEntry>>()
  const add = (id: string, entry: AppHotkeyConflictEntry) =>
    byId.set(id, [...(byId.get(id) ?? []), entry])
  for (const { ids, platforms } of pairs) {
    add(ids[0], { other: ids[1], platforms })
    add(ids[1], { other: ids[0], platforms })
  }
  return byId
}

/**
 * Where a pair collides, such as `macOS (⌘ S), Windows and Linux (Ctrl+S)`.
 * Platforms with the same keys share one entry. Shows both hotkeys when they
 * differ, as when one sequence starts with the other.
 */
export function describeConflictPlatforms(
  platforms: ReadonlyArray<AppHotkeyConflictPlatform>,
): string {
  const byKeys = new Map<string, Array<HotkeyPlatform>>()
  for (const {
    platform,
    hotkeys: [first, second],
  } of platforms) {
    const keys = first === second ? first : `${first} and ${second}`
    byKeys.set(keys, [...(byKeys.get(keys) ?? []), platform])
  }
  return [...byKeys]
    .map(([keys, shared]) => {
      const names =
        shared.length === PLATFORM_ROWS.length
          ? 'every platform'
          : shared
              .map(platformLabel)
              .join(', ')
              .replace(/, ([^,]*)$/, ' and $1')
      return `${names} (${keys})`
    })
    .join(', ')
}
