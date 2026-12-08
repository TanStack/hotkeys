import { keydown } from '@tanstack/hotkeys-test-utils'
import { afterEach, describe, expect, expectTypeOf, it, vi } from 'vitest'
import { hotkeyChordFromKeydown } from '../src/_recorder-chord'
import { normalizeKeyName } from '../src/constants'
import { formatForDisplay, formatHotkey } from '../src/format'
import { HotkeyManager } from '../src/hotkey-manager'
import {
  isModifierKey,
  normalizeHotkey,
  parseHotkey,
  parseKeyboardEvent,
} from '../src/parse'
import type {
  Hotkey,
  HotkeyChord,
  ParsedHotkeyChord,
  RegisterableHotkey,
  RegisterableHotkeyChord,
  RegisterableHotkeySequence,
} from '../src/hotkey.types'
import type { LogicalKey } from '../src/key.types'

describe('parseHotkey', () => {
  describe('single keys', () => {
    it('should parse a single letter key', () => {
      const result = parseHotkey('A')
      expect(result).toEqual({
        key: 'A',
        ctrl: false,
        shift: false,
        alt: false,
        meta: false,
        modifiers: [],
      })
    })

    it('should normalize lowercase letters to uppercase', () => {
      const result = parseHotkey('a')
      expect(result.key).toBe('A')
    })

    it('should parse special keys', () => {
      expect(parseHotkey('Escape').key).toBe('Escape')
      expect(parseHotkey('Enter').key).toBe('Enter')
      expect(parseHotkey('Space').key).toBe('Space')
      expect(parseHotkey('Tab').key).toBe('Tab')
    })

    it('should parse function keys', () => {
      expect(parseHotkey('F1').key).toBe('F1')
      expect(parseHotkey('F12').key).toBe('F12')
      expect(parseHotkey('f5' as never).key).toBe('f5') // Key names are case-sensitive
    })

    it('should parse arrow keys', () => {
      expect(parseHotkey('ArrowUp').key).toBe('ArrowUp')
      expect(parseHotkey('ArrowDown').key).toBe('ArrowDown')
    })

    it('keeps key names as written instead of resolving aliases', () => {
      expect(parseHotkey('Esc' as never).key).toBe('Esc')
      expect(parseHotkey('Return' as never).key).toBe('Return')
      expect(parseHotkey('Plus' as never).key).toBe('Plus')
      expect(parseHotkey('Mod++', 'mac').key).toBe('+')
    })

    it('gives a modifier with no key after it no key, so it registers nothing', () => {
      expect(parseHotkey('Mod+' as never, 'mac').key).toBe('')
      expect(parseHotkey('Control+Shift+' as never).key).toBe('')
      expect(parseHotkey('+').key).toBe('+')
    })
  })

  describe('modifier parsing', () => {
    it('should parse Control modifier', () => {
      const result = parseHotkey('Control+A')
      expect(result.ctrl).toBe(true)
      expect(result.modifiers).toContain('Control')
    })

    it('should parse Ctrl alias', () => {
      const result = parseHotkey('Ctrl+A')
      expect(result.ctrl).toBe(true)
      expect(result.modifiers).toContain('Control')
    })

    it('should parse Shift modifier', () => {
      const result = parseHotkey('Shift+A')
      expect(result.shift).toBe(true)
      expect(result.modifiers).toContain('Shift')
    })

    it('should parse Alt modifier', () => {
      const result = parseHotkey('Alt+A')
      expect(result.alt).toBe(true)
      expect(result.modifiers).toContain('Alt')
    })

    it('should parse Option as Alt', () => {
      const result = parseHotkey('Option+A')
      expect(result.alt).toBe(true)
      expect(result.modifiers).toContain('Alt')
    })

    it('should parse Command modifier', () => {
      const result = parseHotkey('Command+A')
      expect(result.meta).toBe(true)
      expect(result.modifiers).toContain('Meta')
    })

    it('should parse Cmd alias', () => {
      const result = parseHotkey('Cmd+A')
      expect(result.meta).toBe(true)
      expect(result.modifiers).toContain('Meta')
    })
  })

  describe('Mod modifier (platform-specific)', () => {
    it('should resolve Mod to Meta on Mac', () => {
      const result = parseHotkey('Mod+S', 'mac')
      expect(result.meta).toBe(true)
      expect(result.ctrl).toBe(false)
      expect(result.modifiers).toContain('Meta')
    })

    it('should resolve Mod to Control on Windows', () => {
      const result = parseHotkey('Mod+S', 'windows')
      expect(result.ctrl).toBe(true)
      expect(result.meta).toBe(false)
      expect(result.modifiers).toContain('Control')
    })

    it('should resolve Mod to Control on Linux', () => {
      const result = parseHotkey('Mod+S', 'linux')
      expect(result.ctrl).toBe(true)
      expect(result.meta).toBe(false)
      expect(result.modifiers).toContain('Control')
    })

    it('should resolve CommandOrControl the same as Mod', () => {
      const macResult = parseHotkey('CommandOrControl+S', 'mac')
      expect(macResult.meta).toBe(true)

      const winResult = parseHotkey('CommandOrControl+S', 'windows')
      expect(winResult.ctrl).toBe(true)
    })
  })

  describe('multiple modifiers', () => {
    it('should parse two modifiers', () => {
      const result = parseHotkey('Control+Shift+A')
      expect(result.ctrl).toBe(true)
      expect(result.shift).toBe(true)
      expect(result.alt).toBe(false)
      expect(result.meta).toBe(false)
      expect(result.key).toBe('A')
    })

    it('should parse three modifiers', () => {
      const result = parseHotkey('Control+Alt+Shift+A')
      expect(result.ctrl).toBe(true)
      expect(result.alt).toBe(true)
      expect(result.shift).toBe(true)
      expect(result.meta).toBe(false)
    })

    it('should parse all four modifiers', () => {
      const result = parseHotkey('Control+Alt+Shift+Command+A')
      expect(result.ctrl).toBe(true)
      expect(result.alt).toBe(true)
      expect(result.shift).toBe(true)
      expect(result.meta).toBe(true)
    })

    it('should maintain canonical modifier order in output', () => {
      // Regardless of input order, output should be Control, Alt, Shift, Meta
      const result = parseHotkey('Shift+Control+A')
      expect(result.modifiers).toEqual(['Control', 'Shift'])
    })
  })

  describe('case insensitivity', () => {
    it('should handle lowercase modifiers', () => {
      const result = parseHotkey('ctrl+shift+a')
      expect(result.ctrl).toBe(true)
      expect(result.shift).toBe(true)
      expect(result.key).toBe('A')
    })

    it('should handle mixed case', () => {
      const result = parseHotkey('CTRL+Shift+a')
      expect(result.ctrl).toBe(true)
      expect(result.shift).toBe(true)
      expect(result.key).toBe('A')
    })
  })
})

