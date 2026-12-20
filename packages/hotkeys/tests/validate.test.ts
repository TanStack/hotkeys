import { afterEach, describe, expect, it, vi } from 'vitest'
import { HotkeyManager, getHotkeyManager } from '../src/hotkey-manager'
import { parseHotkey } from '../src/parse'
import { assertValidHotkey, checkHotkey, validateHotkey } from '../src/validate'
import type { RegisterableHotkey } from '../src/hotkey.types'

describe('validateHotkey', () => {
  describe('valid hotkeys', () => {
    it('should validate simple letter keys', () => {
      const result = validateHotkey('A')
      expect(result.valid).toBe(true)
      expect(result.errors).toHaveLength(0)
    })

    it('should validate hotkeys with modifiers', () => {
      expect(validateHotkey('Control+A').valid).toBe(true)
      expect(validateHotkey('Mod+S').valid).toBe(true)
      expect(validateHotkey('Control+Shift+S').valid).toBe(true)
    })

    it('should validate special keys', () => {
      expect(validateHotkey('Escape').valid).toBe(true)
      expect(validateHotkey('Enter').valid).toBe(true)
      expect(validateHotkey('F1').valid).toBe(true)
      expect(validateHotkey('ArrowUp').valid).toBe(true)
    })

    it('should validate key aliases', () => {
      expect(validateHotkey('Esc').valid).toBe(true)
      expect(validateHotkey('Return').valid).toBe(true)
      expect(validateHotkey('Del').valid).toBe(true)
    })
  })

  describe('invalid hotkeys', () => {
    it('should reject empty strings', () => {
      const result = validateHotkey('')
      expect(result.valid).toBe(false)
      expect(result.errors).toEqual([{ reason: 'empty' }])
    })

    it('should reject whitespace-only strings', () => {
      const result = validateHotkey('   ')
      expect(result.valid).toBe(false)
    })

    it.each(['Mod+', 'Control+Shift+', 'Shift + '])(
      'reports %j, a modifier with no key after it, as an empty part',
      (hotkey) => {
        expect(validateHotkey(hotkey)).toEqual({
          valid: false,
          warnings: [],
          errors: [{ reason: 'empty-part' }],
        })
      },
    )

    it.each(['+', 'Mod++', 'Control+Shift++'])(
      'accepts %j, the plus key',
      (hotkey) => {
        expect(validateHotkey(hotkey).valid).toBe(true)
      },
    )

    it('should report unknown modifiers', () => {
      const result = validateHotkey('Unknown+A')
      expect(result.valid).toBe(false)
      expect(result.errors).toEqual([
        { reason: 'unknown-modifier', part: 'Unknown' },
      ])
    })

    it.each([
      'Shift',
      'Mod',
      'Shift+Alt+Mod',
      '[ShiftLeft]',
      'Shift+[ShiftLeft]',
    ])('should reject the modifier-only hotkey %s', (hotkey) => {
      const result = validateHotkey(hotkey)
      expect(result.valid).toBe(false)
      expect(result.errors).toEqual([
        { reason: 'modifier-only', part: hotkey.split('+').pop() },
      ])
    })

    it('should name the sequence step that is modifier-only', () => {
      expect(validateHotkey(['G', 'Control']).errors).toEqual([
        { reason: 'modifier-only', part: 'Control', step: 1 },
      ])
    })
  })

  describe('warnings', () => {
    it('should not warn about safe combinations', () => {
      expect(validateHotkey('Control+A').warnings).toHaveLength(0)
      expect(validateHotkey('Mod+S').warnings).toHaveLength(0)
      expect(validateHotkey('Control+Shift+A').warnings).toHaveLength(0)
      expect(validateHotkey('Escape').warnings).toHaveLength(0)
      // event.code fallback makes these work reliably across layouts
      expect(validateHotkey('Alt+C').warnings).toHaveLength(0)
      expect(validateHotkey('Shift+2').warnings).toHaveLength(0)
      expect(validateHotkey('Alt+Shift+A').warnings).toHaveLength(0)
    })

    it('should warn about unknown keys but still be valid', () => {
      const result = validateHotkey('Control+escape')
      expect(result.valid).toBe(true) // Unknown keys are warnings, not errors
      expect(result.warnings).toEqual([
        { reason: 'unknown-key', part: 'escape' },
      ])
    })

    it('accepts keys written like known keys without a lookup table', () => {
      for (const hotkey of [
        'Control+Escape',
        'F24',
        'Mod+é',
        'MediaPlayPause',
        '[KeyA]',
      ])
        expect(validateHotkey(hotkey).warnings).toEqual([])
      for (const hotkey of ['esc', 'f1', 'F25', 'ARROWUP', 'arrowUp'])
        expect(validateHotkey(hotkey).warnings).toHaveLength(1)
    })
  })
})

