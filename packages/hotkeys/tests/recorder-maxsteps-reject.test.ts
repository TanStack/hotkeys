import { keydown, keyup } from '@tanstack/hotkeys-test-utils'
import { describe, expect, it, vi } from 'vitest'
import { HotkeyRecorder } from '../src'

describe('HotkeyRecorder after a rejected commit at maxSteps', () => {
  it('never records more than maxSteps chords', () => {
    const onRecord = vi.fn()
    let calls = 0
    const recorder = new HotkeyRecorder({
      maxSteps: 2,
      validate: () => ++calls > 1 || 'Taken',
      onRecord,
    })
    recorder.start()
    for (const key of ['g', 'h', 'x']) {
      const code = `Key${key.toUpperCase()}`
      keydown({ key, code, target: document })
      keyup({ key, code, target: document })
    }
    expect(onRecord).not.toHaveBeenCalled()
    expect(recorder.store.state.steps).toEqual(['G', 'H'])
    recorder.destroy()
  })
})