describe('normalizeHotkey', () => {
  it('returns a chord for a chord and a hotkey for a sequence', () => {
    // Assignments, not expectTypeOf: comparing these unions of thousands of
    // template literals for equality takes TypeScript minutes.
    const chord = 'Mod+S' as RegisterableHotkeyChord
    const sequence = ['G', 'H'] as RegisterableHotkeySequence
    const fromString: HotkeyChord = normalizeHotkey('mod+s')
    const fromObject: HotkeyChord = normalizeHotkey({ key: 'S', mod: true })
    const fromChord: HotkeyChord = normalizeHotkey(chord)
    // @ts-expect-error A sequence can normalize to a sequence
    const fromSequence: HotkeyChord = normalizeHotkey(sequence)
    // @ts-expect-error A hotkey can be a sequence
    const fromHotkey: HotkeyChord = normalizeHotkey('Mod+S' as Hotkey)
    expect([fromString, fromObject, fromChord]).toEqual([
      'Mod+S',
      'Mod+S',
      'Mod+S',
    ])
    expect([fromSequence, fromHotkey]).toEqual([['G', 'H'], 'Mod+S'])
  })

  it('rejects an unknown key in a chord object, such as a misspelled modifier', () => {
    // @ts-expect-error `shfit` is not a modifier
    expect(normalizeHotkey({ key: 'S', shfit: true })).toBe('S')
    // @ts-expect-error `shfit` is not a modifier
    expect(normalizeHotkey(['G', { key: 'S', shfit: true }])).toEqual([
      'G',
      'S',
    ])
    // A generic string, as a wrapper forwards it, is a chord too.
    const forward = <T extends string>(value: T): HotkeyChord =>
      normalizeHotkey(value, 'mac')
    expect(forward('mod+s')).toBe('Mod+S')
    // A parsed chord, with its `modifiers` list, is a chord too.
    const parsed: HotkeyChord = normalizeHotkey(
      parseHotkey('Mod+S', 'mac'),
      'mac',
    )
    expect(parsed).toBe('Mod+S')
  })

  it('rejects a per-platform hotkey object, which resolveHotkeys reads', () => {
    const registerable = {
      default: 'Mod+Y',
      mac: 'Mod+Shift+Z',
    } as RegisterableHotkey
    // A plain "not assignable" error. With two overloads, TypeScript unioned
    // their return types to report the failure, and that union of two large
    // template literal unions failed with TS2590 ("too complex to represent").
    // @ts-expect-error A hotkey object has no single hotkey to normalize
    expect(() => normalizeHotkey(registerable, 'mac')).toThrow()
  })

  it('should keep Control literal on Mac when Meta is not used', () => {
    expect(normalizeHotkey('ctrl+a', 'mac')).toBe('Control+A')
    expect(normalizeHotkey('Ctrl+Shift+S', 'mac')).toBe('Control+Shift+S')
  })

  it('should use Mod when Control is primary on Windows/Linux', () => {
    expect(normalizeHotkey('ctrl+a', 'windows')).toBe('Mod+A')
    expect(normalizeHotkey('ctrl+a', 'linux')).toBe('Mod+A')
    expect(normalizeHotkey('Ctrl+Shift+S', 'windows')).toBe('Mod+Shift+S')
    expect(normalizeHotkey('Shift+Control+A', 'windows')).toBe('Mod+Shift+A')
  })

  it('should sort non-Mod modifiers in canonical order when Mod ineligible', () => {
    expect(normalizeHotkey('Shift+Control+A', 'mac')).toBe('Control+Shift+A')
    expect(normalizeHotkey('Command+Shift+Alt+Control+A', 'mac')).toBe(
      'Control+Alt+Shift+Meta+A',
    )
  })

  it('should keep Mod in canonical Mod-first output', () => {
    expect(normalizeHotkey('Mod+S', 'mac')).toBe('Mod+S')
    expect(normalizeHotkey('Mod+S', 'windows')).toBe('Mod+S')
  })

  it('should normalize modifier aliases but not key aliases', () => {
    expect(normalizeHotkey('Ctrl+Escape', 'mac')).toBe('Control+Escape')
    expect(normalizeHotkey('Ctrl+Escape', 'windows')).toBe('Mod+Escape')
    expect(normalizeHotkey('Mod+Return', 'mac')).toBe('Mod+Return')
  })

  it('should normalize single keys', () => {
    expect(normalizeHotkey('Escape')).toBe('Escape')
    expect(normalizeHotkey('a')).toBe('A')
    expect(normalizeHotkey('F1')).toBe('F1')
    expect(normalizeHotkey('f1')).toBe('f1')
  })

  it('should normalize shuffled Meta chords to Mod-first on Mac', () => {
    expect(normalizeHotkey('Shift+Meta+E', 'mac')).toBe('Mod+Shift+E')
    expect(normalizeHotkey('Meta+Shift+E', 'mac')).toBe('Mod+Shift+E')
  })

  it('should normalize shuffled Control chords on Windows/Linux', () => {
    expect(normalizeHotkey('Shift+Control+S', 'windows')).toBe('Mod+Shift+S')
    expect(normalizeHotkey('Alt+Control+T', 'linux')).toBe('Mod+Alt+T')
  })

  it('should not collapse when both Control and Meta on Mac', () => {
    expect(normalizeHotkey('Control+Meta+S', 'mac')).toBe('Control+Meta+S')
  })
})

