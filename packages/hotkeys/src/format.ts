import { resolveHotkeys } from './_alternates'
import {
  assertLogicalKey,
  chordHasKey,
  modifierAlias,
  physicalCodeOf,
  splitChordParts,
} from './_chord'
import {
  CODE_ONLY_NAMES,
  INTL_KEY_LABELS,
  NUMPAD_KEY_VALUES,
} from './_constants'
import { codeToLogicalKey } from './_keyboard-event'
import { ownValue } from './_keys'
import { warnServerPlatform } from './_server'
import { MODIFIER_ORDER, normalizeKeyName } from './constants'
import {
  KEY_DISPLAY_SYMBOLS,
  LINUX_MODIFIER_LABELS,
  MAC_MODIFIER_LABELS,
  MAC_MODIFIER_SYMBOLS,
  PUNCTUATION_KEY_DISPLAY_LABELS,
  WINDOWS_MODIFIER_LABELS,
} from './display-labels'
import { normalizeHotkey, parseHotkey } from './parse'
import { detectPlatform, isPlatformHotkeys } from './platform'
import type { UncheckedChordObject } from './_chord'
import type {
  ParsedHotkeyChord,
  PlatformHotkeys,
  RegisterableHotkeyChord,
} from './hotkey.types'
import type { CanonicalModifier, ResolvableModifier } from './key.types'
import type { HotkeyPlatform } from './platform'

/**
 * Converts a parsed hotkey back to a string, with each platform modifier
 * spelled out, such as `Control+Shift+S`. A parsed chord returns a string, and
 * a parsed sequence returns one string per step. To get `Mod` back where the
 * platform allows it, use `normalizeHotkey` instead.
 *
 * @param parsed - A parsed chord, or the parsed steps of a sequence
 *
 * @example
 * ```ts
 * formatHotkey(parseHotkey('Mod+Shift+S', 'windows')) // 'Control+Shift+S'
 * formatHotkey(parseHotkey(['G', 'Mod+K'], 'mac')) // ['G', 'Meta+K']
 * ```
 */
export function formatHotkey(parsed: ParsedHotkeyChord): string
export function formatHotkey(
  parsed: ReadonlyArray<ParsedHotkeyChord>,
): Array<string>
export function formatHotkey(
  parsed: ParsedHotkeyChord | ReadonlyArray<ParsedHotkeyChord>,
): string | Array<string>
export function formatHotkey(
  parsed: ParsedHotkeyChord | ReadonlyArray<ParsedHotkeyChord>,
): string | Array<string> {
  return Array.isArray(parsed)
    ? parsed.map((step: ParsedHotkeyChord) => formatParsedChord(step))
    : formatParsedChord(parsed as ParsedHotkeyChord)
}

function formatParsedChord(parsed: ParsedHotkeyChord): string {
  if (parsed.code === undefined) assertLogicalKey(parsed.key)
  const parts: Array<string> = []

  // Add modifiers in canonical order
  for (const modifier of MODIFIER_ORDER) {
    if (parsed.modifiers.includes(modifier)) {
      parts.push(modifier)
    }
  }

  // Add the key
  parts.push(parsed.code !== undefined ? `[${parsed.code}]` : parsed.key)

  return parts.join('+')
}

/**
 * A single chord to display: a hotkey string, which includes single keys, a
 * modifier on its own (including `Mod`, which resolves per platform), a raw
 * object such as `{ key }`, or a parsed hotkey.
 */
export type DisplayHotkeyChord =
  | RegisterableHotkeyChord
  | ParsedHotkeyChord
  | UncheckedChordObject
  | ResolvableModifier

/**
 * A hotkey to display: a chord, a sequence of chords, or a hotkey per
 * platform, which displays its entry for the platform.
 */
export type DisplayHotkey =
  | DisplayHotkeyChord
  | ReadonlyArray<DisplayHotkeyChord>
  | PlatformHotkeys<DisplayPlatformEntry>

/** A chord in a platform entry to display. Its key or code can be any string. */
type DisplayPlatformChord = RegisterableHotkeyChord | UncheckedChordObject

/** A platform entry to display: a chord or a sequence. */
type DisplayPlatformEntry =
  | DisplayPlatformChord
  | ReadonlyArray<DisplayPlatformChord>