describe('assertValidHotkey', () => {
  it('should not throw for valid hotkeys', () => {
    expect(() => assertValidHotkey('Control+A')).not.toThrow()
    expect(() => assertValidHotkey('Mod+S')).not.toThrow()
    expect(() => assertValidHotkey('Escape')).not.toThrow()
  })

  it('should throw for invalid hotkeys', () => {
    expect(() => assertValidHotkey('')).toThrow('Invalid hotkey')
    expect(() => assertValidHotkey('Unknown+A')).toThrow('Invalid hotkey')
  })

  it('should include the reasons in the thrown error', () => {
    expect(() => assertValidHotkey('')).toThrow(
      "[hotkeys] Invalid hotkey '': empty",
    )
    expect(() => assertValidHotkey(['G', 'Ctl+K'])).toThrow(
      "step 2 unknown-modifier 'Ctl'",
    )
  })
})

describe('checkHotkey', () => {
  it('should return true for valid hotkeys', () => {
    expect(checkHotkey('Control+A')).toBe(true)
  })

  it('should return false for invalid hotkeys', () => {
    // Suppress console output for this test
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(checkHotkey('')).toBe(false)
    errorSpy.mockRestore()
  })

  it('should log warnings to console', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})

    checkHotkey('Control+someweirdkey')

    expect(warnSpy).toHaveBeenCalled()
    expect(warnSpy.mock.calls[0]?.[0]).toContain('Control+someweirdkey')

    warnSpy.mockRestore()
  })

  it('should log errors to console', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    checkHotkey('')

    expect(errorSpy).toHaveBeenCalled()

    errorSpy.mockRestore()
  })
})

describe('error messages', () => {
  afterEach(() => {
    HotkeyManager.resetInstance()
  })

  const conflict = (hotkey: RegisterableHotkey) => () => {
    const options = { platform: 'windows', conflictBehavior: 'error' } as const
    getHotkeyManager().register(hotkey, () => {}, options)
    getHotkeyManager().register(hotkey, () => {}, options)
  }

  it.each([
    [
      'a duplicate chord',
      conflict('Mod+S'),
      "[hotkeys] 'Mod+S' is already registered",
    ],
    [
      'a duplicate sequence',
      conflict(['G', 'G']),
      "[hotkeys] 'G G' is already registered",
    ],
    [
      'an unknown modifier',
      () => assertValidHotkey('Ctl+K'),
      "[hotkeys] Invalid hotkey 'Ctl+K': unknown-modifier 'Ctl'",
    ],
    [
      'an empty hotkey',
      () => assertValidHotkey(''),
      "[hotkeys] Invalid hotkey '': empty",
    ],
    [
      'a code in the key field',
      () => parseHotkey({ key: '[KeyS]' } as never),
      "[hotkeys] Put '[KeyS]' in the code field, not key",
    ],
  ])('names the problem for %s', (_, run, expected) => {
    let message = ''
    try {
      run()
    } catch (error) {
      message = (error as Error).message
    }
    expect(message).toBe(expected)
  })
})
