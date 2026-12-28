import { splitChordParts } from './_chord'
import { INITIAL_RECORDER_STATE } from './_constants'
import { isTypingEvent } from './_event-target'
import { resolveMaybeGetter } from './_getter'
import { isModifierPress, normalizeKeyboardEvent } from './_keyboard-event'
import { listen } from './_listen'
import { chordRejection, hotkeyChordFromKeydown } from './_recorder-chord'
import {
  beginRecording,
  captureRecordingEvent,
  endRecording,
  stopRecordingRelease,
} from './_recording-guard'
import { createStore } from './_store'
import { findHotkeyConflicts } from './conflicts'
import { parseHotkey, simplifyHotkey } from './parse'
import { detectPlatform } from './platform'
import type { Store } from './_store'
import type { HotkeyConflict, HotkeyConflictOptions } from './conflicts'
import type {
  Hotkey,
  HotkeyChord,
  HotkeySequence,
  MaybeGetter,
  ParsedHotkeyChord,
} from './hotkey.types'
import type { HotkeyPlatform } from './platform'

/**
 * How the recorder writes the pressed key:
 *
 * - `'auto'` (default): by what the press typed, written as by hand, such as
 *   `Mod+S`, `Shift+Enter`, `?` for Shift+/ and `@` for German AltGr+Q. The
 *   result compares equal to a hotkey written by hand, and its label follows
 *   the user's keyboard layout. With Control, Command or Alt, a digit-row key
 *   records its digit (AZERTY Ctrl+& is `Mod+1`). Recorded by code: macOS
 *   Option with a symbol, such as `Alt+[Slash]`, dead keys, the numpad digits
 *   and decimal key, and Shift with a numpad operator.
 * - `'code'`: always by physical code, such as `Mod+[KeyS]`. The hotkey names
 *   a position on the keyboard, whatever that key types.
 * - `'key'`: by the character or key name the press produced, such as
 *   `Alt+ß` for macOS Option+S.
 *
 * `'auto'` and `'key'` never write Shift with a symbol, which the types
 * reject: Shift+/ records `?`. Where the symbol alone wouldn't fire on the
 * press, or macOS Command may have reported the unshifted character, they
 * record the key's position instead: Dvorak Cmd+Shift+/ records
 * `Mod+Shift+[BracketLeft]`.
 */
export type RecorderKeyMode = 'auto' | 'code' | 'key'

/**
 * Why the recorder rejected a key press or a recording:
 *
 * - `'alt-graph'`: AltGr was held and typed nothing the mode can record:
 *   recording by code rejects every AltGr press, `'auto'` rejects a dead key,
 *   and both `'auto'` and `'key'` reject AltGr that typed nothing new, such
 *   as AltGr+Home on Linux, because no hotkey matches that press. On
 *   Windows, AltGr with a key it doesn't change counts as Control+Alt, which
 *   no mode rejects: AltGr+Home records `Mod+Alt+Home`, or `Mod+Alt+[Home]` by code.
 * - `'missing-code'`: the event has no usable physical key code. Recording by
 *   code always needs one. `recordBy: 'auto'` records what the press typed
 *   instead, and rejects only a press that typed nothing it can record.
 * - `'whitespace'`: the key is a whitespace character, which a hotkey can't
 *   hold.
 * - `'validation'`: your `validate` callback rejected the recording.
 * - `'conflict'`: the recording conflicts with registered hotkeys.
 */
export type RecorderRejectionReason =
  | 'alt-graph'
  | 'missing-code'
  | 'whitespace'
  | 'validation'
  | 'conflict'

export interface RecorderRejection {
  reason: RecorderRejectionReason
  /** The message your `validate` callback returned, when it returned one. */
  message?: string
  /** The rejected chord or sequence, when one was recorded. */
  hotkey?: Hotkey
  conflicts?: Array<HotkeyConflict>
}

export interface RecorderOptions {
  /**
   * Usually keep `'auto'`. It records the intended character where possible
   * and falls back to a code when needed to reproduce the press. Choose
   * `'code'` only for fixed positions. Save the recorded binding unchanged.
   */
  recordBy?: RecorderKeyMode
  /** Platform used for Mod and AltGraph handling. Defaults to platform detection. */
  platform?: HotkeyPlatform
  /** Opt in to live-registry conflicts, including sequence prefixes. Default: false. */
  detectConflicts?: boolean | HotkeyConflictOptions
  /** Rejected candidates leave recording active. */
  onReject?: (rejection: RecorderRejection) => void
}

