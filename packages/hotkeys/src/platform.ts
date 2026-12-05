import { isServerRuntime } from './_server'
import type { PlatformHotkeyEntry } from './hotkey.types'
import type { CanonicalModifier, ResolvableModifier } from './key.types'

/** A platform for resolving `Mod` and formatting labels. */
export type HotkeyPlatform = 'mac' | 'windows' | 'linux'

/**
 * Detects a platform from a user agent string, or from the browser's
 * `navigator` when called without one.
 *
 * Used internally to resolve platform-adaptive modifiers like 'Mod' (Command on Mac,
 * Control elsewhere) and for platform-specific hotkey formatting. During server
 * rendering, pass the request's `User-Agent` header to detect the user's
 * platform instead of the server's.
 *
 * @param userAgent - A user agent string, such as a request's `User-Agent` header.
 * When omitted or `null` (a missing header), reads `navigator`.
 * @returns The detected platform: 'mac', 'windows', or 'linux'
 * @remarks Without a user agent, returns 'linux' on a server runtime (no
 * `navigator`, or Node, Deno, Bun, or Cloudflare Workers), where `navigator`
 * describes the server.
 *
 * @example
 * ```ts
 * const platform = detectPlatform() // 'mac' | 'windows' | 'linux'
 * const modifier = resolveModifier('Mod', platform) // 'Meta' on Mac, 'Control' elsewhere
 *
 * // On the server
 * detectPlatform(request.headers.get('user-agent'))
 * ```
 */
export function detectPlatform(userAgent?: string | null): HotkeyPlatform {
  let platform = ''
  let agent = userAgent
  if (agent == null) {
    if (isServerRuntime()) return 'linux'
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
    platform = navigator.platform?.toLowerCase() ?? ''
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
    agent = navigator.userAgent ?? ''
  }
  agent = agent.toLowerCase()

  if (platform.includes('mac') || agent.includes('mac')) {
    return 'mac'
  }
  if (platform.includes('win') || agent.includes('win')) {
    return 'windows'
  }
  return 'linux'
}

/**
 * Resolves the platform-adaptive 'Mod' modifier to the appropriate canonical modifier.
 *
 * The 'Mod' token represents the "primary modifier" on each platform:
 * - macOS: 'Meta' (Command key ⌘)
 * - Windows/Linux: 'Control' (Ctrl key)
 *
 * This enables cross-platform hotkey definitions like 'Mod+S' that automatically
 * map to Command+S on Mac and Ctrl+S on Windows/Linux.
 *
 * @param modifier - The modifier to resolve. If 'Mod', resolves based on platform.
 * @param platform - The target platform. Defaults to auto-detection.
 * @returns The canonical modifier name ('Control', 'Shift', 'Alt', or 'Meta')
 *
 * @example
 * ```ts
 * resolveModifier('Mod', 'mac') // 'Meta'
 * resolveModifier('Mod', 'windows') // 'Control'
 * resolveModifier('Control', 'mac') // 'Control' (unchanged)
 * ```
 */
export function resolveModifier(
  modifier: ResolvableModifier,
  platform: HotkeyPlatform = detectPlatform(),
): CanonicalModifier {
  if (modifier === 'Mod') {
    return platform === 'mac' ? 'Meta' : 'Control'
  }
  return modifier
}

/**
 * Resolves a hotkey per platform to the hotkey for one platform: its entry
 * for the platform, or its `default`. Returns `null` when the platform has
 * no hotkey. A chord, a sequence, or a chord object is returned as is, and no
 * hotkey (`null` or `undefined`) returns `null`.
 *
 * Registration and formatting resolve these objects themselves. Call this
 * to read the hotkey yourself, such as an app hotkey's in a settings screen.
 *
 * @param hotkey - A hotkey per platform, or any other hotkey
 * @param platform - The target platform. Defaults to auto-detection.
 *
 * @example
 * ```ts
 * resolvePlatformHotkey({ default: 'Mod+Y', mac: 'Mod+Shift+Z' }, 'mac') // 'Mod+Shift+Z'
 * resolvePlatformHotkey({ default: null, mac: 'Mod+,' }, 'windows') // null
 * resolvePlatformHotkey('Mod+S', 'mac') // 'Mod+S'
 * ```
 */
export function resolvePlatformHotkey<const T>(
  hotkey: T,
  platform?: HotkeyPlatform,
): PlatformHotkeyEntry<NonNullable<T>> | null {
  type Resolved = PlatformHotkeyEntry<NonNullable<T>> | null
  if (!isPlatformHotkeys(hotkey)) return (hotkey ?? null) as Resolved
  const entry = hotkey[platform ?? detectPlatform()]
  return ((entry === undefined ? hotkey.default : entry) ?? null) as Resolved
}

/**
 * Whether a hotkey is a hotkey object with a `default`, platforms, and
 * alternates, not a chord object: it names `default`, a platform, or
 * `alternates`, and neither `key` nor `code`.
 */
export function isPlatformHotkeys(hotkey: unknown): hotkey is {
  // Required, so a chord object, which can't have one, is not narrowed away.
  default: unknown
} & Partial<Record<HotkeyPlatform, unknown>> & {
    alternates?: ReadonlyArray<unknown>
  } {
  return (
    typeof hotkey === 'object' &&
    !!hotkey &&
    !Array.isArray(hotkey) &&
    !('key' in hotkey || 'code' in hotkey) &&
    ('default' in hotkey ||
      'mac' in hotkey ||
      'windows' in hotkey ||
      'linux' in hotkey ||
      'alternates' in hotkey)
  )
}
