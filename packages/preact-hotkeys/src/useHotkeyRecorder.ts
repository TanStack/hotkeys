import { HotkeyRecorder } from '@tanstack/hotkeys'
import { syncRecorderOptions, withDefaults } from '@tanstack/hotkeys/adapter'
import { useLayoutEffect, useRef, useState } from 'preact/hooks'
import { useDefaultHotkeysOptions } from './HotkeysProvider'
import { useSelector } from './_useSelector'
import type {
  Hotkey,
  HotkeyChord,
  HotkeyChordRecorderOptions,
  HotkeyRecorderActions,
  HotkeyRecorderOptions,
  HotkeyRecorderState,
  HotkeySequenceRecorderOptions,
} from '@tanstack/hotkeys'

/** The recorder state and controls returned by `useHotkeyRecorder`. */
export interface PreactHotkeyRecorder<THotkey extends Hotkey = Hotkey>
  extends HotkeyRecorderState<THotkey>, HotkeyRecorderActions {}

/**
 * Preact hook for recording keyboard shortcuts.
 *
 * With the default `maxSteps: 1`, the first valid chord is recorded and
 * `onRecord` receives a chord such as `'Mod+S'`. With a larger `maxSteps`, each
 * chord adds a step; the recording commits on Enter (unless
 * `commitKeys: 'none'`), after `idleTimeoutMs`, or when it reaches `maxSteps`,
 * and `onRecord` receives a chord (one step) or a sequence.
 *
 * Escape alone cancels, and so do Tab and Shift+Tab unless `recordTab` is set.
 * Backspace/Delete removes the last step, or calls `onClear` when nothing is
 * recorded.
 *
 * @param options - Configuration options for the recorder
 * @returns The recorder state and controls
 *
 * @example
 * ```tsx
 * function ShortcutInput() {
 *   const formatForDisplay = useFormatForDisplay()
 *   const [shortcut, setShortcut] = useState<Hotkey>('Mod+S')
 *   const recorder = useHotkeyRecorder({ onRecord: setShortcut })
 *
 *   return (
 *     <button onClick={recorder.startRecording}>
 *       {recorder.isRecording ? 'Press keys…' : formatForDisplay(shortcut)}
 *     </button>
 *   )
 * }
 * ```
 *
 * @example
 * ```tsx
 * const recorder = useHotkeyRecorder({
 *   maxSteps: Infinity,
 *   onRecord: (hotkey) => setShortcut(hotkey), // 'Mod+S' or ['G', 'H']
 * })
 * ```
 */
export function useHotkeyRecorder(
  options: HotkeyChordRecorderOptions,
): PreactHotkeyRecorder<HotkeyChord>
export function useHotkeyRecorder(
  options: HotkeySequenceRecorderOptions,
): PreactHotkeyRecorder
export function useHotkeyRecorder(
  options: HotkeyRecorderOptions,
): PreactHotkeyRecorder {
  const mergedOptions = withDefaults(
    useDefaultHotkeysOptions().hotkeyRecorder,
    options,
  )

  const recorderRef = useRef<HotkeyRecorder | null>(null)

  // Create recorder instance once
  if (!recorderRef.current) {
    // Overloads already checked the options; either shape is valid here.
    recorderRef.current = new HotkeyRecorder(
      mergedOptions as HotkeySequenceRecorderOptions,
    )
  }

  // Sync options on every render so callbacks always see the latest values
  syncRecorderOptions(recorderRef.current, mergedOptions)

  const recorder = recorderRef.current
  const isRecording = useSelector(recorder.store, (state) => state.isRecording)
  const steps = useSelector(recorder.store, (state) => state.steps)
  const recordedHotkey = useSelector(
    recorder.store,
    (state) => state.recordedHotkey,
  )

  // Cleanup on unmount. Preact 11 runs plain effect cleanups after paint.
  useLayoutEffect(() => {
    return () => {
      recorderRef.current?.destroy()
    }
  }, [])

  // Created once so the actions keep their identity across renders.
  const [actions] = useState(() => ({
    startRecording: () => recorderRef.current?.start(),
    stopRecording: () => recorderRef.current?.stop(),
    cancelRecording: () => recorderRef.current?.cancel(),
    commitRecording: () => recorderRef.current?.commit(),
  }))

  return { isRecording, steps, recordedHotkey, ...actions }
}