describe('isModifierKey', () => {
  it('should return true for modifier keys', () => {
    expect(isModifierKey('Control')).toBe(true)
    expect(isModifierKey('Ctrl')).toBe(true)
    expect(isModifierKey('Shift')).toBe(true)
    expect(isModifierKey('Alt')).toBe(true)
    expect(isModifierKey('Option')).toBe(true)
    expect(isModifierKey('Command')).toBe(true)
    expect(isModifierKey('Cmd')).toBe(true)
    expect(isModifierKey('Mod')).toBe(true)
    expect(isModifierKey('CommandOrControl')).toBe(true)
    expect(isModifierKey('OS')).toBe(true)
    expect(isModifierKey('Win')).toBe(true)
  })

  it('should return true for lowercase modifiers', () => {
    expect(isModifierKey('control')).toBe(true)
    expect(isModifierKey('ctrl')).toBe(true)
    expect(isModifierKey('shift')).toBe(true)
  })

  it('should return false for non-modifier keys', () => {
    expect(isModifierKey('A')).toBe(false)
    expect(isModifierKey('Enter')).toBe(false)
    expect(isModifierKey('F1')).toBe(false)
    expect(isModifierKey('Space')).toBe(false)
  })

  it('should return false for Object.prototype names', () => {
    expect(isModifierKey('constructor')).toBe(false)
    expect(isModifierKey('toString')).toBe(false)
    expect(parseHotkey('constructor+S').modifiers).toEqual([])
  })

  it('should match DOM modifier key names after normalizeKeyName', () => {
    expect(isModifierKey(normalizeKeyName('OS'))).toBe(true)
    expect(isModifierKey(normalizeKeyName('Win'))).toBe(true)
  })
})

