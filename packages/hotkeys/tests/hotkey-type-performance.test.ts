import { expect, it } from 'vitest'
import { hotkey } from '../src'
import type { Hotkey } from '../src'

// The type check of this file is the test. `hotkey` takes the named
// `RegisterableHotkey` in its wrapper branch. An inline union there makes each
// call with a hotkey typed as the whole `Hotkey` union take over a second.
function check(shortcut: Hotkey) {
  return [
    hotkey(shortcut),
    hotkey(shortcut),
    hotkey(shortcut),
    hotkey(shortcut),
    hotkey(shortcut),
    hotkey(shortcut),
    hotkey(shortcut),
    hotkey(shortcut),
    hotkey(shortcut),
    hotkey(shortcut),
    hotkey(shortcut),
    hotkey(shortcut),
    hotkey(shortcut),
    hotkey(shortcut),
    hotkey(shortcut),
    hotkey(shortcut),
    hotkey(shortcut),
    hotkey(shortcut),
    hotkey(shortcut),
    hotkey(shortcut),
  ]
}

it('type-checks calls with a hotkey typed as the Hotkey union', () => {
  expect(check).toBeTypeOf('function')
})
