import { expect, it } from 'vitest'
import { defineHotkey } from '../src'
import type { Hotkey } from '../src'

// The type check of this file is the test. `defineHotkey` takes the named
// `RegisterableHotkey` in its wrapper branch. An inline union there makes each
// call with a hotkey typed as the whole `Hotkey` union take over a second.
function check(hotkey: Hotkey) {
  return [
    defineHotkey(hotkey),
    defineHotkey(hotkey),
    defineHotkey(hotkey),
    defineHotkey(hotkey),
    defineHotkey(hotkey),
    defineHotkey(hotkey),
    defineHotkey(hotkey),
    defineHotkey(hotkey),
    defineHotkey(hotkey),
    defineHotkey(hotkey),
    defineHotkey(hotkey),
    defineHotkey(hotkey),
    defineHotkey(hotkey),
    defineHotkey(hotkey),
    defineHotkey(hotkey),
    defineHotkey(hotkey),
    defineHotkey(hotkey),
    defineHotkey(hotkey),
    defineHotkey(hotkey),
    defineHotkey(hotkey),
  ]
}

it('type-checks calls with a hotkey typed as the Hotkey union', () => {
  expect(check).toBeTypeOf('function')
})