describe('normalizeKeyName', () => {
  it('returns empty string for falsy input (undefined coerced, empty string)', () => {
    expect(normalizeKeyName('')).toBe('')
    expect(normalizeKeyName(undefined as unknown as string)).toBe('')
  })

  it('uppercases letters, names the space key, and keeps other names as written', () => {
    expect(normalizeKeyName('a')).toBe('A')
    expect(normalizeKeyName('é')).toBe('É')
    expect(normalizeKeyName(' ')).toBe('Space')
    expect(normalizeKeyName('Escape')).toBe('Escape')
    expect(normalizeKeyName('Dead')).toBe('Dead')
    // Key names are case-sensitive, and aliases are not resolved
    expect(normalizeKeyName('escape')).toBe('escape')
    expect(normalizeKeyName('Esc')).toBe('Esc')
    expect(normalizeKeyName('Up')).toBe('Up')
    expect(normalizeKeyName('f12')).toBe('f12')
    expect(normalizeKeyName('plus')).toBe('plus')
  })

  // toUpperCase turns ı into ASCII I, the uppercase of i
  it('keeps the Turkish dotless ı and the dotted İ apart from I', () => {
    expect(normalizeKeyName('ı')).toBe('ı')
    expect(normalizeKeyName('i')).toBe('I')
    expect(normalizeKeyName('İ')).toBe('İ')
  })

  // These letters take two UTF-16 units each
  it('uppercases letters outside the Basic Multilingual Plane', () => {
    expect(normalizeKeyName('𞤢')).toBe('𞤀') // ADLaM
    expect(normalizeKeyName('𐐨')).toBe('𐐀') // Deseret
    expect(normalizeKeyName('𐓘')).toBe('𐒰') // Osage
    expect(normalizeHotkey('Mod+𞤢', 'windows')).toBe(
      normalizeHotkey('Mod+𞤀', 'windows'),
    )
  })
})

describe('Turkish ı and İ in hotkeys', () => {
  it('parses and normalizes them as written', () => {
    expect(parseHotkey('ı').key).toBe('ı')
    expect(parseHotkey('Mod+İ', 'windows').key).toBe('İ')
    expect(parseHotkey({ key: 'ı', ctrl: true }).key).toBe('ı')
    expect(normalizeHotkey('Control+ı', 'windows')).toBe('Mod+ı')
    expect(
      normalizeHotkey(
        parseKeyboardEvent(keydown({ key: 'ı', code: 'KeyI' }), 'windows'),
        'windows',
      ),
    ).toBe('ı')
  })
})

