import { describe, expect, it } from 'vitest'
import { formatForDisplay, formatHotkey } from '../src/format'
import { normalizeHotkey, parseHotkey } from '../src/parse'
import { validateHotkey } from '../src/validate'
import type { DisplayHotkeyChord } from '../src/format'
import type {
  HotkeyChord,
  ParsedHotkeyChord,
  RegisterableHotkey,
} from '../src/hotkey.types'

/** Strings that parse correctly but are not in the `HotkeyChord` template union. */
function hk(s: string): RegisterableHotkey {
  return s as RegisterableHotkey
}

describe('formatForDisplay with sequences', () => {
  it('formats each step and joins steps with spaces', () => {
    expect(formatForDisplay(['G', 'G'], { platform: 'mac' })).toBe('G G')
    expect(formatForDisplay(['D', 'I', 'W'], { platform: 'mac' })).toBe('D I W')
    expect(formatForDisplay(['Mod+K', '[KeyS]'], { platform: 'windows' })).toBe(
      'Ctrl+K S',
    )
  })

  it('formats a one-step sequence like its chord', () => {
    expect(formatForDisplay(['Escape'], { platform: 'mac' })).toBe(
      formatForDisplay('Escape', { platform: 'mac' }),
    )
  })

  it('supports a custom step separator and per-step parts', () => {
    expect(
      formatForDisplay(['G', 'H'], {
        platform: 'mac',
        sequenceSeparator: ' → ',
      }),
    ).toBe('G → H')
    expect(
      formatForDisplay(['Shift+R', 'T'], { platform: 'windows', parts: true }),
    ).toEqual([['Shift', 'R'], ['T']])
  })
})

describe('formatForDisplay with isolate', () => {
  // U+2066 LEFT-TO-RIGHT ISOLATE and U+2069 POP DIRECTIONAL ISOLATE
  const LRI = '\u2066'
  const PDI = '\u2069'

  it('wraps a chord in a left-to-right isolate', () => {
    expect(
      formatForDisplay('Mod+[', { platform: 'windows', isolate: true }),
    ).toBe(`${LRI}Ctrl+[${PDI}`)
    expect(
      formatForDisplay('Mod+Shift+S', { platform: 'mac', isolate: true }),
    ).toBe(`${LRI}⇧ ⌘ S${PDI}`)
  })

  it('adds no characters by default', () => {
    expect(formatForDisplay('Mod+[', { platform: 'windows' })).toBe('Ctrl+[')
    expect(
      formatForDisplay('Mod+[', { platform: 'windows', isolate: false }),
    ).toBe('Ctrl+[')
  })

  it('isolates each step of a sequence, then the whole label', () => {
    const hebrew = new Map([
      ['KeyA', 'ש'],
      ['KeyS', 'ד'],
    ])
    expect(
      formatForDisplay(['[KeyA]', '[KeyS]'], {
        platform: 'windows',
        layoutMap: hebrew,
        isolate: true,
      }),
    ).toBe(`${LRI}${LRI}ש${PDI}${LRI} ${PDI}${LRI}ד${PDI}${PDI}`)
    expect(
      formatForDisplay(['G', 'H'], {
        platform: 'mac',
        sequenceSeparator: ' → ',
        isolate: true,
      }),
    ).toBe(`${LRI}${LRI}G${PDI}${LRI} → ${PDI}${LRI}H${PDI}${PDI}`)
  })

  it('isolates the separator, so a right-to-left one keeps the step order', () => {
    expect(
      formatForDisplay(['A', 'B', 'C'], {
        platform: 'mac',
        sequenceSeparator: ' ואז ',
        isolate: true,
      }),
    ).toBe(
      `${LRI}${LRI}A${PDI}${LRI} ואז ${PDI}${LRI}B${PDI}${LRI} ואז ${PDI}${LRI}C${PDI}${PDI}`,
    )
  })

  it('formats a one-step sequence like its chord', () => {
    expect(
      formatForDisplay(['Escape'], { platform: 'mac', isolate: true }),
    ).toBe(`${LRI}Esc${PDI}`)
  })

  it('returns an empty label for an empty sequence', () => {
    expect(formatForDisplay([], { platform: 'mac', isolate: true })).toBe('')
  })

  it('leaves parts untouched', () => {
    expect(
      formatForDisplay('Mod+[', {
        platform: 'windows',
        parts: true,
        isolate: true,
      }),
    ).toEqual(['Ctrl', '['])
    expect(
      formatForDisplay(['Shift+R', 'T'], {
        platform: 'windows',
        parts: true,
        isolate: true,
      }),
    ).toEqual([['Shift', 'R'], ['T']])
  })
})