/** Validation context for a recorded chord. */
export interface HotkeyChordRecorderValidationContext {
  kind: 'chord'
  /** The event that recorded the chord. */
  event: KeyboardEvent
  /** The chord with `Mod` resolved for the recorder's platform. */
  parsedChord: ParsedHotkeyChord
  /**
   * The platform the chord was recorded on. `Control` recorded on macOS and
   * `Meta` recorded elsewhere mean other keys on the other platforms, so
   * store it with the hotkey if users sync bindings across machines.
   */
  platform: HotkeyPlatform
}

/** Validation context for a recorded sequence. */
export interface HotkeySequenceRecorderValidationContext {
  kind: 'sequence'
  /** The event that recorded each step. */
  events: ReadonlyArray<KeyboardEvent>
  /** Each step with `Mod` resolved for the recorder's platform. */
  parsedSequence: Array<ParsedHotkeyChord>
  /** The platform the sequence was recorded on. */
  platform: HotkeyPlatform
}

/**
 * Validation context for a recorded chord or sequence. Narrow with `kind` to
 * read `parsedChord` or `parsedSequence`.
 */
export type HotkeyRecorderValidationContext =
  | HotkeyChordRecorderValidationContext
  | HotkeySequenceRecorderValidationContext

/**
 * State interface for the HotkeyRecorder. Adapters narrow `THotkey` to the
 * kind their recorder records.
 */
export interface HotkeyRecorderState<THotkey extends Hotkey = Hotkey> {
  /** Whether recording is currently active */
  isRecording: boolean
  /** Chords recorded so far in a multi-step recording (empty for `maxSteps: 1`) */
  steps: HotkeySequence
  /** The last committed hotkey: a chord, or a sequence of two or more steps */
  recordedHotkey: THotkey | null
}

/** The recorder controls that framework adapters return. */
export interface HotkeyRecorderActions {
  /** Start recording a new hotkey */
  startRecording: () => void
  /** Stop recording without calling onCancel */
  stopRecording: () => void
  /** Cancel recording and call onCancel */
  cancelRecording: () => void
  /** Commit the recorded steps now (multi-step recordings) */
  commitRecording: () => void
}

/** Which keys commit a multi-step recording before it reaches `maxSteps`. */
export type HotkeyRecorderCommitKeys = 'enter' | 'none'

interface HotkeyRecorderBaseOptions extends RecorderOptions {
  /**
   * Optional callback when recording is cancelled: Escape without modifiers,
   * Tab without `recordTab`, or the window losing focus with `cancelOnBlur`
   */
  onCancel?: () => void
  /**
   * Whether to cancel recording when the window loses focus, as when the user
   * switches apps or tabs, opens browser devtools, or clicks into an iframe.
   * Keys pressed elsewhere never reach the page. Focus moving to another
   * element on the page doesn't cancel. Default: true
   */
  cancelOnBlur?: boolean
  /**
   * The window to record key presses in, or its document, such as a
   * Picture-in-Picture window that holds the recorder's button. Recording
   * listens only there, and `cancelOnBlur` follows that window. Closing the
   * window cancels, and a closed window doesn't start recording. Read when
   * recording starts. Default: the page's `window`
   */
  target?: Window | Document | null
  /**
   * Optional callback when the recording is cleared: Backspace/Delete with no
   * modifiers and no recorded steps
   */
  onClear?: () => void
  /**
   * Whether to ignore keyboard events from input-like elements (text inputs,
   * textarea, select, contenteditable) while recording. When true, typing in
   * inputs passes through normally, and so does Escape with a modifier.
   * Escape alone still cancels. Defaults to true.
   */
  ignoreInputs?: boolean
  /**
   * Whether to record Tab and Shift+Tab. By default they cancel recording and
   * move focus, so keyboard users can leave the recorder. Tab with Control,
   * Alt, or Meta isn't affected. When true, tell users that Escape cancels.
   * Default: false
   */
  recordTab?: boolean
}

/** Options for recording a single chord. This is the default (`maxSteps: 1`). */
export interface HotkeyChordRecorderOptions extends HotkeyRecorderBaseOptions {
  /** Maximum number of chords to record. Default: 1 */
  maxSteps?: 1
  /** Return true to accept, or false or a message to reject while staying in recording mode. The message is passed to `onReject`. */
  validate?: (
    hotkey: HotkeyChord,
    context: HotkeyChordRecorderValidationContext,
  ) => boolean | string
  /**
   * Callback when a chord is successfully recorded. `context` is the one
   * `validate` received, with the key press that recorded the chord.
   */
  onRecord: (
    hotkey: HotkeyChord,
    context: HotkeyChordRecorderValidationContext,
  ) => void
}

