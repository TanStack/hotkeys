import { resolveHotkeys } from './_alternates'
import { MODIFIER_KEYS, normalizeKeyName } from './constants'
import { isHotkeySequence, parseHotkey } from './parse'
import type { RegisterableHotkey } from './hotkey.types'
import type { CanonicalModifier } from './key.types'
import type { HotkeyPlatform } from './platform'

export interface HeldModifierOptions {
  /** Resolve Mod for this platform. Defaults to platform detection. */
  platform?: HotkeyPlatform
  /** Require every binding modifier to be held. Default: false (nonempty subset). */
  exact?: boolean
}

/**
 * Returns whether held modifiers should reveal a shortcut hint.
 * By default, any nonempty subset of the binding's modifiers qualifies; an
 * unrelated modifier hides the hint. `exact` requires every binding modifier.
 * Nonmodifier keys are ignored. This does not check registration or focus.
 * A sequence reveals its hint from its first step, and a hotkey object from
 * the hotkey its label shows: its entry for the platform, or its first
 * alternate where the platform has only alternates. Returns false for no
 * hotkey (`undefined`,
 * `null`, or `''`).
 *
 * @example
 * matchesHeldModifiers('Alt+Shift+[KeyK]', ['Alt']) // true
 * matchesHeldModifiers('Alt+Shift+[KeyK]', ['Alt', 'Control']) // false
 */
export function matchesHeldModifiers(
  hotkey: RegisterableHotkey | null | undefined,
  heldKeys: ReadonlyArray<string>,
  options: HeldModifierOptions = {},
): boolean {
  // The hotkey a label shows: the first one for the platform, or the first
  // alternate where the platform has only alternates.
  const resolved = resolveHotkeys(hotkey, options.platform)[0]
  // No hotkey, such as an unset optional prop, has no hint.
  if (!resolved) return false
  // AltGraph (AltGr) types alternate characters such as @ or € on many layouts.
  // It can synthesize Ctrl+Alt; character entry should not reveal shortcut hints.
  if (heldKeys.includes('AltGraph')) return false
  const held = [
    ...new Set(
      heldKeys.map(normalizeKeyName).filter((key) => MODIFIER_KEYS.has(key)),
    ),
  ]
  const first = isHotkeySequence(resolved) ? resolved[0] : resolved
  if (first === undefined) return false
  const { modifiers } = parseHotkey(first, options.platform)
  return (
    held.length > 0 &&
    held.every((key) => modifiers.includes(key as CanonicalModifier)) &&
    (!options.exact || held.length === modifiers.length)
  )
}
