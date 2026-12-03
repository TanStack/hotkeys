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

const rejected = [
  // @ts-expect-error write `?`, the symbol Shift types
  'Shift+/' satisfies HotkeyChord,
  // @ts-expect-error write `Control+:`
  'Control+Shift+;' satisfies HotkeyChord,
  // @ts-expect-error write `Alt+_`
  'Alt+Shift+-' satisfies HotkeyChord,
  // @ts-expect-error Shift is already part of typing `?`
  'Shift+?' satisfies HotkeyChord,
  // @ts-expect-error write `Control+Alt+{`
  'Control+Alt+Shift+[' satisfies HotkeyChord,
  // @ts-expect-error write `Mod+?`
  'Mod+Shift+/' satisfies HotkeyChord,
  // @ts-expect-error Shift is already part of typing `?`
  'Mod+Shift+?' satisfies HotkeyChord,
  // @ts-expect-error write `Meta+<`
  'Shift+Meta+,' satisfies HotkeyChord,
  // @ts-expect-error write `Control+Meta+:`
  'Control+Shift+Meta+;' satisfies HotkeyChord,
  // @ts-expect-error write `Alt+Meta+_`
  'Alt+Shift+Meta+-' satisfies HotkeyChord,
  // @ts-expect-error write `Mod+Alt+>`
  'Mod+Alt+Shift+.' satisfies HotkeyChord,
  // @ts-expect-error write `Control+Alt+Meta+_`
  'Control+Alt+Shift+Meta+-' satisfies HotkeyChord,
  // @ts-expect-error sequence steps follow the same rule
  ['G', 'Shift+/'] satisfies Hotkey,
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
    expect(accepted.length + rejected.length).toBeGreaterThan(0)
  })
})