/**
 * Options for recording up to `maxSteps` chords. A one-step recording commits
 * as a chord string; two or more steps commit as a sequence.
 */
export interface HotkeySequenceRecorderOptions extends HotkeyRecorderBaseOptions {
  /** Maximum number of chords to record. Reaching it commits automatically. Use `Infinity` for no limit. */
  maxSteps: number
  /** Return true to accept, or false or a message to reject while staying in recording mode. The message is passed to `onReject`. */
  validate?: (
    hotkey: Hotkey,
    context: HotkeyRecorderValidationContext,
  ) => boolean | string
  /**
   * Callback when a hotkey is successfully recorded. `context` is the one
   * `validate` received, with the key press that recorded each step.
   */
  onRecord: (hotkey: Hotkey, context: HotkeyRecorderValidationContext) => void
  /** Whether plain Enter commits the recorded steps. Default: 'enter' */
  commitKeys?: HotkeyRecorderCommitKeys
  /** Commit automatically after this many milliseconds without a new step. Disabled when unset or 0. */
  idleTimeoutMs?: number
}

/**
 * Options for HotkeyRecorder. `maxSteps` (default 1) selects between recording
 * a single chord and recording a sequence.
 */
export type HotkeyRecorderOptions =
  | HotkeyChordRecorderOptions
  | HotkeySequenceRecorderOptions

/** Internal view of either options shape. */
type ResolvedRecorderOptions = HotkeyRecorderBaseOptions & {
  maxSteps?: number
  validate?: (
    hotkey: Hotkey,
    context: HotkeyRecorderValidationContext,
  ) => boolean | string
  onRecord: (hotkey: Hotkey, context: HotkeyRecorderValidationContext) => void
  commitKeys?: HotkeyRecorderCommitKeys
  idleTimeoutMs?: number
}

/**
 * Framework-agnostic class for recording keyboard shortcuts.
 *
 * With the default `maxSteps: 1`, the first valid chord commits. With a larger
 * `maxSteps`, each chord adds a step; the recording commits on Enter (unless
 * `commitKeys: 'none'`), after `idleTimeoutMs`, or when it reaches `maxSteps`.
 * Backspace/Delete removes the last step, and on an empty recording calls
 * `onClear`. Escape cancels, and Escape with a modifier, such as Mod+Escape,
 * is recorded. Tab and Shift+Tab cancel and move focus unless
 * `recordTab` is true. The window losing focus cancels unless `cancelOnBlur`
 * is false. A one-step result is a chord string.
 *
 * State Management:
 * - Uses TanStack Store for reactive state management
 * - State can be accessed via `recorder.store.state` when using the class directly
 * - When using framework adapters, use the `useHotkeyRecorder` hook for reactive state
 *
 * @example
 * ```ts
 * const recorder = new HotkeyRecorder({
 *   onRecord: (hotkey) => {
 *     console.log('Recorded:', hotkey) // 'Mod+S'
 *   },
 * })
 *
 * const sequenceRecorder = new HotkeyRecorder({
 *   maxSteps: Infinity,
 *   onRecord: (hotkey) => {
 *     console.log('Recorded:', hotkey) // 'Mod+S' or ['G', 'H']
 *   },
 * })
 *
 * recorder.start()
 * // ... later
 * recorder.destroy()
 * ```
 */
export class HotkeyRecorder {
  readonly store: Store<HotkeyRecorderState> = createStore<HotkeyRecorderState>(
    INITIAL_RECORDER_STATE,
  )

  #keydownHandler: ((event: KeyboardEvent) => void) | null = null
  /** The window the current recording listens in. */
  #view: Window | null = null
  #optionsSource: MaybeGetter<HotkeyRecorderOptions>
  #optionOverrides: Partial<ResolvedRecorderOptions> = {}
  #platform: HotkeyPlatform
  #events: Array<KeyboardEvent> = []
  #idleTimer: ReturnType<typeof setTimeout> | null = null
  // Switching apps or tabs blurs the window
  #blurHandler = () => {
    if (this.#options.cancelOnBlur !== false) this.cancel()
  }

  // A closed window can't send the keys that would end the recording.
  #closeHandler = () => this.cancel()

  get #options(): ResolvedRecorderOptions {
    return {
      ...(resolveMaybeGetter(this.#optionsSource) as ResolvedRecorderOptions),
      ...this.#optionOverrides,
    }
  }

  get #maxSteps(): number {
    return Math.max(1, this.#options.maxSteps ?? 1)
  }

  constructor(options: MaybeGetter<HotkeyChordRecorderOptions>)
  constructor(options: MaybeGetter<HotkeySequenceRecorderOptions>)
  constructor(options: MaybeGetter<HotkeyRecorderOptions>) {
    this.#optionsSource = options
    this.#platform = detectPlatform()
  }

  /**
   * Updates the recorder options, including callbacks.
   * This allows framework adapters to sync callback changes without recreating the recorder.
   */
  setOptions(options: Partial<HotkeyRecorderOptions>): void {
    this.#optionOverrides = {
      ...this.#optionOverrides,
      ...(options as Partial<ResolvedRecorderOptions>),
    }
  }

