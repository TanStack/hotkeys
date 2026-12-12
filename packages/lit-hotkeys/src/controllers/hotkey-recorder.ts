import { HotkeyRecorder } from '@tanstack/hotkeys'
import { resolveMaybeGetter } from '@tanstack/hotkeys/adapter'
import { isServer } from './_server'
import type {
  Hotkey,
  HotkeyChordRecorderOptions,
  HotkeyRecorderActions,
  HotkeyRecorderOptions,
  HotkeyRecorderState,
  HotkeySequence,
  HotkeySequenceRecorderOptions,
  MaybeGetter,
} from '@tanstack/hotkeys'
import type { ReactiveController, ReactiveControllerHost } from 'lit'

/**
 * A Lit ReactiveController that records keyboard shortcuts.
 *
 * With the default `maxSteps: 1`, the first valid chord is recorded. With a
 * larger `maxSteps`, each chord adds a step; the recording commits on Enter
 * (unless `commitKeys: 'none'`), after `idleTimeoutMs`, or at `maxSteps`, and
 * `onRecord` receives a chord (one step) or a sequence. Escape alone cancels, and
 * so do Tab and Shift+Tab unless `recordTab` is set; Backspace/Delete removes
 * the last step or clears.
 *
 * @example
 * ```ts
 * class ShortcutSettings extends LitElement {
 *   private recorder = new HotkeyRecorderController(this, {
 *     onRecord: (hotkey) => {
 *       this.shortcut = hotkey
 *       this.requestUpdate()
 *     },
 *     onCancel: () => {
 *       console.log('Recording cancelled')
 *     },
 *   })
 *
 *   private shortcut: Hotkey | null = null
 *
 *   render() {
 *     return html`
 *       <button @click=${() => this.recorder.startRecording()}>
 *         ${this.recorder.isRecording ? 'Recording...' : 'Edit Shortcut'}
 *       </button>
 *       ${this.recorder.recordedHotkey
 *         ? html`<div>Recording: ${this.recorder.recordedHotkey}</div>`
 *         : nothing}
 *     `
 *   }
 * }
 * ```
 */
export class HotkeyRecorderController
  implements ReactiveController, HotkeyRecorderState, HotkeyRecorderActions
{
  /** The recorder instance. */
  private _recorder: HotkeyRecorder
  private _optionOverrides: Partial<HotkeyRecorderOptions> = {}
  /** The unsubscribe function to unsubscribe from the recorder store. */
  private _unsubscribe: (() => void) | undefined
  /** Whether recording is currently active. */
  private _isRecording = false
  /** The last committed hotkey. */
  private _recordedHotkey: Hotkey | null = null
  /** Chords recorded so far in a multi-step recording. */
  private _steps: HotkeySequence = []

  /** Whether recording is currently active. */
  public get isRecording(): boolean {
    return this._isRecording
  }

  /** The last committed hotkey: a chord, or a sequence of two or more steps. */
  public get recordedHotkey(): Hotkey | null {
    return this._recordedHotkey
  }

  /** Chords recorded so far in a multi-step recording (for live preview). */
  public get steps(): HotkeySequence {
    return this._steps
  }

  /**
   * @param host - The Lit component that owns this controller.
   * @param options - Options or a getter, read during recording.
   */
  constructor(host: ReactiveControllerHost, options: HotkeyChordRecorderOptions)
  constructor(
    host: ReactiveControllerHost,
    options: HotkeySequenceRecorderOptions,
  )
  // Getter overloads list sequences first: TypeScript keeps a lambda's
  // parameter types from the first overload it tries, and sequence types also
  // fit chords.
  constructor(
    host: ReactiveControllerHost,
    options: () => HotkeySequenceRecorderOptions,
  )
  constructor(
    host: ReactiveControllerHost,
    options: () => HotkeyChordRecorderOptions,
  )
  constructor(
    host: ReactiveControllerHost,
    options: () => HotkeyRecorderOptions,
  )
  constructor(
    private _host: ReactiveControllerHost,
    private _options: MaybeGetter<HotkeyRecorderOptions>,
  ) {
    // Overloads already checked the options; either shape is valid here.
    this._recorder = new HotkeyRecorder(
      () =>
        ({
          ...resolveMaybeGetter(this._options),
          ...this._optionOverrides,
        }) as HotkeySequenceRecorderOptions,
    )
    this._host.addController(this)
  }

  /** Subscribes to the recorder store and updates the internal state when changes occur. */
  public hostConnected(): void {
    // Adding the controller again while connected calls this twice.
    if (this._unsubscribe) return
    if (isServer()) return
    const subscription = this._recorder.store.subscribe(() => {
      if (this._readState()) this._host.requestUpdate()
    })

    this._unsubscribe = () => subscription.unsubscribe()
  }

  /**
   * Stops recording and unsubscribes. The last recorded hotkey stays, because
   * a host that moves in the DOM, such as a reordered row, disconnects too.
   */
  public hostDisconnected(): void {
    this._unsubscribe?.()
    this._unsubscribe = undefined
    // Stopping an idle recorder would clear the hotkey.
    if (this._recorder.store.state.isRecording) this._recorder.stop()
    if (this._readState()) this._host.requestUpdate()
  }

  /** Copies the recorder's state. Returns whether anything changed. */
  private _readState(): boolean {
    const { isRecording, recordedHotkey, steps } = this._recorder.store.state
    const changed =
      isRecording !== this._isRecording ||
      recordedHotkey !== this._recordedHotkey ||
      steps !== this._steps
    this._isRecording = isRecording
    this._recordedHotkey = recordedHotkey
    this._steps = steps
    return changed
  }

  /**
   * Releases the controller now and removes it from its host. Use it to
   * remove a controller early: Lit's `removeController` alone leaves it active.
   */
  public dispose(): void {
    this.hostDisconnected()
    this._recorder.stop()
    this._readState()
    this._host.removeController(this)
  }

  /** Updates the recorder options (e.g. callbacks). */
  public setOptions(options: Partial<HotkeyRecorderOptions>): void {
    this._optionOverrides = {
      ...this._optionOverrides,
      ...options,
    } as Partial<HotkeyRecorderOptions>
  }

  /** Start recording a new hotkey. */
  public startRecording(): void {
    this._recorder.start()
  }

  /** Stop recording (same as cancel but without calling onCancel). */
  public stopRecording(): void {
    this._recorder.stop()
  }

  /** Cancel recording without saving. */
  public cancelRecording(): void {
    this._recorder.cancel()
  }

  /** Commit the recorded steps now (multi-step recordings). */
  public commitRecording(): void {
    this._recorder.commit()
  }
}
