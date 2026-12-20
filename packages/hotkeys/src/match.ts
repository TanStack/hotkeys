import { chordHasKey, hotkeySteps, parsedChordsEqual } from './_chord'
import { isSequenceStep, keepsSequenceProgress } from './_keyboard-event'
import { matchKeyboardEvent } from './_match'
import { DEFAULT_SEQUENCE_TIMEOUT } from './constants'
import { formatHotkey } from './format'
import { normalizeHotkey, parseHotkey } from './parse'
import { detectPlatform } from './platform'
import type {
  HotkeyCallback,
  HotkeyChord,
  HotkeyChordCallbackContext,
  ParsedHotkeyChord,
  RegisterableChordOrSequence,
  RegisterableHotkeyChord,
  RegisterableHotkeySequence,
} from './hotkey.types'
import type { HotkeyPlatform } from './platform'

/**
 * Parses a chord string or chord object. A parsed chord, which lists its
 * `modifiers`, is used as given, so matching it stays cheap.
 */
function toParsedChord(
  chord: RegisterableHotkeyChord | ParsedHotkeyChord,
  platform: HotkeyPlatform,
): ParsedHotkeyChord {
  return typeof chord === 'object' && 'modifiers' in chord
    ? chord
    : parseHotkey(chord, platform)
}

/**
 * Checks if a KeyboardEvent matches a hotkey.
 *
 * Physical bindings such as `Mod+[KeyS]` match `event.code` exactly.
 * Logical bindings match `event.key`, the character the key types on the
 * user's keyboard layout. Letters match without regard to case, and Shift
 * that typed a symbol, such as `?`, does not need to be written.
 *
 * When `event.key` cannot name the shortcut, the key's conventional position
 * (`event.code`) stands in. That covers non-Latin letters, dead keys, the
 * digit row, symbols typed with Shift, and what macOS Option types. A symbol
 * that US Shift types names its US key. For example, pressing Shift and /
 * on a US keyboard matches `?`. Bind the character directly.
 * On the digit row, `-`, `+`, and `=` typed with Control alone, or Command
 * alone on macOS, don't stand in because those presses zoom the page. For
 * example, AZERTY Ctrl+- doesn't fire `Mod+6`.
 * With Option held on macOS, the letter comes from the keycap (`event.keyCode`)
 * when the browser reports one. A named key such as `End` and a character
 * typed with AltGr match only as themselves, and so does an ASCII letter
 * outside the digit row. An `'Unidentified'` key falls back to its position,
 * except on letter and numpad keys.
 *
 * Turkish `ı` is its own letter: an `ı` binding never fires on the `i` key,
 * but `I` fires on the `ı` key. Keys pressed while an input method editor is
 * composing match nothing.
 *
 * A chord object is read as `register` reads it, so one with a physical key
 * in `key`, such as `{ key: '[KeyS]' }`, throws. Use `code: 'KeyS'` instead.
 *
 * @param event - The KeyboardEvent to check
 * @param chord - The chord to match against: a string, a chord object as
 * `register` takes it, or a parsed chord
 * @param platform - The target platform for resolving 'Mod' (defaults to auto-detection)
 * @returns True if the event matches the chord
 *
 * @example
 * ```ts
 * document.addEventListener('keydown', (event) => {
 *   if (matchesKeyboardEvent(event, 'Mod+S')) {
 *     event.preventDefault()
 *     handleSave()
 *   }
 * })
 * ```
 */
export function matchesKeyboardEvent(
  event: KeyboardEvent,
  chord: RegisterableHotkeyChord | ParsedHotkeyChord,
  platform: HotkeyPlatform = detectPlatform(),
): boolean {
  const parsed = toParsedChord(chord, platform)
  // Registrations always have a key; a chord passed here may not.
  if (!chordHasKey(parsed)) return false
  return matchKeyboardEvent(event, parsed, platform).matched
}

/**
 * Options for creating a chord handler.
 */
