import { describe, expect, it } from 'vitest'
import { matchesKeyboardEvent } from '../src'
import type { Hotkey, HotkeyChord } from '../src'

// Type checks run with `pnpm test:types`.
const accepted: Array<HotkeyChord> = [
  'Shift+A',
  'Shift+2',
  'Shift+Tab',
  'Shift+ArrowUp',
  'Shift+[Slash]',
  'Mod+Shift+S',
  'Mod+Shift+[Period]',
  'Mod+Shift+1',
  'Shift+Meta+[Comma]',
  'Control+Alt+Shift+Meta+K',
  '?',
  ':',
  'Mod+?',
  'Mod+/',
  'Alt+[',
  'Meta+?',
  'Mod+Alt+:',
]

// Shift with a symbol is accepted for the 0.41 patch line, because 0.41.0
// reached adapter users as a patch (issue #335). The next minor release
// rejects these again.
const acceptedUntilNextMinor: Array<Hotkey> = [
  'Shift+/',
  'Control+Shift+;',
  'Alt+Shift+-',
  'Shift+?',
  'Control+Alt+Shift+[',
  'Mod+Shift+/',
  'Mod+Shift+?',
  'Shift+Meta+,',
  'Control+Shift+Meta+;',
  'Alt+Shift+Meta+-',
  'Mod+Alt+Shift+.',
  'Control+Alt+Shift+Meta+-',
  ['G', 'Shift+/'],
]

describe('Shift with a symbol', () => {
  it('still matches at runtime, for saved and untyped hotkeys', () => {
    const event = new KeyboardEvent('keydown', {
      key: '?',
      code: 'Slash',
      shiftKey: true,
    })
    expect(
      matchesKeyboardEvent(
        event,
        'Shift+/' as string as HotkeyChord,
        'windows',
      ),
    ).toBe(true)
    expect(matchesKeyboardEvent(event, '?', 'windows')).toBe(true)
    expect(accepted.length + acceptedUntilNextMinor.length).toBeGreaterThan(0)
  })
})