/**
 * Formats a hotkey for display in a user interface.
 *
 * In a server-rendered app, format labels with your adapter's formatter,
 * such as `useFormatForDisplay`, or pass `platform`. Called directly,
 * `formatForDisplay` never reads a provider's `platform`. Without a
 * `platform` option, it renders Linux labels on the server, so Mac users get
 * a different label after hydration.
 *
 * On macOS, uses symbols (⇧⌘S) in Control, Option, Shift, Command order.
 * Display ordering does not change the normalized hotkey used for registration.
 * On Windows/Linux, uses text (Ctrl+Shift+S) with `+` separators.
 * The separator can be customized with `separatorToken`.
 * Physical codes use conventional display labels: `[KeyS]` becomes `S` and
 * `[Digit2]` becomes `2`. Keys with no US key use their keycap legends:
 * `[IntlBackslash]` and `[IntlRo]` become `\` and `[IntlYen]` becomes `¥`.
 * These labels do not infer the active keyboard layout or change matching.
 * Supply a resolved `layoutMap` for layout-aware labels; `keyLabels`
 * overrides both layout entries and fallback labels.
 * Sequence steps are formatted individually and joined with `sequenceSeparator`
 * (a space by default).
 * A hotkey object formats as its first hotkey for the platform, or as its
 * first alternate where the platform has only alternates. With
 * `alternatesSeparator`, it formats every hotkey for the platform.
 *
 * On a right-to-left page, the browser can display a label in reverse order.
 * Set `dir="ltr"` on the label's element, or pass `isolate` where the label
 * is part of a longer string.
 *
 * A key reported by a `KeyboardEvent`, such as a held key from
 * `KeyStateTracker`, can be outside the key types: pass it as `{ key }`.
 *
 * @param hotkey - A logical or physical hotkey string, raw object, ParsedHotkeyChord, sequence, or hotkey object
 * @param options - Formatting options
 * @returns Display text, or individual key labels when parts is true (one array per step for sequences)
 *
 * @example
 * ```ts
 * formatForDisplay('Mod+Shift+S', { platform: 'mac' })
 * // Returns: '⇧ ⌘ S' (symbols separated by spaces on macOS)
 *
 * formatForDisplay('Mod+Shift+S', { platform: 'windows' })
 * // Returns: 'Ctrl+Shift+S'
 *
 * formatForDisplay('Escape')
 * // Returns: 'Esc' (on all platforms)
 *
 * formatForDisplay('Shift', { platform: 'mac' })
 * // Returns: '⇧'
 *
 * formatForDisplay({ key: heldKey })
 * // A key from a KeyboardEvent, such as a held key
 *
 * formatForDisplay(['G', 'H'])
 * // Returns: 'G H'
 *
 * formatForDisplay(
 *   { default: 'Mod+Y', alternates: ['Mod+Shift+Z'] },
 *   { platform: 'windows', alternatesSeparator: ' or ' },
 * )
 * // Returns: 'Ctrl+Y or Ctrl+Shift+Z'
 *
 * formatForDisplay('Mod+[', { platform: 'windows', isolate: true })
 * // Returns: 'Ctrl+[' between U+2066 and U+2069
 * ```
 */
export function formatForDisplay(
  hotkey: ReadonlyArray<DisplayHotkeyChord>,
  options: FormatDisplayOptions & { parts: true },
): Array<Array<string>>
export function formatForDisplay(
  hotkey: DisplayHotkeyChord,
  options: FormatDisplayOptions & { parts: true },
): Array<string>
export function formatForDisplay(
  hotkey: PlatformHotkeys<DisplayPlatformChord>,
  options: FormatDisplayOptions & { parts: true },
): Array<string>
export function formatForDisplay(
  hotkey: PlatformHotkeys<ReadonlyArray<DisplayPlatformChord>>,
  options: FormatDisplayOptions & { parts: true },
): Array<Array<string>>
export function formatForDisplay(
  hotkey: PlatformHotkeys<DisplayPlatformEntry>,
  options: FormatDisplayOptions & { parts: true },
): Array<string> | Array<Array<string>>
export function formatForDisplay(
  hotkey: DisplayHotkey,
  options?: FormatDisplayOptions & { parts?: false },
): string
export function formatForDisplay(
  hotkey: DisplayHotkey,
  options: FormatDisplayOptions,
): string | Array<string> | Array<Array<string>>
export function formatForDisplay(
  hotkey: DisplayHotkey,
  options: FormatDisplayOptions = {},
): string | Array<string> | Array<Array<string>> {
  if (isPlatformHotkeys(hotkey)) {
    const hotkeys = resolveHotkeys(
      hotkey,
      options.platform ?? detectDisplayPlatform(),
    ) as Array<Exclude<DisplayHotkey, PlatformHotkeys<DisplayPlatformEntry>>>
    const separator = options.alternatesSeparator
    if (options.parts || separator == null || hotkeys.length < 2) {
      // The first hotkey, or the first alternate where the platform has
      // only alternates. A platform without a hotkey has no label.
      return hotkeys[0]
        ? formatForDisplay(hotkeys[0], options)
        : options.parts
          ? []
          : ''
    }
    // Each label is isolated by its own call, and the separator as for a
    // sequence.
    return isolateLabel(
      hotkeys
        .map((entry) => formatForDisplay(entry, options))
        .join(isolateLabel(separator, options)),
      options,
    )
  }
  if (Array.isArray(hotkey)) {
    const steps = (hotkey as ReadonlyArray<DisplayHotkeyChord>).map((step) =>
      formatChordParts(step, options),
    )
    if (options.parts) return steps
    const labels = steps.map((parts) => parts.join(chordSeparator(options)))
    const separator = options.sequenceSeparator ?? ' '
    // One isolate keeps a chord in order, but two steps that are both
    // right-to-left letters would still swap, so each step gets its own.
    // A right-to-left separator would swap the steps between two of them,
    // so the separator gets its own too.
    return isolateLabel(
      labels.length > 1
        ? labels
            .map((label) => isolateLabel(label, options))
            .join(isolateLabel(separator, options))
        : labels.join(separator),
      options,
    )
  }
  const parts = formatChordParts(hotkey as DisplayHotkeyChord, options)
  return options.parts
    ? parts
    : isolateLabel(parts.join(chordSeparator(options)), options)
}