export interface CreateHotkeyChordHandlerOptions {
  /** Prevent the default browser action when the chord matches. Defaults to true */
  preventDefault?: boolean
  /** Stop event propagation when the chord matches. Defaults to true */
  stopPropagation?: boolean
  /** The target platform for resolving 'Mod' */
  platform?: HotkeyPlatform
}

/**
 * Creates a keyboard event handler that calls the callback when the chord
 * matches. For sequences, use `createSequenceMatcher`.
 *
 * @param chord - The chord to match: a string, a chord object as `register`
 * takes it, or a parsed chord
 * @param callback - The function to call when the hotkey matches
 * @param options - Options for matching and handling
 * @returns A function that can be used as an event handler
 *
 * @example
 * ```ts
 * const handler = createHotkeyChordHandler('Mod+S', (event, { hotkey, parsedChord }) => {
 *   console.log(`${hotkey} was pressed`)
 *   handleSave()
 * })
 *
 * document.addEventListener('keydown', handler)
 * ```
 */
export function createHotkeyChordHandler(
  chord: RegisterableHotkeyChord | ParsedHotkeyChord,
  callback: HotkeyCallback<HotkeyChordCallbackContext>,
  options: CreateHotkeyChordHandlerOptions = {},
): (event: KeyboardEvent) => void {
  const { preventDefault, stopPropagation, platform } = options
  const handler = chordHandler(
    chord,
    callback,
    preventDefault,
    stopPropagation,
    platform ?? detectPlatform(),
  )
  return (event: KeyboardEvent) => {
    handler(event)
  }
}

/** A chord handler that returns whether the event matched. */
function chordHandler(
  chord: RegisterableHotkeyChord | ParsedHotkeyChord,
  callback: HotkeyCallback<HotkeyChordCallbackContext>,
  preventDefault = true,
  stopPropagation = true,
  resolvedPlatform: HotkeyPlatform,
): (event: KeyboardEvent) => boolean {
  const parsed = toParsedChord(chord, resolvedPlatform)
  // As register reports it: strings as written, chord objects in normalized
  // form. A parsed chord is formatted, since `register` doesn't take one.
  const hotkeyString: HotkeyChord =
    typeof chord === 'string'
      ? chord
      : parsed === chord
        ? (formatHotkey(parsed) as HotkeyChord)
        : normalizeHotkey(chord, resolvedPlatform)

  const context: HotkeyChordCallbackContext = {
    kind: 'chord',
    hotkey: hotkeyString,
    parsedChord: parsed,
  }

  return (event: KeyboardEvent) => {
    const matches = matchesKeyboardEvent(event, parsed, resolvedPlatform)
    if (matches) {
      if (preventDefault) {
        event.preventDefault()
      }
      if (stopPropagation) {
        event.stopPropagation()
      }
      callback(event, context)
    }
    return matches
  }
}

export type MultiHotkeyChordHandler = {
  [K in HotkeyChord]?: HotkeyCallback<HotkeyChordCallbackContext>
}

/**
 * Creates a handler that matches several chords.
 *
 * @param handlers - A map of chord strings to their handlers
 * @param options - Options for matching and handling
 * @returns A function that can be used as an event handler
 *
 * @example
 * ```ts
 * const handler = createMultiHotkeyChordHandler({
 *   'Mod+S': (event, { hotkey }) => handleSave(),
 *   'Mod+Z': (event, { hotkey }) => handleUndo(),
 *   'Mod+Shift+Z': (event, { hotkey }) => handleRedo(),
 * })
 *
 * document.addEventListener('keydown', handler)
 * ```
 */