describe('formatHotkey', () => {
  it('should format a simple key', () => {
    const parsed: ParsedHotkeyChord = {
      key: 'A',
      ctrl: false,
      shift: false,
      alt: false,
      meta: false,
      modifiers: [],
    }
    expect(formatHotkey(parsed)).toBe('A')
  })

  it('should format with single modifier', () => {
    const parsed: ParsedHotkeyChord = {
      key: 'S',
      ctrl: true,
      shift: false,
      alt: false,
      meta: false,
      modifiers: ['Control'],
    }
    expect(formatHotkey(parsed)).toBe('Control+S')
  })

  it('should format with multiple modifiers in canonical order', () => {
    const parsed: ParsedHotkeyChord = {
      key: 'S',
      ctrl: true,
      shift: true,
      alt: false,
      meta: false,
      modifiers: ['Control', 'Shift'],
    }
    expect(formatHotkey(parsed)).toBe('Control+Shift+S')
  })

  it('should format with all modifiers', () => {
    const parsed: ParsedHotkeyChord = {
      key: 'A',
      ctrl: true,
      shift: true,
      alt: true,
      meta: true,
      modifiers: ['Control', 'Alt', 'Shift', 'Meta'],
    }
    expect(formatHotkey(parsed)).toBe('Control+Alt+Shift+Meta+A')
  })

  it('should format special keys', () => {
    const parsed: ParsedHotkeyChord = {
      key: 'Escape',
      ctrl: false,
      shift: false,
      alt: false,
      meta: false,
      modifiers: [],
    }
    expect(formatHotkey(parsed)).toBe('Escape')
  })
})

