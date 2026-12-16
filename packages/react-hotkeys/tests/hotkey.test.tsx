import { renderHook } from '@testing-library/react'
// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest'
import { defineHotkey, hotkey, useHotkey, useHotkeys } from '../src'

function press(key: string, init: KeyboardEventInit = {}) {
  document.dispatchEvent(
    new KeyboardEvent('keydown', { key, bubbles: true, ...init }),
  )
}

describe('hotkey', () => {
  it('defines a hotkey that useHotkey and defineHotkey both take', () => {
    const play = hotkey({ default: 'Space', alternates: ['K'] })
    const callback = vi.fn()
    const { unmount } = renderHook(() => {
      useHotkey(play, callback, { requireReset: true })
      useHotkeys([
        defineHotkey({
          hotkey: play,
          callback,
          // The hotkey keeps its literal type, so a chord's options are checked.
          // @ts-expect-error a chord has no timeout
          options: { timeout: 500 },
        }),
      ])
    })
    press('k', { code: 'KeyK' })
    expect(callback).toHaveBeenCalledTimes(2)
    unmount()
  })
})
