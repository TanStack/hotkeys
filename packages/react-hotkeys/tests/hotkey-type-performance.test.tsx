import { expect, it } from 'vitest'
import { useHotkey } from '../src/useHotkey'
import { useHotkeyHint } from '../src/useHotkeyHint'
import type { Hotkey } from '@tanstack/hotkeys'

// The type check of this file is the test. A hotkey typed as the whole
// `Hotkey` union, as a prop usually is, took over a second for each call
// while the wrapper branch of the signature was an inline union. A regression
// adds about 25 seconds to this package's type check.
function check(hotkey: Hotkey, callback: () => void) {
  useHotkey(hotkey, callback)
  useHotkeyHint(hotkey)
  useHotkey(hotkey, callback)
  useHotkeyHint(hotkey)
  useHotkey(hotkey, callback)
  useHotkeyHint(hotkey)
  useHotkey(hotkey, callback)
  useHotkeyHint(hotkey)
  useHotkey(hotkey, callback)
  useHotkeyHint(hotkey)
  useHotkey(hotkey, callback)
  useHotkeyHint(hotkey)
  useHotkey(hotkey, callback)
  useHotkeyHint(hotkey)
  useHotkey(hotkey, callback)
  useHotkeyHint(hotkey)
  useHotkey(hotkey, callback)
  useHotkeyHint(hotkey)
  useHotkey(hotkey, callback)
  useHotkeyHint(hotkey)
}

it('type-checks calls with a hotkey typed as the Hotkey union', () => {
  expect(check).toBeTypeOf('function')
})