describe('formatForDisplay', () => {
  describe('macOS format', () => {
    it.each([
      ['Mod+Alt+Shift+S', '⌥ ⇧ ⌘ S'],
      ['Meta+Shift+Alt+Control+S', '⌃ ⌥ ⇧ ⌘ S'],
      ['Mod+Shift++', '⇧ ⌘ +'],
    ] as Array<[HotkeyChord, string]>)(
      'orders %s for display without changing its key',
      (hotkey, display) => {
        expect(formatForDisplay(hotkey, { platform: 'mac' })).toBe(display)
      },
    )

    it('orders raw physical bindings and parts without changing registration identity', () => {
      const binding = { code: 'KeyS', mod: true, alt: true, shift: true }
      expect(
        formatForDisplay(binding, {
          platform: 'mac',
          parts: true,
          useSymbols: false,
          keyLabels: { KeyS: 'Save' },
        }),
      ).toEqual(['Option', 'Shift', 'Cmd', 'Save'])
      expect(normalizeHotkey(binding, 'mac')).toBe('Mod+Alt+Shift+[KeyS]')
      expect(
        formatForDisplay('Mod+Shift+S', { platform: 'mac', useSymbols: false }),
      ).toBe('Shift+Cmd+S')
      for (const platform of ['windows', 'linux'] as const) {
        expect(formatForDisplay('Mod+Alt+Shift+S', { platform })).toBe(
          'Ctrl+Alt+Shift+S',
        )
      }
    })

    it('should use symbols for modifiers with spaces between segments', () => {
      expect(formatForDisplay('Control+A', { platform: 'mac' })).toBe('⌃ A')
      expect(formatForDisplay('Shift+A', { platform: 'mac' })).toBe('⇧ A')
      expect(formatForDisplay('Alt+A', { platform: 'mac' })).toBe('⌥ A')
      expect(formatForDisplay(hk('Command+A'), { platform: 'mac' })).toBe('⌘ A')
    })

    it('should combine multiple modifier symbols', () => {
      expect(formatForDisplay('Control+Shift+A', { platform: 'mac' })).toBe(
        '⌃ ⇧ A',
      )
      expect(formatForDisplay(hk('Command+Shift+S'), { platform: 'mac' })).toBe(
        '⇧ ⌘ S',
      )
    })

    it('should allow customizing the separator token', () => {
      expect(
        formatForDisplay('Mod+Shift+S', {
          platform: 'mac',
          separatorToken: '',
        }),
      ).toBe('⇧⌘S')
      expect(
        formatForDisplay('Mod+Shift+S', {
          platform: 'mac',
          separatorToken: ' + ',
        }),
      ).toBe('⇧ + ⌘ + S')
      expect(
        formatForDisplay('Mod+Shift+S', {
          platform: 'mac',
          separatorToken: null,
        }),
      ).toBe('⇧ ⌘ S')
    })

    it('should resolve Mod to Command symbol', () => {
      expect(formatForDisplay('Mod+S', { platform: 'mac' })).toBe('⌘ S')
      expect(formatForDisplay('Mod+Shift+S', { platform: 'mac' })).toBe('⇧ ⌘ S')
    })

    it('should use symbols for special keys', () => {
      expect(formatForDisplay('Escape', { platform: 'mac' })).toBe('Esc')
      expect(formatForDisplay('Enter', { platform: 'mac' })).toBe('↵')
      expect(formatForDisplay('Backspace', { platform: 'mac' })).toBe('⌫')
      expect(formatForDisplay('ArrowUp', { platform: 'mac' })).toBe('↑')
    })
  })

  describe('Windows/Linux format', () => {
    it('should use text labels with + separator', () => {
      expect(formatForDisplay('Control+A', { platform: 'windows' })).toBe(
        'Ctrl+A',
      )
      expect(formatForDisplay('Shift+A', { platform: 'windows' })).toBe(
        'Shift+A',
      )
      expect(formatForDisplay('Alt+A', { platform: 'windows' })).toBe('Alt+A')
    })

    it('should combine multiple modifiers', () => {
      expect(formatForDisplay('Control+Shift+A', { platform: 'windows' })).toBe(
        'Ctrl+Shift+A',
      )
    })

    it('should allow customizing the separator token', () => {
      expect(
        formatForDisplay('Control+Shift+A', {
          platform: 'windows',
          separatorToken: '',
        }),
      ).toBe('CtrlShiftA')
      expect(
        formatForDisplay('Control+Shift+A', {
          platform: 'windows',
          separatorToken: ' + ',
        }),
      ).toBe('Ctrl + Shift + A')
      expect(
        formatForDisplay('Control+Shift+A', {
          platform: 'windows',
          separatorToken: null,
        }),
      ).toBe('Ctrl+Shift+A')
    })

    it('should resolve Mod to Ctrl', () => {
      expect(formatForDisplay('Mod+S', { platform: 'windows' })).toBe('Ctrl+S')
      expect(formatForDisplay('Mod+S', { platform: 'linux' })).toBe('Ctrl+S')
      expect(formatForDisplay('Mod+Alt+S', { platform: 'windows' })).toBe(
        'Ctrl+Alt+S',
      )
    })

    // A recorder shows the modifiers held so far in the order they were
    // pressed: `heldKeys.join('+')`
    it('orders held modifiers as in a chord', () => {
      const held = hk('Shift+Meta+Alt+Control')
      expect(formatForDisplay(held, { platform: 'windows' })).toBe(
        'Ctrl+Alt+Shift+Win',
      )
      expect(formatForDisplay(held, { platform: 'mac' })).toBe('⌃ ⌥ ⇧ ⌘')
      expect(formatForDisplay(hk('Shift+Control'), { platform: 'linux' })).toBe(
        'Ctrl+Shift',
      )
    })

    it('should use short names for special keys', () => {
      expect(formatForDisplay('Escape', { platform: 'windows' })).toBe('Esc')
      expect(formatForDisplay('ArrowUp', { platform: 'windows' })).toBe('↑')
    })
  })

  describe('with ParsedHotkeyChord input', () => {
    it('should accept ParsedHotkeyChord objects', () => {
      const parsed: ParsedHotkeyChord = {
        key: 'S',
        ctrl: false,
        shift: true,
        alt: false,
        meta: true,
        modifiers: ['Shift', 'Meta'],
      }
      expect(formatForDisplay(parsed, { platform: 'mac' })).toBe('⇧ ⌘ S')
      expect(
        formatForDisplay(parsed, { platform: 'mac', useSymbols: false }),
      ).toBe('Shift+Cmd+S')
    })
  })

  describe('useSymbols: false (text labels)', () => {
    it('should use readable labels on Mac', () => {
      expect(
        formatForDisplay(hk('Command+S'), {
          platform: 'mac',
          useSymbols: false,
        }),
      ).toBe('Cmd+S')
      expect(
        formatForDisplay('Alt+A', { platform: 'mac', useSymbols: false }),
      ).toBe('Option+A')
      expect(
        formatForDisplay('Control+C', { platform: 'mac', useSymbols: false }),
      ).toBe('Control+C')
    })

    it('should use readable labels on Windows', () => {
      expect(
        formatForDisplay('Control+S', {
          platform: 'windows',
          useSymbols: false,
        }),
      ).toBe('Ctrl+S')
      expect(
        formatForDisplay('Alt+A', { platform: 'windows', useSymbols: false }),
      ).toBe('Alt+A')
      expect(
        formatForDisplay('Meta+A', {
          platform: 'windows',
          useSymbols: false,
        }),
      ).toBe('Win+A')
    })

    it('should resolve Mod appropriately', () => {
      expect(
        formatForDisplay('Mod+S', { platform: 'mac', useSymbols: false }),
      ).toBe('Cmd+S')
      expect(
        formatForDisplay('Mod+S', { platform: 'windows', useSymbols: false }),
      ).toBe('Ctrl+S')
    })

    it('should use platform-specific display order', () => {
      expect(
        formatForDisplay('Mod+Shift+S', {
          platform: 'mac',
          useSymbols: false,
        }),
      ).toBe('Shift+Cmd+S')
      expect(
        formatForDisplay('Mod+Shift+S', {
          platform: 'windows',
          useSymbols: false,
        }),
      ).toBe('Ctrl+Shift+S')
    })
  })
})