describe('parseHotkey', () => {
  it('should convert minimal RawHotkeyChord (key only)', () => {
    const result = parseHotkey({ key: 'Escape' })
    expect(result).toEqual({
      key: 'Escape',
      ctrl: false,
      shift: false,
      alt: false,
      meta: false,
      modifiers: [],
    })
  })

  it('should convert RawHotkeyChord with modifiers', () => {
    const result = parseHotkey({
      key: 'S',
      ctrl: true,
      shift: true,
    })
    expect(result).toEqual({
      key: 'S',
      ctrl: true,
      shift: true,
      alt: false,
      meta: false,
      modifiers: ['Control', 'Shift'],
    })
  })

  it('should default optional booleans to false', () => {
    const result = parseHotkey({ key: 'A', meta: true })
    expect(result).toEqual({
      key: 'A',
      ctrl: false,
      shift: false,
      alt: false,
      meta: true,
      modifiers: ['Meta'],
    })
  })

  it('should resolve mod to Meta on Mac', () => {
    const result = parseHotkey({ key: 'S', mod: true }, 'mac')
    expect(result).toEqual({
      key: 'S',
      ctrl: false,
      shift: false,
      alt: false,
      meta: true,
      modifiers: ['Meta'],
    })
  })

  it('should resolve mod to Control on Windows/Linux', () => {
    const result = parseHotkey({ key: 'S', mod: true }, 'windows')
    expect(result).toEqual({
      key: 'S',
      ctrl: true,
      shift: false,
      alt: false,
      meta: false,
      modifiers: ['Control'],
    })
  })

  it('should resolve mod+shift to Mod+Shift+S', () => {
    const macResult = parseHotkey({ key: 'S', mod: true, shift: true }, 'mac')
    expect(macResult.modifiers).toEqual(['Shift', 'Meta'])

    const winResult = parseHotkey(
      { key: 'S', mod: true, shift: true },
      'windows',
    )
    expect(winResult.modifiers).toEqual(['Control', 'Shift'])
  })
})

describe('normalizeHotkey', () => {
  it('should use Mod-first order on Mac (Cmd+Shift+E)', () => {
    const parsed: ParsedHotkeyChord = {
      key: 'E',
      ctrl: false,
      shift: true,
      alt: false,
      meta: true,
      modifiers: ['Shift', 'Meta'],
    }
    expect(normalizeHotkey(parsed, 'mac')).toBe('Mod+Shift+E')
  })

  it('should format Mod+Alt+T on Mac', () => {
    const parsed: ParsedHotkeyChord = {
      key: 'T',
      ctrl: false,
      shift: false,
      alt: true,
      meta: true,
      modifiers: ['Alt', 'Meta'],
    }
    expect(normalizeHotkey(parsed, 'mac')).toBe('Mod+Alt+T')
  })

  it('should format Mod+Alt+Shift+K on Mac', () => {
    const parsed: ParsedHotkeyChord = {
      key: 'K',
      ctrl: false,
      shift: true,
      alt: true,
      meta: true,
      modifiers: ['Alt', 'Shift', 'Meta'],
    }
    expect(normalizeHotkey(parsed, 'mac')).toBe('Mod+Alt+Shift+K')
  })

  it('should format Mod+E on Mac', () => {
    const parsed: ParsedHotkeyChord = {
      key: 'E',
      ctrl: false,
      shift: false,
      alt: false,
      meta: true,
      modifiers: ['Meta'],
    }
    expect(normalizeHotkey(parsed, 'mac')).toBe('Mod+E')
  })

  it('should use Mod-first order on Windows (Ctrl+Shift+S)', () => {
    const parsed: ParsedHotkeyChord = {
      key: 'S',
      ctrl: true,
      shift: true,
      alt: false,
      meta: false,
      modifiers: ['Control', 'Shift'],
    }
    expect(normalizeHotkey(parsed, 'windows')).toBe('Mod+Shift+S')
  })

  it('should format Mod+Alt+T on Linux', () => {
    const parsed: ParsedHotkeyChord = {
      key: 'T',
      ctrl: true,
      shift: false,
      alt: true,
      meta: false,
      modifiers: ['Control', 'Alt'],
    }
    expect(normalizeHotkey(parsed, 'linux')).toBe('Mod+Alt+T')
  })

  it('should not collapse to Mod when both Control and Meta are set', () => {
    const parsed: ParsedHotkeyChord = {
      key: 'A',
      ctrl: true,
      shift: true,
      alt: true,
      meta: true,
      modifiers: ['Control', 'Alt', 'Shift', 'Meta'],
    }
    expect(normalizeHotkey(parsed, 'mac')).toBe('Control+Alt+Shift+Meta+A')
  })
})