export function createMultiHotkeyChordHandler(
  handlers: MultiHotkeyChordHandler,
  options: CreateHotkeyChordHandlerOptions = {},
): (event: KeyboardEvent) => void {
  // Read the options and the platform once for every chord.
  const { preventDefault, stopPropagation, platform } = options
  const resolvedPlatform = platform ?? detectPlatform()
  // Pre-parse all hotkeys for efficiency
  const chordHandlers = Object.entries(handlers)
    .filter(
      (entry): entry is [string, HotkeyCallback<HotkeyChordCallbackContext>] =>
        Boolean(entry[1]),
    )
    .map(([hotkey, handler]) =>
      chordHandler(
        hotkey as HotkeyChord,
        handler,
        preventDefault,
        stopPropagation,
        resolvedPlatform,
      ),
    )

  return (event: KeyboardEvent) => {
    // Only handle the first match
    chordHandlers.some((handler) => handler(event))
  }
}

/**
 * Compares normalized hotkey identity, including all four modifiers.
 * Sequences are equal when every step is equal; a one-step sequence equals its chord.
 * Aliases resolve on the supplied platform. A physical code and a logical key
 * remain distinct even when one keyboard event could match both.
 */
export function areHotkeysEqual(
  left: RegisterableChordOrSequence,
  right: RegisterableChordOrSequence,
  platform = detectPlatform(),
): boolean {
  const a = hotkeySteps(left)
  const b = hotkeySteps(right)
  // Steps are parsed as they are compared, so a step that cannot be parsed
  // throws only when the steps before it are equal.
  return (
    a.length === b.length &&
    a.every((step, index) =>
      parsedChordsEqual(
        parseHotkey(step, platform),
        parseHotkey(b[index]!, platform),
      ),
    )
  )
}

/**
 * Creates a simple sequence matcher for one-off use.
 *
 * This is a low-level helper that does not support ignoreInputs, target,
 * or other HotkeyOptions. Callers must handle input filtering themselves
 * if attaching to document.
 *
 * Modifier presses, auto-repeats, and keys an input method editor reads are
 * not steps. Lock keys such as CapsLock and NumLock, Fn, and dead keys advance
 * the sequence when they match the next step and otherwise keep its progress.
 *
 * @param sequence - The sequence of hotkeys to match
 * @param options - Options including timeout
 * @returns An object with match() and reset() methods
 *
 * @example
 * ```ts
 * const matcher = createSequenceMatcher(['G', 'G'], { timeout: 500 })
 *
 * document.addEventListener('keydown', (event) => {
 *   if (matcher.match(event)) {
 *     console.log('Sequence matched!')
 *   }
 * })
 * ```
 */
export function createSequenceMatcher(
  sequence: RegisterableHotkeySequence,
  options: { timeout?: number; platform?: HotkeyPlatform } = {},
): {
  match: (event: KeyboardEvent) => boolean
  reset: () => void
  getProgress: () => number
} {
  const platform = options.platform ?? detectPlatform()
  const timeout = options.timeout ?? DEFAULT_SEQUENCE_TIMEOUT
  const parsedSequence = parseHotkey(sequence, platform)

  let currentIndex = 0
  let lastKeyTime = 0

  return {
    match(event: KeyboardEvent): boolean {
      // An event that is not a step must not refresh the timeout.
      if (!isSequenceStep(event)) return false
      const now = Date.now()

      if (currentIndex > 0 && now - lastKeyTime > timeout) {
        currentIndex = 0
      }

      const expected = parsedSequence[currentIndex]
      if (!expected) {
        return false
      }

      if (matchesKeyboardEvent(event, expected, platform)) {
        lastKeyTime = now
        currentIndex++

        if (currentIndex >= parsedSequence.length) {
          currentIndex = 0
          return true
        }
      } else if (currentIndex > 0) {
        if (matchesKeyboardEvent(event, parsedSequence[0]!, platform)) {
          currentIndex = 1
          lastKeyTime = now
        } else if (!keepsSequenceProgress(event)) {
          currentIndex = 0
        }
      }

      return false
    },

    reset(): void {
      // `lastKeyTime` is read only while a step is matched, and matching the
      // first step sets it, so reset leaves it.
      currentIndex = 0
    },

    getProgress(): number {
      return currentIndex
    },
  }
}