describe('physical display labels', () => {
  it.each([
    ['KeyS', 'S'],
    ['Digit2', '2'],
    ['ArrowUp', 'ArrowUp'],
    ['Enter', 'Enter'],
    ['Slash', '/'],
    ['BracketLeft', '['],
    ['Minus', '-'],
  ] as const)('formats %s like its logical label %s', (code, key) => {
    for (const platform of ['mac', 'windows', 'linux'] as const) {
      for (const useSymbols of [
        true,
        false,
        { modifiers: false, keys: true },
      ]) {
        const options = { platform, useSymbols }
        expect(formatForDisplay({ code, mod: true }, options)).toBe(
          formatForDisplay({ key, mod: true }, options),
        )
        expect(
          formatForDisplay(`Mod+[${code}]`, { ...options, parts: true }),
        ).toEqual(
          formatForDisplay({ key, mod: true }, { ...options, parts: true }),
        )
      }
    }
  })

  it('keeps numpad labels distinct and readable', () => {
    expect(formatForDisplay('[Numpad2]')).toBe('Numpad 2')
    expect(formatForDisplay('[NumpadEnter]')).toBe('Numpad ↵')
    expect(formatForDisplay('[NumpadEnter]', { useSymbols: false })).toBe(
      'Numpad Enter',
    )
    expect(formatForDisplay('[NumpadMemoryAdd]')).toBe('Numpad Memory Add')
  })

  // These keys have no US key, so they used to show their code names
  it.each([
    ['IntlBackslash', '\\'],
    ['IntlRo', '\\'],
    ['IntlYen', '¥'],
  ] as const)('labels %s with its keycap legend %s', (code, label) => {
    for (const useSymbols of [true, false]) {
      expect(
        formatForDisplay(`[${code}]`, { platform: 'linux', useSymbols }),
      ).toBe(label)
    }
    expect(formatForDisplay(`Shift+[${code}]`, { platform: 'windows' })).toBe(
      `Shift+${label}`,
    )
    expect(formatForDisplay({ code, mod: true }, { platform: 'mac' })).toBe(
      `⌘ ${label}`,
    )
    // A layout map entry and keyLabels still win
    expect(
      formatForDisplay(`[${code}]`, {
        layoutMap: new Map<string, string>([[code, '<']]),
      }),
    ).toBe('<')
    expect(
      formatForDisplay(`[${code}]`, { keyLabels: { [code]: 'ISO' } }),
    ).toBe('ISO')
    // Display only: the hotkey keeps its code
    expect(normalizeHotkey(`[${code}]`)).toBe(`[${code}]`)
  })

  it('only strips exact letter and digit code patterns', () => {
    // Not valid typed hotkeys: checks how untyped input is displayed
    expect(formatForDisplay('[Keyboard]' as HotkeyChord)).toBe('Keyboard')
    expect(formatForDisplay('[Digit10]' as HotkeyChord)).toBe('Digit10')
    expect(formatForDisplay('Key11' as HotkeyChord)).toBe('Key11')
  })

  it('preserves overrides, separators, and serialized physical identity', () => {
    expect(
      formatForDisplay('Alt+[KeyQ]', {
        keyLabels: { KeyQ: 'A' },
        platform: 'mac',
      }),
    ).toBe('⌥ A')
    expect(
      formatForDisplay('Mod+[Digit2]', {
        platform: 'windows',
        separatorToken: ' · ',
      }),
    ).toBe('Ctrl · 2')
    const physical: ParsedHotkeyChord = {
      code: 'KeyQ',
      ctrl: false,
      alt: true,
      shift: false,
      meta: false,
      modifiers: ['Alt'],
    }
    expect(formatForDisplay(physical, { platform: 'mac' })).toBe('⌥ Q')
    expect(formatHotkey(physical)).toBe('Alt+[KeyQ]')
    expect(physical).not.toHaveProperty('key')
  })
})