describe('normalizeHotkey', () => {
  it('should match normalizeHotkey for strings', () => {
    expect(normalizeHotkey('Shift+Meta+E', 'mac')).toBe('Mod+Shift+E')
  })

  it('should match normalizeHotkey for RawHotkeyChord objects', () => {
    expect(normalizeHotkey({ key: 'S', mod: true, shift: true }, 'mac')).toBe(
      'Mod+Shift+S',
    )
    expect(normalizeHotkey({ key: 's', mod: true }, 'windows')).toBe('Mod+S')
  })
})

describe('normalizeHotkey with a keyboard event', () => {
  it('should match hotkeyChordFromKeydown for Cmd+Shift+E on Mac', () => {
    const event = keydown({ key: 'e', metaKey: true, shiftKey: true })
    expect(normalizeHotkey(parseKeyboardEvent(event, 'mac'), 'mac')).toBe(
      'Mod+Shift+E',
    )
  })

  it('preserves logical modifier-produced glyphs without inferring a US base key', () => {
    expect(
      normalizeHotkey(
        parseKeyboardEvent(
          keydown({ key: '!', code: 'Digit1', shiftKey: true }),
          'windows',
        ),
        'windows',
      ),
    ).toBe('Shift+!')
    expect(
      normalizeHotkey(
        parseKeyboardEvent(
          keydown({ key: '¡', code: 'Digit1', altKey: true }),
          'mac',
        ),
        'mac',
      ),
    ).toBe('Alt+¡')
  })
})

describe('hotkeyChordFromKeydown', () => {
  it('should return Mod+Shift+E for Cmd+Shift+E on Mac', () => {
    const event = keydown({ key: 'e', metaKey: true, shiftKey: true })
    expect(hotkeyChordFromKeydown(event, 'mac', 'key')).toBe('Mod+Shift+E')
  })

  it('should return Mod+Shift+S for Ctrl+Shift+S on Windows', () => {
    const event = keydown({ key: 's', ctrlKey: true, shiftKey: true })
    expect(hotkeyChordFromKeydown(event, 'windows', 'key')).toBe('Mod+Shift+S')
  })

  it('should return null for modifier-only keydown', () => {
    const event = keydown({ key: 'Shift' })
    expect(hotkeyChordFromKeydown(event, 'mac', 'key')).toBe(null)
  })

  it('should return null during IME composition', () => {
    const event = keydown({ key: 'Process', code: 'KeyA', isComposing: true })
    expect(hotkeyChordFromKeydown(event, 'windows', 'key')).toBe(null)
  })

  it('should return null for OS / Win meta key keydown', () => {
    expect(hotkeyChordFromKeydown(keydown({ key: 'OS' }), 'windows')).toBe(null)
    expect(hotkeyChordFromKeydown(keydown({ key: 'Win' }), 'windows')).toBe(
      null,
    )
  })
})

describe('physical tokens in logical fields', () => {
  afterEach(() => {
    HotkeyManager.resetInstance()
  })

  it('rejects physical tokens in raw and parsed logical fields without changing Unicode support', () => {
    expectTypeOf<Extract<LogicalKey, `[${string}]`>>().toBeNever()
    for (const key of ['[KeyS]', ' [Enter] ', '[UnknownCode]']) {
      const raw = { key, mod: true }
      expect(() => parseHotkey(raw)).toThrow('code field')
      expect(() => normalizeHotkey(raw)).toThrow('code field')
      expect(() => formatForDisplay(raw)).toThrow('code field')
      const manager = HotkeyManager.getInstance()
      // @ts-expect-error a bracketed code belongs in the code field
      expect(() => manager.register(raw, vi.fn())).toThrow('code field')
      expect(manager.registrations.state.size).toBe(0)
      const parsed: ParsedHotkeyChord = {
        key,
        ctrl: false,
        alt: false,
        shift: false,
        meta: false,
        modifiers: [],
      }
      expect(() => formatHotkey(parsed)).toThrow('code field')
      expect(() => normalizeHotkey(parsed)).toThrow('code field')
      expect(() => formatForDisplay(parsed)).toThrow('code field')
    }
    for (const key of ['[', ']', 'ß', 'Ę', '字', 'é']) {
      const raw = { key }
      expect(parseHotkey(normalizeHotkey(raw))).toEqual(parseHotkey(raw))
    }
    expect(parseHotkey('Mod+[KeyS]', 'mac')).toEqual(
      parseHotkey({ code: 'KeyS', mod: true }, 'mac'),
    )
  })
})
