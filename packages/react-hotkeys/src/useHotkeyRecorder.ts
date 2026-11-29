'use client'

import { HotkeyRecorder } from '@tanstack/hotkeys'
import { syncRecorderOptions, withDefaults } from '@tanstack/hotkeys/adapter'
import { useEffect, useRef, useState } from 'react'
import { useDefaultHotkeysOptions } from './HotkeysProvider'
import { useIsomorphicLayoutEffect } from './_useIsomorphicLayoutEffect'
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
export interface ReactHotkeyRecorder<THotkey extends Hotkey = Hotkey>
  extends HotkeyRecorderState<THotkey>, HotkeyRecorderActions {}

/**
 * React hook for recording keyboard shortcuts.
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
 *   const [shortcut, setShortcut] = useState<Hotkey>('Mod+S')
 *   const recorder = useHotkeyRecorder({ onRecord: setShortcut })
 *   const formatForDisplay = useFormatForDisplay()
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
): ReactHotkeyRecorder<HotkeyChord>
export function useHotkeyRecorder(
  options: HotkeySequenceRecorderOptions,
): ReactHotkeyRecorder
export function useHotkeyRecorder(
  options: HotkeyRecorderOptions,
): ReactHotkeyRecorder {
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

  // Sync options after every committed render, before the next key event, so
  // a render React discards can't change the recorder
  const recorderForSync = recorderRef.current
  useIsomorphicLayoutEffect(() => {
    syncRecorderOptions(recorderForSync, mergedOptions)
  })

  const recorder = recorderRef.current
  const isRecording = useSelector(recorder.store, (state) => state.isRecording)
  const steps = useSelector(recorder.store, (state) => state.steps)
  const recordedHotkey = useSelector(
    recorder.store,
    (state) => state.recordedHotkey,
  )

  // Cleanup on unmount
  useEffect(() => {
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