// Turkish ı and i are different letters, so they get different labels
describe('Turkish ı labels', () => {
  it('labels ı as ı, not I', () => {
    expect(formatForDisplay(hk('ı'), { platform: 'linux' })).toBe('ı')
    expect(formatForDisplay(hk('Mod+ı'), { platform: 'windows' })).toBe(
      'Ctrl+ı',
    )
    expect(formatForDisplay({ key: 'ı' }, { platform: 'linux' })).toBe('ı')
    expect(formatForDisplay(hk('Shift+İ'), { platform: 'linux' })).toBe(
      'Shift+İ',
    )
  })

  it('labels the Turkish I position from the layout map as ı', () => {
    const turkish = new Map([
      ['KeyI', 'ı'],
      ['Quote', 'i'],
    ])
    expect(formatForDisplay('[KeyI]', { layoutMap: turkish })).toBe('ı')
    expect(formatForDisplay('[Quote]', { layoutMap: turkish })).toBe('I')
    expect(formatForDisplay('[KeyI]', { platform: 'linux' })).toBe('I')
  })
})

describe('layoutMap display labels', () => {
  const layoutMap = new Map([
    ['KeyQ', 'a'],
    ['Digit2', 'é'],
    ['Slash', '-'],
  ])

  it('formats mapped values in string, raw, and parsed physical bindings', () => {
    const parsed: ParsedHotkeyChord = {
      code: 'KeyQ',
      ctrl: false,
      alt: true,
      shift: false,
      meta: false,
      modifiers: ['Alt'],
    }
    const bindings: Array<DisplayHotkeyChord> = [
      'Alt+[KeyQ]',
      { code: 'KeyQ', alt: true },
      parsed,
    ]
    for (const hotkey of bindings) {
      expect(formatForDisplay(hotkey, { layoutMap, platform: 'mac' })).toBe(
        '⌥ A',
      )
      expect(
        formatForDisplay(hotkey, { layoutMap, platform: 'mac', parts: true }),
      ).toEqual(['⌥', 'A'])
    }
    expect(formatHotkey(parsed)).toBe('Alt+[KeyQ]')
    expect(formatForDisplay('[Digit2]', { layoutMap })).toBe('É')
  })

  it('applies existing symbol settings to mapped punctuation and named keys', () => {
    expect(formatForDisplay('[Slash]', { layoutMap })).toBe('-')
    expect(formatForDisplay('[Slash]', { layoutMap, useSymbols: false })).toBe(
      'Minus',
    )
    expect(
      formatForDisplay('[KeyQ]', { layoutMap: new Map([['KeyQ', 'ArrowUp']]) }),
    ).toBe('↑')
    expect(
      formatForDisplay('[KeyQ]', { layoutMap: new Map([['KeyQ', 'ß']]) }),
    ).toBe('ß')
  })

  it('uses exact explicit labels before looking up the map', () => {
    const map = {
      get: () => {
        throw new Error('Should not be called')
      },
    }
    expect(
      formatForDisplay('[KeyQ]', {
        layoutMap: map,
        keyLabels: { KeyQ: 'custom' },
      }),
    ).toBe('custom')
    expect(
      formatForDisplay('[KeyQ]', { layoutMap: map, keyLabels: { KeyQ: '' } }),
    ).toBe('')
    expect(formatForDisplay('Q', { layoutMap: map })).toBe('Q')
  })

  it('falls back for missing or empty entries and preserves numpad identity', () => {
    expect(formatForDisplay('[KeyS]', { layoutMap })).toBe('S')
    expect(
      formatForDisplay('[KeyS]', { layoutMap: new Map([['KeyS', '']]) }),
    ).toBe('S')
    expect(
      formatForDisplay('[NumpadEnter]', {
        layoutMap: new Map([['NumpadEnter', 'Enter']]),
      }),
    ).toBe('Numpad ↵')
  })

  it('accepts a resolved readonly map and reflects replacement labels', () => {
    const first: ReadonlyMap<string, string> = new Map([['KeyQ', 'a']])
    const next: ReadonlyMap<string, string> = new Map([['KeyQ', 'q']])
    expect(formatForDisplay('[KeyQ]', { layoutMap: first })).toBe('A')
    expect(formatForDisplay('[KeyQ]', { layoutMap: next })).toBe('Q')
  })
})