/**
 * Wraps a label in U+2066 LEFT-TO-RIGHT ISOLATE and U+2069 POP DIRECTIONAL
 * ISOLATE when `isolate` is set, so right-to-left text around the label
 * can't reorder its keys or mirror its brackets.
 */
function isolateLabel(label: string, options: FormatDisplayOptions): string {
  return options.isolate && label ? `\u2066${label}\u2069` : label
}

/** Detects the platform for a label, warning in development on a server. */
function detectDisplayPlatform(): HotkeyPlatform {
  warnServerPlatform()
  return detectPlatform()
}

function modifierSymbolsEnabled(options: FormatDisplayOptions): boolean {
  const symbols = options.useSymbols ?? true
  return typeof symbols === 'boolean' ? symbols : (symbols.modifiers ?? true)
}

function chordSeparator(options: FormatDisplayOptions): string {
  const platform = options.platform ?? detectDisplayPlatform()
  return (
    options.separatorToken ??
    (platform === 'mac' && modifierSymbolsEnabled(options) ? ' ' : '+')
  )
}

function formatChordParts(
  hotkey: DisplayHotkeyChord,
  options: FormatDisplayOptions,
): Array<string> {
  const platform = options.platform ?? detectDisplayPlatform()
  const symbols = options.useSymbols ?? true
  const modifierSymbols = modifierSymbolsEnabled(options)
  const keySymbols =
    typeof symbols === 'boolean' ? symbols : (symbols.keys ?? true)
  const normalized = normalizeHotkey(hotkey, platform)
  const segments = splitChordParts(normalized)
  // Canonical registration puts Mod first; display resolves it to Command on
  // macOS. Held modifiers, such as `Shift+Control`, take the same order.
  const modifierIndex = (segment: string) => {
    const index = MODIFIER_ORDER.indexOf(
      (segment === 'Mod'
        ? platform === 'mac'
          ? 'Meta'
          : 'Control'
        : segment) as CanonicalModifier,
    )
    return index === -1 ? MODIFIER_ORDER.length : index
  }
  segments.sort((a, b) => modifierIndex(a) - modifierIndex(b))
  return segments.map((segment) =>
    formatKey(segment, platform, modifierSymbols, keySymbols, options),
  )
}

/**
 * The key a layout map gives for a physical code, or undefined for a missing
 * or empty entry. Layout entries are what the key types, so their case and
 * whitespace names are normalized like event keys.
 */
function layoutKey(
  code: string,
  layoutMap: FormatDisplayOptions['layoutMap'],
): string | undefined {
  const mapped = layoutMap?.get(code)
  return mapped ? normalizeKeyName(mapped) : undefined
}

