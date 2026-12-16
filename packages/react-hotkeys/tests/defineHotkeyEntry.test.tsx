import { defineAppHotkeys } from '@tanstack/hotkeys'
import { renderHook } from '@testing-library/react'
// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest'
import { defineHotkey, defineHotkeyEntry, useHotkey, useHotkeys } from '../src'
import type { Hotkey } from '@tanstack/hotkeys'
import type { UseHotkeyDefinition } from '../src'

function press(key: string, init: KeyboardEventInit = {}) {
  document.dispatchEvent(
    new KeyboardEvent('keydown', { key, bubbles: true, ...init }),
  )
}

describe('defineHotkeyEntry', () => {
  it('returns the definition it was given', () => {
    const definition = { hotkey: 'Mod+S', callback: () => {} } as const
    expect(defineHotkeyEntry(definition)).toBe(definition)
  })

  it('registers through useHotkeys from a variable', () => {
    const callback = vi.fn()
    const play = defineHotkeyEntry({
      hotkey: { default: 'Space', alternates: ['K'] },
      callback,
      options: { requireReset: true },
    })
    const { unmount } = renderHook(() => useHotkeys([play]))
    press('k', { code: 'KeyK' })
    expect(callback).toHaveBeenCalledTimes(1)
    unmount()
  })

  it('checks the hotkey, the callback, and the options by kind', () => {
    const appHotkeys = defineAppHotkeys({
      save: { hotkey: 'Mod+S' },
      top: { hotkey: ['G', 'G'] },
    })
    // The type check of this function is the test.
    function check(wide: Hotkey) {
      const definitions: Array<UseHotkeyDefinition> = [
        defineHotkeyEntry({
          hotkey: 'Mod+S',
          callback: (_event, context) => {
            void (context.hotkey satisfies string)
          },
          options: { requireReset: true },
        }),
        defineHotkeyEntry({
          hotkey: ['G', 'G'],
          callback: () => {},
          options: { timeout: 500 },
        }),
        defineHotkeyEntry({
          hotkey: { default: 'Mod+Y', mac: 'Mod+Shift+Z', alternates: ['F4'] },
          callback: (_event, context) => {
            void context.parsedChord.modifiers
          },
          options: { requireReset: true },
        }),
        defineHotkeyEntry({
          hotkey: { default: 'Mod+K', alternates: [['G', 'S']] },
          callback: () => {},
          options: { requireReset: true, timeout: 500 },
        }),
        defineHotkeyEntry({ hotkey: appHotkeys.save, callback: () => {} }),
        defineHotkeyEntry({
          hotkey: appHotkeys.top,
          callback: () => {},
          options: { timeout: 500 },
        }),
        defineHotkeyEntry({ hotkey: wide, callback: () => {} }),
        defineHotkeyEntry({ hotkey: null, callback: () => {} }),

        // @ts-expect-error not a hotkey
        defineHotkeyEntry({ hotkey: 'Mdo+S', callback: () => {} }),
        defineHotkeyEntry({
          hotkey: 'Mod+S',
          callback: () => {},
          // @ts-expect-error a chord has no timeout
          options: { timeout: 500 },
        }),
        defineHotkeyEntry({
          hotkey: ['G', 'G'],
          callback: () => {},
          // @ts-expect-error a sequence has no requireReset
          options: { requireReset: true },
        }),
        defineHotkeyEntry({
          hotkey: { default: 'Mod+Y', mac: 'Mod+Shift+Z' },
          callback: () => {},
          // @ts-expect-error every hotkey of the object is a chord
          options: { timeout: 500 },
        }),
        defineHotkeyEntry({
          // @ts-expect-error `macos` is not a platform
          hotkey: { default: 'Mod+Y', macos: 'Mod+Shift+Z' },
          callback: () => {},
        }),
        defineHotkeyEntry({
          // @ts-expect-error `default` is required
          hotkey: { mac: 'Mod+Shift+Z' },
          callback: () => {},
        }),
        defineHotkeyEntry({
          hotkey: appHotkeys.save,
          callback: () => {},
          // @ts-expect-error the app hotkey's default is a chord
          options: { timeout: 500 },
        }),
      ]
      // A hotkey object held in a variable is checked too.
      const misspelled = { default: 'Mod+Y', macos: 'Mod+Shift+Z' } as const
      // @ts-expect-error `macos` is not a platform
      defineHotkeyEntry({ hotkey: misspelled, callback: () => {} })
      return definitions
    }
    expect(check).toBeTypeOf('function')
  })

  it('returns a read-only definition, so its hotkey keeps its kind', () => {
    const save = defineHotkeyEntry({
      hotkey: 'Mod+S',
      callback: (_event, context) => void context.parsedChord,
    })
    // The type check of this function is the test.
    function check() {
      // @ts-expect-error the callback was typed for a chord
      save.hotkey = ['G', 'G']
    }
    expect(check).toBeTypeOf('function')
  })

  it('compiles in a wrapper whose hotkey is a type parameter', () => {
    function shortcut<T extends Hotkey>(hotkey: T, callback: () => void) {
      return defineHotkeyEntry({ hotkey, callback })
    }
    expect(shortcut('Mod+S', () => {}).hotkey).toBe('Mod+S')
  })
})

describe('defineHotkey', () => {
  it('defines a hotkey that useHotkey and defineHotkeyEntry both take', () => {
    const play = defineHotkey({ default: 'Space', alternates: ['K'] })
    const callback = vi.fn()
    const { unmount } = renderHook(() => {
      useHotkey(play, callback, { requireReset: true })
      useHotkeys([
        defineHotkeyEntry({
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