describe('formatForDisplay with single keys', () => {
  it('formats modifiers on their own with platform labels', () => {
    expect(formatForDisplay('Shift', { platform: 'mac' })).toBe('⇧')
    expect(formatForDisplay('Control', { platform: 'windows' })).toBe('Ctrl')
    expect(formatForDisplay('Meta', { platform: 'windows' })).toBe('Win')
    expect(formatForDisplay('Meta', { platform: 'linux' })).toBe('Super')
  })

  it('resolves Mod on its own per platform', () => {
    expect(formatForDisplay('Mod', { platform: 'mac' })).toBe('⌘')
    expect(formatForDisplay('Mod', { platform: 'windows' })).toBe('Ctrl')
    expect(formatForDisplay('Mod', { platform: 'linux' })).toBe('Ctrl')
    expect(formatForDisplay(['Mod'], { platform: 'mac', parts: true })).toEqual(
      [['⌘']],
    )
  })

  it('formats typed keys and keys from events', () => {
    expect(formatForDisplay('Escape')).toBe('Esc')
    expect(formatForDisplay('Escape', { useSymbols: false })).toBe('Escape')
    expect(formatForDisplay('+')).toBe('+')
    expect(formatForDisplay({ key: 'a' })).toBe('A')
    expect(formatForDisplay({ key: 'Dead' })).toBe('Dead')
    expect(formatForDisplay({ key: 'Shift' }, { platform: 'mac' })).toBe('⇧')
  })

  it('applies keyLabels to keys and modifiers', () => {
    expect(formatForDisplay('A', { keyLabels: { A: 'Alpha' } })).toBe('Alpha')
    expect(
      formatForDisplay('Shift', {
        platform: 'mac',
        keyLabels: { Shift: 'Sh' },
      }),
    ).toBe('Sh')
  })

  it('matches modifier keyLabels by canonical name, after Mod resolves', () => {
    const keyLabels = { Control: 'Strg', Shift: 'Umschalt', Meta: 'Befehl' }
    expect(
      formatForDisplay('Mod+Shift+Z', { platform: 'windows', keyLabels }),
    ).toBe('Strg+Umschalt+Z')
    expect(
      formatForDisplay('Control+Alt+Z', { platform: 'linux', keyLabels }),
    ).toBe('Strg+Alt+Z')
    // Mod is Command on macOS.
    expect(formatForDisplay('Mod+Z', { platform: 'mac', keyLabels })).toBe(
      'Befehl Z',
    )
    expect(
      formatForDisplay({ key: 'Control' }, { platform: 'windows', keyLabels }),
    ).toBe('Strg')
    expect(
      formatForDisplay('Mod+Shift+Z', {
        platform: 'windows',
        keyLabels,
        parts: true,
      }),
    ).toEqual(['Strg', 'Umschalt', 'Z'])
    expect(
      formatForDisplay(['Mod+K', 'Shift+G'], {
        platform: 'windows',
        keyLabels,
      }),
    ).toBe('Strg+K Umschalt+G')
    // On macOS the separator follows useSymbols, not the labels.
    expect(
      formatForDisplay('Mod+Shift+Z', { platform: 'mac', keyLabels }),
    ).toBe('Umschalt Befehl Z')
    expect(
      formatForDisplay('Mod+Shift+Z', {
        platform: 'mac',
        keyLabels,
        useSymbols: { modifiers: false },
      }),
    ).toBe('Umschalt+Befehl+Z')
    // An alias or Mod is not a key of keyLabels.
    expect(
      formatForDisplay('Mod+Z', {
        platform: 'windows',
        keyLabels: { Mod: 'M', Ctrl: 'C' },
      }),
    ).toBe('Ctrl+Z')
  })
})