function formatKey(
  segment: string,
  platform: HotkeyPlatform,
  modifierSymbols: boolean,
  keySymbols: boolean,
  options: FormatDisplayOptions,
): string {
  const modifier = modifierAlias(segment)
  if (modifier) {
    // keyLabels names modifiers canonically, so Mod resolves first.
    const canonical =
      modifier === 'Mod' ? (platform === 'mac' ? 'Meta' : 'Control') : modifier
    const label = ownValue(options.keyLabels, canonical)
    if (label !== undefined) return label
    return platform === 'mac'
      ? modifierSymbols
        ? MAC_MODIFIER_SYMBOLS[modifier]
        : MAC_MODIFIER_LABELS[modifier]
      : platform === 'windows'
        ? WINDOWS_MODIFIER_LABELS[modifier]
        : LINUX_MODIFIER_LABELS[modifier]
  }
  const code = physicalCodeOf(segment)
  const label = ownValue(options.keyLabels, code ?? segment)
  if (label !== undefined) return label
  // Shorten conventional position labels for display only; stored identity is unchanged.
  const numpad = code?.startsWith('Numpad') ?? false
  let displayKey = code ?? segment
  const mappedKey = code ? layoutKey(code, options.layoutMap) : undefined
  if (mappedKey) {
    displayKey = mappedKey
  } else if (code) {
    // The extra ISO and JIS keys have no US key: use their keycap legends.
    const intl = ownValue(INTL_KEY_LABELS, code)
    if (intl !== undefined) return intl
    // Numpad keys keep their names (Add, not +) and gain a prefix below.
    displayKey = numpad ? code.slice(6) : (codeToLogicalKey(code) ?? code)
  }
  const display =
    ownValue(
      keySymbols ? KEY_DISPLAY_SYMBOLS : PUNCTUATION_KEY_DISPLAY_LABELS,
      displayKey,
    ) ?? displayKey
  // Retain numpad identity while making longer names such as MemoryAdd readable.
  return numpad
    ? `Numpad ${display.replace(/([a-z])([A-Z])/g, '$1 $2')}`
    : display
}

/**
 * Options for formatting hotkeys for display.
 */
export interface FormatDisplayOptions {
  /**
   * The target platform. Without it, `formatForDisplay` detects the platform
   * in the browser and uses `'linux'` on a server.
   */
  platform?: HotkeyPlatform
  /** Whether to use symbols for the display. Defaults to true. */
  useSymbols?: boolean | { modifiers?: boolean; keys?: boolean }
  /** Return individual key labels instead of a joined string. Default: false. */
  parts?: boolean
  /**
   * An already-resolved code-to-key map, such as KeyboardLayoutMap or Map.
   * Used only for physical bindings. Mapped keys receive normal display formatting;
   * missing or empty entries use conventional fallback labels. The caller owns
   * loading and refreshing the map; this formatter never calls browser APIs.
   */
  layoutMap?: { get: (code: string) => string | undefined }
  /**
   * Final display overrides for logical keys, physical codes, or modifiers;
   * take precedence over layoutMap and the platform's modifier labels and
   * symbols. Modifiers match by canonical name (`Control`, `Shift`, `Alt`,
   * `Meta`), so `Mod` uses the `Meta` label on macOS and the `Control` label
   * elsewhere. Never changes matching.
   */
  keyLabels?: Readonly<Record<string, string>>
  /** Override the separator between display tokens. Defaults to platform-specific formatting when null/undefined. */
  separatorToken?: string | null
  /** Separator between sequence steps. Default: a space. */
  sequenceSeparator?: string
  /**
   * Separator between the hotkeys of a hotkey object with `alternates`, such
   * as `' or '`. With it, the label lists every hotkey for the platform.
   * Without it, or with `null`, the label shows the first one. Pass `null` to
   * turn off a separator from a provider's defaults. Has no effect with
   * `parts: true`.
   */
  alternatesSeparator?: string | null
  /**
   * Wrap the label in the invisible Unicode characters U+2066 and U+2069,
   * which keep its keys in left-to-right order inside right-to-left text.
   * Each step of a sequence and each separator between steps is wrapped
   * too. Use it on a right-to-left page
   * where the label is part of a longer string, such as a `placeholder` or
   * the text of an `<option>`. Where the label has its own element, set
   * `dir="ltr"` on that element instead. Has no effect with `parts: true`.
   * Default: false.
   */
  isolate?: boolean
}

/** Options for formatting a hotkey for `aria-keyshortcuts`. */
export interface FormatAriaOptions {
  /**
   * The target platform, for resolving `Mod`. Without it, `formatForAria`
   * detects the platform in the browser and uses `'linux'` on a server.
   */
  platform?: HotkeyPlatform
  /**
   * An already-resolved code-to-key map, such as KeyboardLayoutMap or Map.
   * Used only for physical bindings, to name the key the user presses.
   * Missing or empty entries use the key at that position on a US keyboard.
   */
  layoutMap?: { get: (code: string) => string | undefined }
}

/**
 * A key as `aria-keyshortcuts` names it, or undefined when it has no name
 * there. The spec spells the plus key `Plus` and the space bar `Space`,
 * because `+` and spaces separate its tokens.
 */