  #clearIdleTimer(): void {
    clearTimeout(this.#idleTimer ?? undefined)
    this.#idleTimer = null
  }

  #scheduleIdleTimer(): void {
    this.#clearIdleTimer()
    const ms = this.#maxSteps > 1 ? this.#options.idleTimeoutMs : undefined
    // Browsers run a delay over 0x7fffffff at once, `Infinity` included.
    if (
      ms === undefined ||
      ms <= 0 ||
      ms > 0x7fffffff ||
      this.store.state.steps.length === 0
    ) {
      return
    }
    // Ending a recording or emptying its steps clears the timer, so it only
    // fires while steps are recorded
    this.#idleTimer = setTimeout(() => {
      this.#idleTimer = null
      this.commit()
    }, ms)
  }

  /**
   * Start recording a new hotkey.
   *
   * Sets up a keydown event listener that captures keyboard events
   * and records chords according to `maxSteps`.
   */
  start(): void {
    // Prevent starting recording if already recording. Without a document
    // there are no key events, and server renders rarely run cleanup.
    if (this.#keydownHandler || typeof document === 'undefined') {
      return
    }

    const { target } = this.#options
    const view = !target
      ? window
      : 'document' in target
        ? target
        : target.defaultView
    // A closed window, or a document without one, sends no key events.
    if (!view || view.closed) return
    // Ending a recording cleared its idle timer and events
    beginRecording(this, view)
    // After beginRecording: another recorder's onCancel can stop this one
    this.#view = view
    this.store.setState(() => ({
      ...INITIAL_RECORDER_STATE,
      isRecording: true,
    }))

    const handler = (event: KeyboardEvent) => {
      // Ending the recording removes this listener, but happy-dom still runs a
      // listener that an earlier one removed during the same dispatch.
      if (!this.#keydownHandler) {
        return
      }

      const options = this.#options
      const platform = options.platform ?? this.#platform
      const normalized = normalizeKeyboardEvent(event, platform)
      // Normalized flags include AltGr reported as Control+Alt on Windows.
      const unmodified =
        !normalized.ctrl &&
        !normalized.shift &&
        !normalized.alt &&
        !normalized.meta &&
        !normalized.altGraph
      // Escape alone cancels, even from a text field. With a modifier, such
      // as Mod+Escape, it's a chord to record like any other.
      const cancels = event.key === 'Escape' && unmodified

      // If ignoreInputs is enabled (default) and focus is in a text field,
      // let the event pass through so the user can type normally. Buttons
      // don't count: focus often stays on the button that started recording.
      if (
        options.ignoreInputs !== false &&
        !cancels &&
        isTypingEvent(event, view.document)
      )
        return

      if (normalized.isComposing) return
      captureRecordingEvent(event)
      // Tab and Shift+Tab leave the recorder: the browser moves focus, and
      // registered hotkeys still skip the press.
      if (
        event.key === 'Tab' &&
        !options.recordTab &&
        !normalized.ctrl &&
        !normalized.alt &&
        !normalized.meta &&
        !normalized.altGraph
      ) {
        this.cancel()
        return
      }
      event.preventDefault()
      event.stopPropagation()
      // A repeat continues a press the page may have seen begin.
      if (event.repeat) return
      stopRecordingRelease(event)

      if (cancels) {
        this.cancel()
        return
      }
      const multiStep = this.#maxSteps > 1

      // Backspace/Delete removes the last step, or clears an empty recording
      if ((event.key === 'Backspace' || event.key === 'Delete') && unmodified) {
        if (this.store.state.steps.length === 0) {
          this.stop()
          this.#options.onClear?.()
          return
        }
        this.#events.pop()
        this.store.setState((s) => ({ ...s, steps: s.steps.slice(0, -1) }))
        // Clears the timer when no steps are left
        this.#scheduleIdleTimer()
        return
      }

      if (
        multiStep &&
        options.commitKeys !== 'none' &&
        event.key === 'Enter' &&
        unmodified
      ) {
        // Commits nothing without steps
        this.commit()
        return
      }

      // A rejected commit can leave the recording full. Only editing or
      // committing it makes sense then.
      if (this.store.state.steps.length >= this.#maxSteps) return
      if (isModifierPress(event)) return
      const chord = hotkeyChordFromKeydown(
        event,
        platform,
        options.recordBy,
        normalized,
      )
      if (chord === null) {
        const rejection = chordRejection(
          event,
          platform,
          options.recordBy,
          normalized,
        )
        if (rejection) options.onReject?.(rejection)
        return
      }

      // Whitespace characters, such as the non-breaking space from Option+Space
      // on macOS, can't be written in a hotkey
      if (splitChordParts(chord).some((part) => !part.trim())) {
        options.onReject?.({ reason: 'whitespace', hotkey: chord })
        return
      }

      this.#events.push(event)
      this.store.setState((s) => ({ ...s, steps: [...s.steps, chord] }))
      if (this.store.state.steps.length >= this.#maxSteps) {
        this.commit()
      } else {
        this.#scheduleIdleTimer()
      }
    }

    this.#keydownHandler = handler
    // Window capture runs before page listeners on the document and below, so
    // a dialog's Escape listener doesn't close it while recording. A listener
    // that started this recording during a key press doesn't see that press.
    listen(view, 'keydown', handler as EventListener, true)
    view.addEventListener('blur', this.#blurHandler)
    view.addEventListener('pagehide', this.#closeHandler)
  }

  /**
   * Commits the recorded steps after validation and conflict checks.
   * Called automatically at `maxSteps`, on Enter, or after `idleTimeoutMs`.
   * A rejected commit leaves recording active with its steps intact.
   */
  commit(): void {
    const steps = this.store.state.steps
    if (steps.length < 1) {
      return
    }

    const options = this.#options
    const platform = options.platform ?? this.#platform
    const hotkey = simplifyHotkey(steps)
    const single = this.#maxSteps === 1
    this.#clearIdleTimer()

    const rejectAndKeepRecording = (rejection: RecorderRejection) => {
      // A single-chord recording waits for a new chord rather than editing steps.
      if (single) {
        this.#events = []
        this.store.setState((s) => ({ ...s, steps: [] }))
      }
      options.onReject?.(rejection)
    }

    const parsedSequence = parseHotkey(steps, platform)
    const context: HotkeyRecorderValidationContext =
      steps.length === 1
        ? {
            kind: 'chord',
            event: this.#events[this.#events.length - 1]!,
            parsedChord: parsedSequence[0]!,
            platform,
          }
        : {
            kind: 'sequence',
            events: [...this.#events],
            parsedSequence,
            platform,
          }
    const accepted = options.validate?.(hotkey, context)
    if (accepted !== undefined && accepted !== true) {
      rejectAndKeepRecording({
        reason: 'validation',
        ...(typeof accepted === 'string' && { message: accepted }),
        hotkey,
      })
      return
    }

    if (options.detectConflicts) {
      const conflicts = findHotkeyConflicts(hotkey, {
        ...(typeof options.detectConflicts === 'object'
          ? options.detectConflicts
          : {}),
        platform,
        events: this.#events,
      })
      if (conflicts.length) {
        rejectAndKeepRecording({
          reason: 'conflict',
          hotkey,
          conflicts,
        })
        return
      }
    }

    this.#finish(hotkey)
    options.onRecord(hotkey, context)
  }

  /** Stops listening and stores the final state. */
  #finish(recordedHotkey: Hotkey | null): void {
    endRecording(this)
    this.#events = []
    this.#clearIdleTimer()
    // Without a document, start() never added a listener
    if (this.#keydownHandler) {
      this.#view?.removeEventListener('keydown', this.#keydownHandler, true)
      this.#view?.removeEventListener('blur', this.#blurHandler)
      this.#view?.removeEventListener('pagehide', this.#closeHandler)
      this.#keydownHandler = null
    }
    this.#view = null
    this.store.setState(() => ({ ...INITIAL_RECORDER_STATE, recordedHotkey }))
  }

  /**
   * Stop recording (same as cancel, but doesn't call onCancel).
   *
   * Removes the event listener and resets the recording state.
   */
  stop(): void {
    this.#finish(null)
  }

  /**
   * Cancel recording without saving.
   *
   * Removes the event listener, resets the recording state, and calls
   * the onCancel callback if provided.
   */
  cancel(): void {
    // Nothing to cancel while idle, so the last recorded hotkey stays.
    if (!this.store.state.isRecording) return
    this.#finish(null)
    this.#options.onCancel?.()
  }

  /**
   * Clean up event listeners and reset state.
   *
   * Call this when you're done with the recorder to ensure
   * all event listeners are properly removed.
   */
  destroy(): void {
    this.#finish(null)
  }
}