describe('literal plus and split symbol options', () => {
  it('formats literal plus as one token and separates symbol options', () => {
    expect(
      formatForDisplay('Control++', { platform: 'windows', parts: true }),
    ).toEqual(['Ctrl', '+'])
    expect(
      formatForDisplay('Control++', {
        platform: 'windows',
        separatorToken: ' | ',
      }),
    ).toBe('Ctrl | +')
    expect(
      formatForDisplay('Shift+ArrowUp', {
        platform: 'mac',
        parts: true,
        useSymbols: { modifiers: false, keys: true },
      }),
    ).toEqual(['Shift', '↑'])
    expect(
      formatForDisplay('Shift+ArrowUp', {
        platform: 'mac',
        useSymbols: { modifiers: true, keys: false },
      }),
    ).toBe('⇧ ArrowUp')
    expect(
      formatForDisplay({ code: 'KeyQ', alt: true }, { platform: 'mac' }),
    ).toBe('⌥ Q')
    expect(
      formatForDisplay(parseHotkey('Alt+[KeyQ]'), {
        platform: 'mac',
        keyLabels: { KeyQ: 'A' },
        parts: true,
      }),
    ).toEqual(['⌥', 'A'])
    expect(validateHotkey('Control++').valid).toBe(true)
    expect(validateHotkey('Alt+[KeyQ]').valid).toBe(true)
    expect(validateHotkey('Alt+[Key Q]').valid).toBe(false)
  })
})

describe('display parts', () => {
  // The last part of a chord is its key, even when it names a modifier.
  it.each([
    ['Shift+Option', 'mac', '⇧ ⌥'],
    ['Shift+ctrl', 'mac', '⇧ ⌃'],
    ['Shift+mod', 'windows', 'Shift+Ctrl'],
    ['Shift+Ctrl', 'linux', 'Shift+Ctrl'],
    ['Shift+Control', 'linux', 'Ctrl+Shift'],
  ] as const)('formats %s on %s', (hotkey, platform, display) => {
    expect(formatForDisplay(hotkey as never, { platform })).toBe(display)
  })

  it('formats chord objects whose key holds a plus sign', () => {
    const key = (value: string) => ({ key: value, ctrl: true }) as never
    expect(formatForDisplay(key('+'), { platform: 'windows' })).toBe('Ctrl++')
    expect(formatForDisplay(key('a+b'), { platform: 'mac' })).toBe('⌃ a b')
  })

  it.each([
    ['mac', ['M+S', 'M+S', 'C+S']],
    ['windows', ['C+S', 'M+S', 'C+S']],
  ] as const)(
    'labels Mod as the modifier it resolves to on %s',
    (platform, labels) => {
      const keyLabels = { Mod: 'Main', Meta: 'M', Control: 'C' }
      const options = { platform, useSymbols: false, keyLabels }
      expect([
        formatForDisplay('Mod+S', options),
        formatForDisplay('Meta+S', options),
        formatForDisplay('Control+S', options),
      ]).toEqual(labels)
    },
  )
})