function ariaKeyName(key: string): string | undefined {
  const name = normalizeKeyName(key)
  if (name === '+') return 'Plus'
  return name && !/\s/.test(name) ? name : undefined
}

/** The key a physical code presses, for `aria-keyshortcuts`. */
function ariaCodeName(
  code: string,
  layoutMap: FormatAriaOptions['layoutMap'],
): string | undefined {
  const key =
    layoutKey(code, layoutMap) ??
    ownValue(INTL_KEY_LABELS, code) ??
    codeToLogicalKey(code) ??
    ownValue(NUMPAD_KEY_VALUES, code) ??
    (CODE_ONLY_NAMES.test(code) ? undefined : code)
  return key === undefined ? undefined : ariaKeyName(key)
}

/**
 * Formats a hotkey for an `aria-keyshortcuts` attribute so screen readers can
 * announce the shortcut. `Mod+K` becomes `Meta+K` on macOS and `Control+K`
 * elsewhere.
 *
 * Modifiers use the ARIA names (`Control`, `Alt`, `Shift`, `Meta`) and come
 * before the key. Keys use `KeyboardEvent.key` values, such as `K`, `/`,
 * `Escape`, or `ArrowUp`, with `Space` for the space bar and `Plus` for the
 * plus key. A physical binding names the key at that position, so `[KeyQ]`
 * becomes `Q`, or the key from `layoutMap` such as `A` on a French AZERTY
 * keyboard. Logical punctuation stays as written, so `'?'` stays `?` even
 * where it takes Shift to type.
 *
 * Returns `undefined` when the hotkey has no ARIA form, so the attribute is
 * omitted. This applies to empty or `null` hotkeys, multi-step sequences,
 * standalone modifiers, and physical codes with no key value such as
 * `[NumpadMemoryAdd]`. A one-step sequence formats like its chord.
 *
 * A hotkey object with `alternates` lists every chord for the platform,
 * separated by spaces, which is how the attribute names more than one
 * shortcut. Its sequences are left out. For two unrelated shortcuts on one
 * control, join both formatted values with a space.
 * In a server-rendered app, use your adapter's formatter or pass `platform`.
 * Without a `platform` option, `formatForAria` uses `'linux'` on the server,
 * like `formatForDisplay`.
 *
 * @param input - A hotkey string, raw object, parsed chord, hotkey object, or nothing
 * @param options - The platform and keyboard layout
 * @returns The attribute value, or `undefined` when there is none
 *
 * @example
 * ```ts
 * formatForAria('Mod+K', { platform: 'mac' }) // 'Meta+K'
 * formatForAria('Mod+Shift+P', { platform: 'windows' }) // 'Control+Shift+P'
 * formatForAria('Shift+Space') // 'Shift+Space'
 * formatForAria(['G', 'H']) // undefined
 * formatForAria({ default: 'Mod+Y', alternates: ['Mod+Shift+Z'] }, { platform: 'windows' })
 * // 'Control+Y Control+Shift+Z'
 * ```
 */
export function formatForAria(
  input: DisplayHotkey | null | undefined,
  options: FormatAriaOptions = {},
): string | undefined {
  if (!input) return undefined
  const platform = options.platform ?? detectDisplayPlatform()
  // The attribute takes a list of shortcuts, so alternates are listed too.
  const hotkeys = isPlatformHotkeys(input)
    ? (resolveHotkeys(input, platform) as Array<
        Exclude<DisplayHotkey, PlatformHotkeys<DisplayPlatformEntry>>
      >)
    : [input]
  const shortcuts = new Set<string>()
  for (const hotkey of hotkeys) {
    let chord: DisplayHotkeyChord
    if (Array.isArray(hotkey)) {
      // A sequence has no ARIA form: a shortcut is keys pressed together.
      if (hotkey.length !== 1) continue
      chord = (hotkey as ReadonlyArray<DisplayHotkeyChord>)[0]!
    } else {
      chord = hotkey as DisplayHotkeyChord
    }
    const parsed = parseHotkey(chord, platform)
    if (!chordHasKey(parsed)) continue
    const key =
      parsed.code !== undefined
        ? ariaCodeName(parsed.code, options.layoutMap)
        : ariaKeyName(parsed.key)
    if (key === undefined) continue
    shortcuts.add(
      [
        ...MODIFIER_ORDER.filter((modifier) =>
          parsed.modifiers.includes(modifier),
        ),
        key,
      ].join('+'),
    )
  }
  return shortcuts.size > 0 ? [...shortcuts].join(' ') : undefined
}
