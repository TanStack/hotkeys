import { keydown, keyup } from '@tanstack/hotkeys-test-utils'
import { describe, expect, it, vi } from 'vitest'
import { matchKeyboardEvent } from '../src/_match'
import { normalizeKeyName } from '../src/constants'
import { HotkeyManager } from '../src/hotkey-manager'
import {
  areHotkeysEqual,
  createHotkeyChordHandler,
  createMultiHotkeyChordHandler,
  matchesKeyboardEvent,
} from '../src/match'
import { parseHotkey } from '../src/parse'
import type { KeyOptions } from '@tanstack/hotkeys-test-utils'
import type { CanonicalModifier, HotkeyChord, HotkeyPlatform } from '../src'

/** Shift with a symbol, such as `Shift+/`, is untyped but still matches. */
const untyped = (hotkey: string) => hotkey as HotkeyChord

/**
 * Creates a keydown event, inferring `code` for US letters and digits when it
 * isn't given. preventDefault and stopPropagation are spied on.
 */
function createKeyboardEvent(
  key: string,
  options: Omit<KeyOptions, 'key' | 'target'> = {},
): KeyboardEvent {
  let code = options.code
  if (code === undefined) {
    if (key.length === 1 && /^[a-zA-Z]$/.test(key)) {
      code = `Key${key.toUpperCase()}`
    } else if (key.length === 1 && /^[0-9]$/.test(key)) {
      code = `Digit${key}`
    }
  }

  const event = keydown({ ...options, key, code })
  vi.spyOn(event, 'preventDefault')
  vi.spyOn(event, 'stopPropagation')
  return event
}

describe('matchesKeyboardEvent', () => {
  describe('single key matching', () => {
    it('should match a single letter key', () => {
      const event = createKeyboardEvent('a')
      expect(matchesKeyboardEvent(event, 'A')).toBe(true)
    })

    it('should not match different keys', () => {
      const event = createKeyboardEvent('a')
      expect(matchesKeyboardEvent(event, 'B')).toBe(false)
    })

    it('should match special keys', () => {
      const escEvent = createKeyboardEvent('Escape')
      expect(matchesKeyboardEvent(escEvent, 'Escape')).toBe(true)

      const enterEvent = createKeyboardEvent('Enter')
      expect(matchesKeyboardEvent(enterEvent, 'Enter')).toBe(true)
    })

    it('should match function keys', () => {
      const event = createKeyboardEvent('F5')
      expect(matchesKeyboardEvent(event, 'F5')).toBe(true)
    })
  })

  describe('modifier matching', () => {
    it('should match Control modifier', () => {
      const event = createKeyboardEvent('a', { ctrlKey: true })
      expect(matchesKeyboardEvent(event, 'Control+A')).toBe(true)
    })

    it('should not match if Control is missing', () => {
      const event = createKeyboardEvent('a')
      expect(matchesKeyboardEvent(event, 'Control+A')).toBe(false)
    })

    it('should not match if extra Control is present', () => {
      const event = createKeyboardEvent('a', { ctrlKey: true })
      expect(matchesKeyboardEvent(event, 'A')).toBe(false)
    })

    it('should match Shift modifier', () => {
      const event = createKeyboardEvent('A', { shiftKey: true })
      expect(matchesKeyboardEvent(event, 'Shift+A')).toBe(true)
    })

    it('should match Alt modifier', () => {
      const event = createKeyboardEvent('a', { altKey: true })
      expect(matchesKeyboardEvent(event, 'Alt+A')).toBe(true)
    })

    it('should match Meta modifier', () => {
      const event = createKeyboardEvent('a', { metaKey: true })
      expect(matchesKeyboardEvent(event, 'Meta+A')).toBe(true)
    })
  })

  describe('Mod modifier (platform-specific)', () => {
    it('should match Mod as Meta on Mac', () => {
      const event = createKeyboardEvent('s', { metaKey: true })
      expect(matchesKeyboardEvent(event, 'Mod+S', 'mac')).toBe(true)
    })

    it('should not match Mod as Control on Mac', () => {
      const event = createKeyboardEvent('s', { ctrlKey: true })
      expect(matchesKeyboardEvent(event, 'Mod+S', 'mac')).toBe(false)
    })

    it('should match Mod as Control on Windows', () => {
      const event = createKeyboardEvent('s', { ctrlKey: true })
      expect(matchesKeyboardEvent(event, 'Mod+S', 'windows')).toBe(true)
    })

    it('should not match Mod as Meta on Windows', () => {
      const event = createKeyboardEvent('s', { metaKey: true })
      expect(matchesKeyboardEvent(event, 'Mod+S', 'windows')).toBe(false)
    })

    it('should match Mod as Control on Linux', () => {
      const event = createKeyboardEvent('s', { ctrlKey: true })
      expect(matchesKeyboardEvent(event, 'Mod+S', 'linux')).toBe(true)
    })

    it('should not match Mod as Meta on Linux', () => {
      const event = createKeyboardEvent('s', { metaKey: true })
      expect(matchesKeyboardEvent(event, 'Mod+S', 'linux')).toBe(false)
    })
  })

  describe('multiple modifiers', () => {
    it('should match two modifiers', () => {
      const event = createKeyboardEvent('s', { ctrlKey: true, shiftKey: true })
      expect(matchesKeyboardEvent(event, 'Control+Shift+S')).toBe(true)
    })

    it('should not match if one modifier is missing', () => {
      const event = createKeyboardEvent('s', { ctrlKey: true })
      expect(matchesKeyboardEvent(event, 'Control+Shift+S')).toBe(false)
    })

    it('should not match if extra modifier is present', () => {
      const event = createKeyboardEvent('s', {
        ctrlKey: true,
        shiftKey: true,
        altKey: true,
      })
      expect(matchesKeyboardEvent(event, 'Control+Shift+S')).toBe(false)
    })

    it('should match three modifiers', () => {
      const event = createKeyboardEvent('a', {
        ctrlKey: true,
        shiftKey: true,
        altKey: true,
      })
      expect(matchesKeyboardEvent(event, 'Control+Alt+Shift+A')).toBe(true)
    })

    it('should match all four modifiers', () => {
      const event = createKeyboardEvent('a', {
        ctrlKey: true,
        shiftKey: true,
        altKey: true,
        metaKey: true,
      })
      expect(matchesKeyboardEvent(event, 'Control+Alt+Shift+Meta+A')).toBe(true)
    })
  })

  describe('with ParsedHotkeyChord input', () => {
    it('should accept ParsedHotkeyChord objects', () => {
      const event = createKeyboardEvent('s', { metaKey: true })
      const parsed = {
        key: 'S',
        ctrl: false,
        shift: false,
        alt: false,
        meta: true,
        modifiers: ['Meta'] as Array<CanonicalModifier>,
      }
      expect(matchesKeyboardEvent(event, parsed)).toBe(true)
    })
  })

  describe('with chord objects', () => {
    it('matches a chord object as register reads it', () => {
      const event = createKeyboardEvent('s', { metaKey: true })
      expect(matchesKeyboardEvent(event, { key: 'S', mod: true }, 'mac')).toBe(
        true,
      )
      // @ts-expect-error key names are case-sensitive; this checks untyped input
      expect(matchesKeyboardEvent(event, { key: 's', meta: true }, 'mac')).toBe(
        true,
      )
      expect(
        matchesKeyboardEvent(event, { key: 'S', mod: true }, 'windows'),
      ).toBe(false)
    })

    it('matches a physical chord object', () => {
      const event = createKeyboardEvent('s', { ctrlKey: true })
      expect(
        matchesKeyboardEvent(event, { code: 'KeyS', mod: true }, 'linux'),
      ).toBe(true)
      expect(
        matchesKeyboardEvent(
          event,
          { code: 'KeyS', mod: true, shift: true },
          'linux',
        ),
      ).toBe(false)
    })
  })

  describe('event.code fallback for letter keys', () => {
    it('should fallback to event.code when event.key produces special character (macOS Option+T)', () => {
      // Simulate macOS Option+T where event.key is '†' but event.code is 'KeyT'
      const event = createKeyboardEvent('†', {
        altKey: true,
        metaKey: true,
        code: 'KeyT',
      })
      expect(matchesKeyboardEvent(event, 'Mod+Alt+T', 'mac')).toBe(true)
    })

    it('should still match normally when event.key matches', () => {
      // Normal case - event.key matches, no fallback needed
      const event = createKeyboardEvent('t', {
        altKey: true,
        metaKey: true,
        code: 'KeyT',
      })
      expect(matchesKeyboardEvent(event, 'Mod+Alt+T', 'mac')).toBe(true)
    })

    it('should not use fallback for non-letter keys', () => {
      // Special keys should not use code fallback
      const event = createKeyboardEvent('Escape', {
        code: 'Escape',
      })
      expect(matchesKeyboardEvent(event, 'Escape')).toBe(true)

      // If event.key doesn't match for special keys, it should fail
      const mismatchedEvent = createKeyboardEvent('Enter', {
        code: 'Escape',
      })
      expect(matchesKeyboardEvent(mismatchedEvent, 'Escape')).toBe(false)
    })

    it('should handle fallback with different modifiers', () => {
      // Test with Alt modifier
      const altEvent = createKeyboardEvent('´', {
        altKey: true,
        code: 'KeyE',
      })
      expect(matchesKeyboardEvent(altEvent, 'Alt+E')).toBe(true)

      // Test with Control modifier
      const ctrlEvent = createKeyboardEvent('†', {
        ctrlKey: true,
        code: 'KeyT',
      })
      expect(matchesKeyboardEvent(ctrlEvent, 'Control+T')).toBe(true)

      // Test with Shift modifier
      const shiftEvent = createKeyboardEvent('∑', {
        shiftKey: true,
        code: 'KeyS',
      })
      expect(matchesKeyboardEvent(shiftEvent, 'Shift+S')).toBe(true)
    })

    it('should not match if event.code is missing or invalid', () => {
      // Missing code - should fail
      const event = createKeyboardEvent('†', {
        altKey: true,
        metaKey: true,
        code: undefined,
      })
      expect(matchesKeyboardEvent(event, 'Mod+Alt+T', 'mac')).toBe(false)

      // Invalid code format - should fail
      const invalidCodeEvent = createKeyboardEvent('†', {
        altKey: true,
        metaKey: true,
        code: 'InvalidCode',
      })
      expect(matchesKeyboardEvent(invalidCodeEvent, 'Mod+Alt+T', 'mac')).toBe(
        false,
      )
    })

    it('should handle case-insensitive matching with code fallback', () => {
      // Lowercase code should still match uppercase hotkey
      const event = createKeyboardEvent('†', {
        altKey: true,
        metaKey: true,
        code: 'Keyt', // lowercase
      })
      expect(matchesKeyboardEvent(event, 'Mod+Alt+T', 'mac')).toBe(true)

      // Uppercase code should match lowercase hotkey
      const event2 = createKeyboardEvent('†', {
        altKey: true,
        metaKey: true,
        code: 'KeyT', // uppercase
      })
      expect(
        matchesKeyboardEvent(event2, 'Mod+Alt+t' as HotkeyChord, 'mac'),
      ).toBe(true)
    })
  })

  describe('non-QWERTY keyboard layout handling', () => {
    it('should NOT match Mod+B when Dvorak layout produces event.key="x" on physical B key', () => {
      // Dvorak: physical B position produces 'x'. With macOS "Use keyboard layout
      // for shortcuts" enabled, Cmd+physical-B gives event.key='x', event.code='KeyB'.
      // The library should trust event.key ('x') and NOT fall back to event.code ('KeyB').
      const event = createKeyboardEvent('x', {
        metaKey: true,
        code: 'KeyB',
      })
      expect(matchesKeyboardEvent(event, 'Mod+B', 'mac')).toBe(false)
    })

    it('should match Mod+X when Dvorak layout produces event.key="x" on physical B key', () => {
      // Same physical key press as above, but hotkey is Mod+X which matches event.key
      const event = createKeyboardEvent('x', {
        metaKey: true,
        code: 'KeyB',
      })
      expect(matchesKeyboardEvent(event, 'Mod+X', 'mac')).toBe(true)
    })

    it('should NOT match Mod+A when Colemak layout produces event.key="r" on physical A-row key', () => {
      // Colemak: event.key reflects the layout, event.code reflects physical position
      const event = createKeyboardEvent('r', {
        metaKey: true,
        code: 'KeyS',
      })
      expect(matchesKeyboardEvent(event, 'Mod+S', 'mac')).toBe(false)
    })

    it('should NOT match Mod+Q when AZERTY layout produces event.key="a" on physical Q key', () => {
      // AZERTY: physical Q position produces 'a'
      const event = createKeyboardEvent('a', {
        ctrlKey: true,
        code: 'KeyQ',
      })
      expect(matchesKeyboardEvent(event, 'Control+Q', 'windows')).toBe(false)
    })

    it('should still fall back to event.code when event.key is a non-letter character', () => {
      // Option+T on macOS producing '†' should still fall back to event.code
      const event = createKeyboardEvent('†', {
        altKey: true,
        metaKey: true,
        code: 'KeyT',
      })
      expect(matchesKeyboardEvent(event, 'Mod+Alt+T', 'mac')).toBe(true)
    })

    it('should match Control+A by physical position on a non-Latin layout', () => {
      // Russian layout: event.key reflects the logical key, event.code the physical one.
      const event = createKeyboardEvent('ф', {
        ctrlKey: true,
        code: 'KeyA',
      })
      expect(matchesKeyboardEvent(event, 'Control+A', 'windows')).toBe(true)
    })

    it('should match a non-ASCII hotkey string case-insensitively', () => {
      const event = createKeyboardEvent('ф', {
        ctrlKey: true,
        code: 'KeyA',
      })
      expect(
        matchesKeyboardEvent(event, 'Control+ф' as HotkeyChord, 'windows'),
      ).toBe(true)
      expect(
        matchesKeyboardEvent(event, 'Control+Ф' as HotkeyChord, 'windows'),
      ).toBe(true)
    })

    it('should fall back to event.code for macOS Option+letter producing non-ASCII letters (Alt+A → å)', () => {
      // macOS: Option+A produces 'å' in event.key, but event.code is 'KeyA'
      const event = createKeyboardEvent('å', {
        altKey: true,
        code: 'KeyA',
      })
      expect(matchesKeyboardEvent(event, 'Alt+A')).toBe(true)
    })

    it('should fall back to event.code for macOS Option+letter combinations (various chars)', () => {
      const cases: Array<[string, string, string]> = [
        ['π', 'KeyP', 'P'], // Option+P → π
        ['ø', 'KeyO', 'O'], // Option+O → ø
        ['ƒ', 'KeyF', 'F'], // Option+F → ƒ
        ['ç', 'KeyC', 'C'], // Option+C → ç
        ['ß', 'KeyS', 'S'], // Option+S → ß
        ['µ', 'KeyM', 'M'], // Option+M → µ
        ['œ', 'KeyQ', 'Q'], // Option+Q → œ
      ]

      for (const [char, code, letter] of cases) {
        const event = createKeyboardEvent(char, {
          altKey: true,
          code,
        })
        expect(
          matchesKeyboardEvent(event, `Alt+${letter}` as HotkeyChord),
        ).toBe(true)
      }
    })

    it('should fall back to event.code for macOS Option+Shift+letter combinations', () => {
      const cases: Array<[string, string, string]> = [
        ['Á', 'KeyY', 'Y'], // Option+Shift+Y → Á
        ['Ç', 'KeyC', 'C'], // Option+Shift+C → Ç
        ['Å', 'KeyA', 'A'], // Option+Shift+A → Å
        ['Ø', 'KeyO', 'O'], // Option+Shift+O → Ø
        ['Œ', 'KeyQ', 'Q'], // Option+Shift+Q → Œ
      ]

      for (const [char, code, letter] of cases) {
        const event = createKeyboardEvent(char, {
          altKey: true,
          shiftKey: true,
          code,
        })
        expect(
          matchesKeyboardEvent(event, `Alt+Shift+${letter}` as HotkeyChord),
        ).toBe(true)
      }
    })

    it('should fall back for non-Latin letters without Alt', () => {
      const event = createKeyboardEvent('ф', {
        code: 'KeyA',
      })
      expect(matchesKeyboardEvent(event, 'A')).toBe(true)
    })

    it('should preserve native Latin logical letters', () => {
      const event = createKeyboardEvent('ø', { code: 'Semicolon' })
      expect(matchesKeyboardEvent(event, 'ø' as HotkeyChord)).toBe(true)
      expect(matchesKeyboardEvent(event, ';')).toBe(false)
    })

    it('should match punctuation positions on non-Latin layouts', () => {
      const event = createKeyboardEvent('ж', {
        ctrlKey: true,
        code: 'Semicolon',
      })
      expect(matchesKeyboardEvent(event, 'Control+;')).toBe(true)
    })

    it.each([
      ['Greek', 'α', 'KeyA', 'Control+A'],
      ['Georgian', 'ა', 'KeyA', 'Control+A'],
      ['Hangul Jamo', 'ㅁ', 'KeyA', 'Control+A'],
      ['Arabic-Indic digit', '١', 'Digit1', 'Control+1'],
    ])('uses the physical fallback for %s output', (_, key, code, hotkey) => {
      const event = createKeyboardEvent(key, { ctrlKey: true, code })
      expect(
        matchesKeyboardEvent(event, hotkey as HotkeyChord, 'windows'),
      ).toBe(true)
    })
  })

  describe('layout-produced glyphs and physical keys', () => {
    it('treats Shift as implicit when it produces a non-letter glyph', () => {
      expect(
        matchesKeyboardEvent(
          createKeyboardEvent('?', {
            metaKey: true,
            shiftKey: true,
            code: 'Comma',
          }),
          'Mod+?',
          'mac',
        ),
      ).toBe(true)
      expect(
        matchesKeyboardEvent(
          createKeyboardEvent('+', { metaKey: true, code: 'BracketRight' }),
          'Mod++',
          'mac',
        ),
      ).toBe(true)
    })

    it('supports exact physical registrations and numpad distinctions', () => {
      const event = createKeyboardEvent('+', {
        ctrlKey: true,
        code: 'NumpadAdd',
      })
      expect(
        matchesKeyboardEvent(event, {
          code: 'NumpadAdd',
          ctrl: true,
          shift: false,
          alt: false,
          meta: false,
          modifiers: ['Control'],
        }),
      ).toBe(true)
      expect(matchesKeyboardEvent(event, 'Control++')).toBe(true)
    })

    it('ignores printable hotkeys during composition', () => {
      const event = createKeyboardEvent('/', {
        code: 'Slash',
        isComposing: true,
      })
      expect(matchesKeyboardEvent(event, '/')).toBe(false)
    })

    it('ignores named keys and Mod chords during composition', () => {
      for (const hotkey of ['Enter', 'Escape', 'ArrowDown', 'Tab'] as const) {
        const event = createKeyboardEvent(hotkey, { isComposing: true })
        expect(matchesKeyboardEvent(event, hotkey)).toBe(false)
      }
      const modEnter = createKeyboardEvent('Enter', {
        metaKey: true,
        isComposing: true,
      })
      expect(matchesKeyboardEvent(modEnter, 'Mod+Enter', 'mac')).toBe(false)
    })

    it("treats keyCode 229 as composition, as in Safari's commit Enter", () => {
      const event = {
        ...createKeyboardEvent('Enter', { code: 'Enter' }),
        keyCode: 229,
      } as KeyboardEvent
      expect(matchesKeyboardEvent(event, 'Enter')).toBe(false)
      expect(
        matchesKeyboardEvent(
          createKeyboardEvent('Enter', { code: 'Enter' }),
          'Enter',
        ),
      ).toBe(true)
    })

    it('compares letters without case but keeps accents', () => {
      const press = (key: string) => createKeyboardEvent(key, { code: '' })
      expect(matchesKeyboardEvent(press('s'), 'S')).toBe(true)
      expect(matchesKeyboardEvent(press('é'), 'É' as HotkeyChord)).toBe(true)
      expect(matchesKeyboardEvent(press('e'), 'É' as HotkeyChord)).toBe(false)
      expect(matchesKeyboardEvent(press('ß'), 'SS' as HotkeyChord)).toBe(false)
    })

    it('does not interpret AltGraph character entry as Control+Alt', () => {
      const event = createKeyboardEvent('@', {
        ctrlKey: true,
        altKey: true,
        code: 'KeyQ',
        altGraph: true,
      })
      expect(matchesKeyboardEvent(event, 'Control+Alt+Q', 'windows')).toBe(
        false,
      )
      expect(matchesKeyboardEvent(event, '@' as HotkeyChord, 'windows')).toBe(
        true,
      )
    })
  })

  describe('AltGraph character entry', () => {
    // Current Chrome and Firefox clear Control/Alt and report only AltGraph.
    // Keep the Control+Alt shape for older browsers and synthetic events.
    const altGraphEvents = [
      ['Control+Alt flags', 'windows', { ctrlKey: true, altKey: true }],
      ['AltGraph only (Windows)', 'windows', {}],
      ['AltGraph only (Linux)', 'linux', {}],
    ] as const

    describe.each(altGraphEvents)('%s', (_, platform, flags) => {
      const altGr = (
        key: string,
        code: string,
        options: { shiftKey?: boolean } = {},
      ) =>
        createKeyboardEvent(key, { ...flags, ...options, code, altGraph: true })

      it.each([
        ['µ', 'KeyM', 'M'],
        ['ć', 'KeyC', 'C'],
        ['ł', 'KeyL', 'L'],
        ['@', 'KeyQ', 'Q'],
        ['€', 'KeyE', 'E'],
        ['[', 'Digit8', '8'],
        ['ф', 'KeyA', 'A'],
        [' ', 'Space', 'Space'],
        ['Dead', 'KeyE', 'E'],
      ])(
        'does not fall back to the physical key for %s',
        (key, code, hotkey) => {
          expect(
            matchesKeyboardEvent(
              altGr(key, code),
              hotkey as HotkeyChord,
              platform,
            ),
          ).toBe(false)
        },
      )

      it.each([
        ['µ', 'KeyM', '[KeyM]'],
        ['@', 'KeyQ', '[KeyQ]'],
        ['[', 'Digit8', '[Digit8]'],
        [' ', 'Space', '[Space]'],
      ])('does not match physical binding for %s', (key, code, hotkey) => {
        expect(
          matchesKeyboardEvent(
            altGr(key, code),
            hotkey as HotkeyChord,
            platform,
          ),
        ).toBe(false)
      })

      it('does not fall back for Shift+AltGraph characters', () => {
        const event = altGr('º', 'KeyM', { shiftKey: true })
        expect(matchesKeyboardEvent(event, 'Shift+M', platform)).toBe(false)
        expect(matchesKeyboardEvent(event, 'Shift+[KeyM]', platform)).toBe(
          false,
        )
      })

      it.each([
        ['@', 'KeyQ'],
        ['€', 'KeyE'],
        ['µ', 'KeyM'],
        ['[', 'Digit8'],
        ['}', 'Digit0'],
        ['\\', 'Minus'],
      ])('still matches the produced character %s', (key, code) => {
        expect(
          matchesKeyboardEvent(altGr(key, code), key as HotkeyChord, platform),
        ).toBe(true)
      })

      it('does not match Control+Alt hotkeys', () => {
        const event = altGr('µ', 'KeyM')
        expect(matchesKeyboardEvent(event, 'Control+Alt+M', platform)).toBe(
          false,
        )
        expect(
          matchesKeyboardEvent(event, 'Control+Alt+[KeyM]', platform),
        ).toBe(false)
      })
    })

    it('keeps physical fallbacks for non-Latin layouts without AltGraph', () => {
      expect(
        matchesKeyboardEvent(createKeyboardEvent('ф', { code: 'KeyA' }), 'A'),
      ).toBe(true)
      expect(
        matchesKeyboardEvent(
          createKeyboardEvent('ф', { code: 'KeyA' }),
          '[KeyA]',
        ),
      ).toBe(true)
    })

    it('keeps physical bindings for Control+Alt without AltGraph', () => {
      const event = createKeyboardEvent('m', {
        ctrlKey: true,
        altKey: true,
        code: 'KeyM',
      })
      expect(matchesKeyboardEvent(event, 'Control+Alt+[KeyM]')).toBe(true)
      expect(matchesKeyboardEvent(event, '[KeyM]')).toBe(false)
    })

    describe('Control+Alt without AltGraph', () => {
      // Windows treats Left Ctrl + Left Alt as AltGr. A browser that does not
      // report AltGraph for it sends a plain Control+Alt event.
      const controlAlt = (
        key: string,
        code: string,
        options: { shiftKey?: boolean } = {},
      ) =>
        createKeyboardEvent(key, {
          ctrlKey: true,
          altKey: true,
          code,
          ...options,
        })

      it('does not fall back for a Latin letter typed on a letter key on Windows', () => {
        expect(
          matchesKeyboardEvent(
            controlAlt('ą', 'KeyA'),
            'Control+Alt+A',
            'windows',
          ),
        ).toBe(false)
        expect(
          matchesKeyboardEvent(
            controlAlt('Ą', 'KeyA', { shiftKey: true }),
            'Control+Alt+Shift+A',
            'windows',
          ),
        ).toBe(false)
        expect(
          matchesKeyboardEvent(
            controlAlt('ł', 'KeyL'),
            'Control+Alt+L',
            'windows',
          ),
        ).toBe(false)
      })

      it('still matches physical bindings on Windows', () => {
        expect(
          matchesKeyboardEvent(
            controlAlt('ą', 'KeyA'),
            'Control+Alt+[KeyA]',
            'windows',
          ),
        ).toBe(true)
      })

      it('keeps falling back for non-Latin layouts on Windows', () => {
        expect(
          matchesKeyboardEvent(
            controlAlt('ф', 'KeyA'),
            'Control+Alt+A',
            'windows',
          ),
        ).toBe(true)
      })

      it('keeps matching ASCII letters on Windows', () => {
        expect(
          matchesKeyboardEvent(
            controlAlt('a', 'KeyA'),
            'Control+Alt+A',
            'windows',
          ),
        ).toBe(true)
      })

      it('keeps falling back for Latin letters on punctuation keys on Windows', () => {
        // German types ü on the US [ position; Ctrl+Alt+ü types nothing new
        expect(
          matchesKeyboardEvent(
            controlAlt('ü', 'BracketLeft'),
            'Control+Alt+[',
            'windows',
          ),
        ).toBe(true)
      })

      it('keeps falling back on the digit row on Windows', () => {
        // Danish Ctrl+Alt+2 types @, and AZERTY Ctrl+Alt+1 types &. Telling
        // them apart needs real Windows event shapes, so the row still falls back.
        expect(
          matchesKeyboardEvent(
            controlAlt('@', 'Digit2'),
            'Control+Alt+2',
            'windows',
          ),
        ).toBe(true)
        expect(
          matchesKeyboardEvent(
            controlAlt('&', 'Digit1'),
            'Control+Alt+1',
            'windows',
          ),
        ).toBe(true)
      })

      it('keeps the Alt fallback for Latin letters on Windows without Control', () => {
        expect(
          matchesKeyboardEvent(
            createKeyboardEvent('ı', { altKey: true, code: 'KeyI' }),
            'Alt+I',
            'windows',
          ),
        ).toBe(true)
      })

      it.each(['mac', 'linux'] as const)(
        'keeps the Latin letter fallback on %s',
        (platform) => {
          expect(
            matchesKeyboardEvent(
              controlAlt('ą', 'KeyA'),
              'Control+Alt+A',
              platform,
            ),
          ).toBe(true)
        },
      )
    })

    it('ignores the AltGraph state macOS reports for Option', () => {
      const event = createKeyboardEvent('µ', {
        altKey: true,
        code: 'KeyM',
        altGraph: true,
      })
      expect(matchesKeyboardEvent(event, 'Alt+M', 'mac')).toBe(true)
      expect(matchesKeyboardEvent(event, 'Alt+[KeyM]', 'mac')).toBe(true)
    })
  })

  describe('dead key fallback (macOS Option+letter)', () => {
    it('should match Alt+E when event.key is Dead (macOS dead key for accent)', () => {
      const event = createKeyboardEvent('Dead', {
        altKey: true,
        code: 'KeyE',
      })
      expect(matchesKeyboardEvent(event, 'Alt+E')).toBe(true)
    })

    it('should match Alt+I when event.key is Dead', () => {
      const event = createKeyboardEvent('Dead', {
        altKey: true,
        code: 'KeyI',
      })
      expect(matchesKeyboardEvent(event, 'Alt+I')).toBe(true)
    })

    it('should match Alt+U when event.key is Dead', () => {
      const event = createKeyboardEvent('Dead', {
        altKey: true,
        code: 'KeyU',
      })
      expect(matchesKeyboardEvent(event, 'Alt+U')).toBe(true)
    })

    it('should match Alt+N when event.key is Dead', () => {
      const event = createKeyboardEvent('Dead', {
        altKey: true,
        code: 'KeyN',
      })
      expect(matchesKeyboardEvent(event, 'Alt+N')).toBe(true)
    })

    it('should match Mod+Alt with dead key on Mac', () => {
      const event = createKeyboardEvent('Dead', {
        altKey: true,
        metaKey: true,
        code: 'KeyE',
      })
      expect(matchesKeyboardEvent(event, 'Mod+Alt+E', 'mac')).toBe(true)
    })

    it('should not match dead key when code does not match hotkey', () => {
      const event = createKeyboardEvent('Dead', {
        altKey: true,
        code: 'KeyE',
      })
      expect(matchesKeyboardEvent(event, 'Alt+T')).toBe(false)
    })

    it('should not match dead key when modifiers do not match', () => {
      const event = createKeyboardEvent('Dead', {
        altKey: true,
        code: 'KeyE',
      })
      expect(matchesKeyboardEvent(event, 'Control+E')).toBe(false)
    })

    it('should not match dead key when event.code is missing', () => {
      const event = createKeyboardEvent('Dead', {
        altKey: true,
        code: undefined,
      })
      expect(matchesKeyboardEvent(event, 'Alt+E')).toBe(false)
    })

    it('should not match dead key when event.code has invalid format', () => {
      const event = createKeyboardEvent('Dead', {
        altKey: true,
        code: 'InvalidCode',
      })
      expect(matchesKeyboardEvent(event, 'Alt+E')).toBe(false)
    })

    it('should handle dead key with digit code fallback', () => {
      const event = createKeyboardEvent('Dead', {
        altKey: true,
        code: 'Digit4',
      })
      expect(matchesKeyboardEvent(event, 'Alt+4')).toBe(true)
    })
  })

  describe('event.code fallback for digit keys', () => {
    it('should fallback to event.code when event.key produces special character (Shift+4 -> $)', () => {
      // Simulate Shift+4 where event.key is '$' but event.code is 'Digit4'
      const event = createKeyboardEvent('$', {
        shiftKey: true,
        code: 'Digit4',
      })
      expect(matchesKeyboardEvent(event, 'Shift+4')).toBe(true)
    })

    it('should still match normally when event.key matches digit', () => {
      // Normal case - event.key matches, no fallback needed
      const event = createKeyboardEvent('4', {
        ctrlKey: true,
        code: 'Digit4',
      })
      expect(matchesKeyboardEvent(event, 'Control+4')).toBe(true)
    })

    it('should handle fallback with different modifiers', () => {
      // Test with Alt modifier
      const altEvent = createKeyboardEvent('¢', {
        altKey: true,
        code: 'Digit4',
      })
      expect(matchesKeyboardEvent(altEvent, 'Alt+4')).toBe(true)

      // Test with Control+Shift modifier
      const ctrlShiftEvent = createKeyboardEvent('$', {
        ctrlKey: true,
        shiftKey: true,
        code: 'Digit4',
      })
      expect(matchesKeyboardEvent(ctrlShiftEvent, 'Control+Shift+4')).toBe(true)

      // Test with Meta modifier (macOS)
      const metaEvent = createKeyboardEvent('©', {
        metaKey: true,
        code: 'Digit4',
      })
      expect(matchesKeyboardEvent(metaEvent, 'Meta+4')).toBe(true)
    })

    it('should not match if event.code is missing or invalid', () => {
      // Missing code - should fail
      const event = createKeyboardEvent('$', {
        shiftKey: true,
        code: undefined,
      })
      expect(matchesKeyboardEvent(event, 'Shift+4')).toBe(false)

      // Invalid code format - should fail
      const invalidCodeEvent = createKeyboardEvent('$', {
        shiftKey: true,
        code: 'InvalidCode',
      })
      expect(matchesKeyboardEvent(invalidCodeEvent, 'Shift+4')).toBe(false)
    })

    it('should match all digits 0-9', () => {
      for (let i = 0; i <= 9; i++) {
        const event = createKeyboardEvent('!', {
          shiftKey: true,
          code: `Digit${i}`,
        })
        expect(matchesKeyboardEvent(event, `Shift+${i}` as HotkeyChord)).toBe(
          true,
        )
      }
    })

    it('should match a digit key directly without fallback', () => {
      const event = createKeyboardEvent('4', { code: 'Digit4' })
      expect(matchesKeyboardEvent(event, '4')).toBe(true)
    })

    describe('zoom keys with Control or Command', () => {
      const platforms = ['linux', 'windows', 'mac'] as const
      const mod = (platform: HotkeyPlatform) =>
        platform === 'mac' ? { metaKey: true } : { ctrlKey: true }

      it.each(platforms)(
        'AZERTY Mod+- (zoom out) does not fire Mod+6 on %s',
        (platform) => {
          const event = createKeyboardEvent('-', {
            ...mod(platform),
            code: 'Digit6',
          })
          expect(matchesKeyboardEvent(event, 'Mod+6', platform)).toBe(false)
        },
      )

      it.each(platforms)(
        'Czech Mod++ (zoom in) does not fire Mod+1 on %s',
        (platform) => {
          const event = createKeyboardEvent('+', {
            ...mod(platform),
            code: 'Digit1',
          })
          expect(matchesKeyboardEvent(event, 'Mod+1', platform)).toBe(false)
        },
      )

      it('Programmer Dvorak Control+= does not fire Control+6', () => {
        const event = createKeyboardEvent('=', {
          ctrlKey: true,
          code: 'Digit6',
        })
        expect(matchesKeyboardEvent(event, 'Control+6', 'linux')).toBe(false)
      })

      it('still matches the zoom key by its character', () => {
        const event = createKeyboardEvent('-', {
          ctrlKey: true,
          code: 'Digit6',
        })
        expect(matchesKeyboardEvent(event, 'Control+-', 'linux')).toBe(true)
        expect(matchesKeyboardEvent(event, 'Control+[Digit6]', 'linux')).toBe(
          true,
        )
      })

      it('keeps the fallback without Control or Command', () => {
        const event = createKeyboardEvent('-', { code: 'Digit6' })
        expect(matchesKeyboardEvent(event, '6', 'linux')).toBe(true)
      })

      it.each(platforms)(
        'AZERTY Mod+Shift+6 still fires Mod+6 on %s',
        (platform) => {
          const event = createKeyboardEvent('6', {
            ...mod(platform),
            shiftKey: true,
            code: 'Digit6',
          })
          expect(matchesKeyboardEvent(event, 'Mod+6', platform)).toBe(true)
        },
      )

      // German, Nordic, Spanish, and Italian layouts type = with Shift+0, and
      // Swiss German types + with Shift+1. Those presses aren't zoom.
      it.each(platforms)(
        'German Mod+Shift+0 (=) still fires Mod+Shift+0 on %s',
        (platform) => {
          const event = createKeyboardEvent('=', {
            ...mod(platform),
            shiftKey: true,
            code: 'Digit0',
          })
          expect(matchesKeyboardEvent(event, 'Mod+Shift+0', platform)).toBe(
            true,
          )
        },
      )

      it('Swiss German Control+Shift+1 (+) still fires Control+Shift+1', () => {
        const event = createKeyboardEvent('+', {
          ctrlKey: true,
          shiftKey: true,
          code: 'Digit1',
        })
        expect(matchesKeyboardEvent(event, 'Control+Shift+1', 'windows')).toBe(
          true,
        )
      })

      it.each([
        ['Meta on Linux', 'linux', { metaKey: true }, 'Meta+6'],
        ['Control on macOS', 'mac', { ctrlKey: true }, 'Control+6'],
        [
          'Control and Meta',
          'linux',
          { ctrlKey: true, metaKey: true },
          'Control+Meta+6',
        ],
      ] as const)(
        'keeps the fallback for %s, which is not zoom',
        (_, platform, modifiers, hotkey) => {
          const event = createKeyboardEvent('-', {
            ...modifiers,
            code: 'Digit6',
          })
          expect(matchesKeyboardEvent(event, hotkey, platform)).toBe(true)
        },
      )

      it('keeps Control+Alt (AltGr on Windows) on the digit row', () => {
        const event = createKeyboardEvent('-', {
          ctrlKey: true,
          altKey: true,
          code: 'Digit6',
        })
        expect(matchesKeyboardEvent(event, 'Control+Alt+6', 'windows')).toBe(
          true,
        )
      })
    })

    // macOS Spanish Option+Shift+6 types a space
    it('falls back for a space typed on the digit row', () => {
      const event = createKeyboardEvent(' ', {
        altKey: true,
        shiftKey: true,
        code: 'Digit6',
      })
      expect(matchesKeyboardEvent(event, 'Alt+Shift+6', 'mac')).toBe(true)
      expect(matchesKeyboardEvent(event, 'Alt+Shift+Space', 'mac')).toBe(true)
    })
  })

  describe('Unicode normalization edge cases', () => {
    it('should match ß key despite toUpperCase expanding to multi-char', () => {
      const event = createKeyboardEvent('ß', { code: 'KeyS' })
      expect(matchesKeyboardEvent(event, 'ß' as HotkeyChord)).toBe(true)
    })

    it('should match ß with Alt+S via code fallback', () => {
      const event = createKeyboardEvent('ß', {
        altKey: true,
        code: 'KeyS',
      })
      expect(matchesKeyboardEvent(event, 'Alt+S')).toBe(true)
    })

    it('matches ß and capital ẞ as one letter in either case', () => {
      const capital = createKeyboardEvent('ẞ', { code: 'Minus' })
      expect(matchesKeyboardEvent(capital, 'ß' as HotkeyChord)).toBe(true)
      const small = createKeyboardEvent('ß', { code: 'Minus' })
      expect(matchesKeyboardEvent(small, 'ẞ' as HotkeyChord)).toBe(true)
    })

    it('matches Greek final sigma as sigma', () => {
      const final = createKeyboardEvent('ς', { code: 'KeyW' })
      expect(matchesKeyboardEvent(final, 'σ' as HotkeyChord)).toBe(true)
      expect(matchesKeyboardEvent(final, 'Σ' as HotkeyChord)).toBe(true)
    })

    // Spanish types º on the Backquote key, and macOS Option+0 types it
    it('does not fire O or A on the ordinal indicators º and ª', () => {
      const spanish = createKeyboardEvent('º', { code: 'Backquote' })
      expect(matchesKeyboardEvent(spanish, 'O', 'windows')).toBe(false)
      expect(matchesKeyboardEvent(spanish, 'º' as HotkeyChord, 'windows')).toBe(
        true,
      )
      const option0 = createKeyboardEvent('º', {
        code: 'Digit0',
        altKey: true,
      })
      expect(matchesKeyboardEvent(option0, 'Alt+O', 'mac')).toBe(false)
      expect(matchesKeyboardEvent(option0, 'Alt+0', 'mac')).toBe(true)
      // German AltGr+Shift+F on Linux
      const ordinalA = createKeyboardEvent('ª', {
        code: 'KeyF',
        shiftKey: true,
        altGraph: true,
      })
      expect(matchesKeyboardEvent(ordinalA, 'Shift+A', 'linux')).toBe(false)
      expect(
        matchesKeyboardEvent(ordinalA, 'Shift+ª' as HotkeyChord, 'linux'),
      ).toBe(true)
    })

    // Neo types ℓ on a layer of its own
    it('does not fire L on the script small ℓ', () => {
      const event = createKeyboardEvent('ℓ', { code: 'KeyK', altGraph: true })
      expect(matchesKeyboardEvent(event, 'L', 'linux')).toBe(false)
    })

    // Greek AltGr+N types U+0374, which NFC turns into U+02B9
    it('matches a binding written with a character that NFC changes', () => {
      const event = createKeyboardEvent('ʹ', {
        code: 'KeyN',
        altGraph: true,
      })
      expect(matchesKeyboardEvent(event, 'ʹ' as HotkeyChord, 'linux')).toBe(
        true,
      )
    })
  })

  describe('macOS Cmd+Option combinations', () => {
    it('should fall back to event.code for macOS Cmd+Option+letter producing non-ASCII', () => {
      const event = createKeyboardEvent('å', {
        altKey: true,
        metaKey: true,
        code: 'KeyA',
      })
      expect(matchesKeyboardEvent(event, 'Mod+Alt+A', 'mac')).toBe(true)
    })

    it('should fall back to event.code for Ctrl+Alt+letter producing non-ASCII', () => {
      const event = createKeyboardEvent('å', {
        altKey: true,
        ctrlKey: true,
        code: 'KeyA',
      })
      expect(matchesKeyboardEvent(event, 'Control+Alt+A', 'mac')).toBe(true)
    })
  })

  // Event shapes are from Apple's layout tables. `keyCode` follows the browser
  // sources: the layout's unmodified letter, unless Option typed a character
  // that Chromium and WebKit give a key code of its own, such as `~`.
  describe('macOS Option follows the letter on the keycap', () => {
    type Modifiers = Parameters<typeof createKeyboardEvent>[1]
    const option = (
      key: string,
      code: string,
      keyCode: number,
      modifiers: Modifiers = {},
    ) => createKeyboardEvent(key, { altKey: true, ...modifiers, code, keyCode })
    const fires = (
      event: KeyboardEvent,
      hotkey: HotkeyChord,
      platform: HotkeyPlatform = 'mac',
    ) => matchesKeyboardEvent(event, hotkey, platform)

    it.each([
      ['French Option+A', 'æ', 'KeyQ', 65, 'Alt+A', 'Alt+Q'],
      ['Dvorak Option+O', 'ø', 'KeyS', 79, 'Alt+O', 'Alt+S'],
      ['German Option+Z', 'Ω', 'KeyY', 90, 'Alt+Z', 'Alt+Y'],
      ['Dvorak Option+E, a dead key', 'Dead', 'KeyD', 69, 'Alt+E', 'Alt+D'],
    ] as const)(
      '%s fires the keycap letter, not the US position',
      (_, key, code, keyCode, keycap, position) => {
        expect(fires(option(key, code, keyCode), keycap)).toBe(true)
        expect(fires(option(key, code, keyCode), position)).toBe(false)
      },
    )

    it('fires a letter that sits on a US punctuation position', () => {
      // Dvorak has S where the US layout has `;`
      expect(fires(option('ß', 'Semicolon', 83), 'Alt+S')).toBe(true)
      expect(fires(option('ß', 'Semicolon', 83), 'Alt+;')).toBe(false)
    })

    it('fires the letter when Option types an ASCII symbol', () => {
      // German Option+L types `@`
      expect(fires(option('@', 'KeyL', 76), 'Alt+L')).toBe(true)
      expect(fires(option('@', 'KeyL', 76), 'Alt+@')).toBe(true)
    })

    it('follows the keycap with Shift and Command held', () => {
      const shift = option('Æ', 'KeyQ', 65, { shiftKey: true })
      expect(fires(shift, 'Alt+Shift+A')).toBe(true)
      expect(fires(shift, 'Alt+Shift+Q')).toBe(false)
      const command = option('æ', 'KeyQ', 65, { metaKey: true })
      expect(fires(command, 'Mod+Alt+A')).toBe(true)
      expect(fires(command, 'Mod+Alt+Q')).toBe(false)
    })

    it('fires the letter when Command turns a dead key into an ASCII symbol', () => {
      // US Cmd+Option+N reports `~` and Cmd+Option+I reports `^`. Chromium
      // and WebKit derive keyCode from that character, so it names no letter.
      const n = option('~', 'KeyN', 192, { metaKey: true })
      expect(fires(n, 'Mod+Alt+N')).toBe(true)
      const i = option('^', 'KeyI', 54, { metaKey: true })
      expect(fires(i, 'Mod+Alt+I')).toBe(true)
      // Firefox derives keyCode from the unmodified letter
      expect(
        fires(option('~', 'KeyN', 78, { metaKey: true }), 'Mod+Alt+N'),
      ).toBe(true)
    })

    it('keeps the key position when keyCode names no letter', () => {
      // No keyCode, as in most synthetic events
      expect(fires(option('æ', 'KeyQ', 0), 'Alt+Q')).toBe(true)
      expect(fires(option('æ', 'KeyQ', 0), 'Alt+A')).toBe(false)
      // Option+- types an en dash
      expect(fires(option('–', 'Minus', 189), 'Alt+-')).toBe(true)
      // A digit-row key is never a letter
      expect(fires(option('¡', 'Digit1', 49), 'Alt+1')).toBe(true)
    })

    it.each([
      ['below A', 64],
      ['above Z', 91],
      ['a numpad digit', 97],
      ['a function key', 112],
    ] as const)('ignores a keyCode that is %s', (_, keyCode) => {
      const event = option('æ', 'KeyQ', keyCode)
      expect(fires(event, 'Alt+Q')).toBe(true)
      expect(fires(event, 'Alt+A')).toBe(false)
      expect(fires(event, 'Alt+@' as HotkeyChord)).toBe(false)
    })

    it('replaces only a character, never a named or unidentified key', () => {
      // No browser is known to send these with a letter keyCode
      for (const [key, code] of [
        ['End', 'Numpad1'],
        ['Enter', 'Enter'],
        ['Unidentified', 'KeyQ'],
        ['', 'KeyQ'],
      ] as const) {
        const event = option(key, code, 65)
        expect(fires(event, 'Alt+A'), key).toBe(false)
        expect(fires(event, 'Alt+Q'), key).toBe(false)
      }
      expect(fires(option('End', 'Numpad1', 65), 'Alt+End')).toBe(true)
    })

    it('falls back for an ASCII symbol only on a letter position', () => {
      // `~` typed with Option on the US `;` position names no shortcut there
      const event = option('~', 'Semicolon', 192)
      expect(fires(event, 'Alt+;')).toBe(false)
      expect(fires(event, 'Alt+~' as HotkeyChord)).toBe(true)
    })

    it('never replaces an ASCII letter the key typed', () => {
      const event = option('q', 'KeyQ', 65)
      expect(fires(event, 'Alt+Q')).toBe(true)
      expect(fires(event, 'Alt+A')).toBe(false)
    })

    it('leaves physical bindings on the key position', () => {
      const event = option('æ', 'KeyQ', 65)
      expect(fires(event, 'Alt+[KeyQ]')).toBe(true)
      expect(fires(event, 'Alt+[KeyA]')).toBe(false)
    })

    it('takes the letter from keyCode only with Option held', () => {
      // Russian Cmd+ф, with a keyCode that disagrees with the position
      const event = createKeyboardEvent('ф', {
        metaKey: true,
        code: 'KeyA',
        keyCode: 81,
      })
      expect(fires(event, 'Mod+A')).toBe(true)
      expect(fires(event, 'Mod+Q')).toBe(false)
    })

    it.each(['windows', 'linux'] as const)(
      'keeps the key position on %s',
      (platform) => {
        const event = option('æ', 'KeyQ', 65)
        expect(fires(event, 'Alt+Q', platform)).toBe(true)
        expect(fires(event, 'Alt+A', platform)).toBe(false)
        expect(fires(option('@', 'KeyL', 76), 'Alt+L', platform)).toBe(false)
      },
    )

    it('fires only the keycap registration when both letters are registered', () => {
      const manager = HotkeyManager.getInstance()
      const onA = vi.fn()
      const onQ = vi.fn()
      manager.register('Alt+A', onA, { platform: 'mac' })
      manager.register('Alt+Q', onQ, { platform: 'mac' })
      const press = {
        key: 'æ',
        code: 'KeyQ',
        keyCode: 65,
        altKey: true,
        target: document,
      }
      keydown(press)
      keyup(press)
      expect(onA).toHaveBeenCalledOnce()
      expect(onQ).not.toHaveBeenCalled()
      HotkeyManager.resetInstance()
    })

    it('leaves Option typing a character in a text field alone', () => {
      // German Mac users type `@` with Option+L
      document.body.innerHTML = '<input type="text">'
      const input = document.querySelector('input')!
      input.focus()
      const onL = vi.fn()
      HotkeyManager.getInstance().register('Alt+L', onL, { platform: 'mac' })
      const event = keydown({
        key: '@',
        code: 'KeyL',
        keyCode: 76,
        altKey: true,
        target: input,
      })
      expect(onL).not.toHaveBeenCalled()
      expect(event.defaultPrevented).toBe(false)
      HotkeyManager.resetInstance()
      document.body.innerHTML = ''
    })
  })

  // With Command held, macOS reports the unshifted character for many keys.
  describe('macOS Cmd+Shift reporting the unshifted character', () => {
    type Modifiers = Parameters<typeof createKeyboardEvent>[1]
    const cmdShift = (key: string, code: string, modifiers: Modifiers = {}) =>
      createKeyboardEvent(key, {
        metaKey: true,
        shiftKey: true,
        ...modifiers,
        code,
      })

    it.each([
      ['/', 'Slash'],
      ['=', 'Equal'],
      ['-', 'Minus'],
      ['[', 'BracketLeft'],
      [']', 'BracketRight'],
      ['\\', 'Backslash'],
      [';', 'Semicolon'],
      ["'", 'Quote'],
      [',', 'Comma'],
      ['.', 'Period'],
      ['`', 'Backquote'],
    ] as const)(
      'Cmd+Shift+%s fires the binding that names Shift, and no other',
      (key, code) => {
        const event = cmdShift(key, code)
        expect(
          matchesKeyboardEvent(event, untyped(`Mod+Shift+${key}`), 'mac'),
        ).toBe(true)
        expect(matchesKeyboardEvent(event, `Mod+${key}`, 'mac')).toBe(false)
      },
    )

    it.each([
      ['/', 'Slash', '?'],
      ['=', 'Equal', '+'],
      ['-', 'Minus', '_'],
      ['[', 'BracketLeft', '{'],
      [';', 'Semicolon', ':'],
      ["'", 'Quote', '"'],
      ['`', 'Backquote', '~'],
    ] as const)(
      'Cmd+Shift+%s fires the character US Shift types there, as on Windows',
      (key, code, shifted) => {
        const event = cmdShift(key, code)
        expect(matchesKeyboardEvent(event, `Mod+${shifted}`, 'mac')).toBe(true)
        expect(
          matchesKeyboardEvent(event, untyped(`Mod+Shift+${shifted}`), 'mac'),
        ).toBe(false)
        // The exact spelling ranks first
        expect(
          matchKeyboardEvent(
            event,
            parseHotkey(`Mod+Shift+${key}`, 'mac'),
            'mac',
          ).score,
        ).toBeGreaterThan(
          matchKeyboardEvent(event, parseHotkey(`Mod+${shifted}`, 'mac'), 'mac')
            .score,
        )
      },
    )

    it('leaves `,` and `.` alone', () => {
      // Most layouts with them in the US position type `;` and `:` with
      // Shift there, and put `<` and `>` on another key
      expect(matchesKeyboardEvent(cmdShift(',', 'Comma'), 'Mod+<', 'mac')).toBe(
        false,
      )
      expect(
        matchesKeyboardEvent(cmdShift('.', 'Period'), 'Mod+>', 'mac'),
      ).toBe(false)
      expect(
        matchesKeyboardEvent(
          cmdShift(',', 'Comma'),
          untyped('Mod+Shift+,'),
          'mac',
        ),
      ).toBe(true)
    })

    it('still fires without Shift', () => {
      const event = createKeyboardEvent('/', { metaKey: true, code: 'Slash' })
      expect(matchesKeyboardEvent(event, 'Mod+/', 'mac')).toBe(true)
    })

    it('forgives Shift when Shift typed the character', () => {
      // French types `/` with Shift on the US `.` position, and `?` with
      // Shift on the US M position. macOS reports both with Command held.
      expect(
        matchesKeyboardEvent(cmdShift('/', 'Period'), 'Mod+/', 'mac'),
      ).toBe(true)
      expect(matchesKeyboardEvent(cmdShift('?', 'KeyM'), 'Mod+?', 'mac')).toBe(
        true,
      )
    })

    it('leaves the digit row alone', () => {
      // A US Mac and a French Mac, which types digits with Shift, send the
      // same event for Cmd+Shift+1.
      expect(
        matchesKeyboardEvent(cmdShift('1', 'Digit1'), 'Mod+1', 'mac'),
      ).toBe(true)
    })

    it('leaves the numpad alone', () => {
      expect(
        matchesKeyboardEvent(cmdShift('1', 'Numpad1'), 'Mod+1', 'mac'),
      ).toBe(true)
      expect(
        matchesKeyboardEvent(cmdShift('/', 'NumpadDivide'), 'Mod+/', 'mac'),
      ).toBe(true)
    })

    it('leaves a press with Option held alone', () => {
      // The character then comes from the Option layer
      const event = cmdShift('/', 'Slash', { altKey: true })
      expect(matchesKeyboardEvent(event, 'Mod+Alt+/', 'mac')).toBe(true)
    })

    it('applies only with Command held', () => {
      const control = createKeyboardEvent('/', {
        ctrlKey: true,
        shiftKey: true,
        code: 'Slash',
      })
      expect(matchesKeyboardEvent(control, 'Control+/', 'mac')).toBe(true)
      const shift = createKeyboardEvent('/', { shiftKey: true, code: 'Slash' })
      expect(matchesKeyboardEvent(shift, '/', 'mac')).toBe(true)
    })

    it.each(['windows', 'linux'] as const)(
      'keeps forgiving Shift on %s',
      (platform) => {
        const event = createKeyboardEvent('/', {
          ctrlKey: true,
          shiftKey: true,
          code: 'Slash',
        })
        expect(matchesKeyboardEvent(event, 'Mod+/', platform)).toBe(true)
        const meta = cmdShift('/', 'Slash')
        expect(matchesKeyboardEvent(meta, 'Meta+/', platform)).toBe(true)
      },
    )

    it('fires the Shift binding where the browser reports the shifted character', () => {
      const help = createKeyboardEvent('?', {
        ctrlKey: true,
        shiftKey: true,
        code: 'Slash',
      })
      expect(
        matchesKeyboardEvent(help, untyped('Mod+Shift+/'), 'windows'),
      ).toBe(true)
      const zoom = createKeyboardEvent('+', {
        ctrlKey: true,
        shiftKey: true,
        code: 'Equal',
      })
      expect(matchesKeyboardEvent(zoom, untyped('Mod+Shift+='), 'linux')).toBe(
        true,
      )
    })

    it('fires only the Shift registration when both are registered', () => {
      const manager = HotkeyManager.getInstance()
      const onComment = vi.fn()
      const onHelp = vi.fn()
      manager.register('Mod+/', onComment, { platform: 'mac' })
      manager.register(untyped('Mod+Shift+/'), onHelp, { platform: 'mac' })
      const press = {
        key: '/',
        code: 'Slash',
        metaKey: true,
        shiftKey: true,
        target: document,
      }
      keydown(press)
      keyup(press)
      expect(onHelp).toHaveBeenCalledOnce()
      expect(onComment).not.toHaveBeenCalled()
      HotkeyManager.resetInstance()
    })
  })

  describe('case-sensitive key names', () => {
    it('does not resolve key aliases', () => {
      expect(
        matchesKeyboardEvent(
          createKeyboardEvent('Escape'),
          'Esc' as HotkeyChord,
        ),
      ).toBe(false)
      expect(
        matchesKeyboardEvent(
          createKeyboardEvent('ArrowUp'),
          'Up' as HotkeyChord,
        ),
      ).toBe(false)
    })

    it('matches named keys only in their canonical spelling', () => {
      const event = createKeyboardEvent('F5')
      expect(matchesKeyboardEvent(event, 'F5')).toBe(true)
      expect(matchesKeyboardEvent(event, 'f5' as HotkeyChord)).toBe(false)
    })

    it('still matches letters in any case', () => {
      expect(matchesKeyboardEvent(createKeyboardEvent('k'), 'K')).toBe(true)
      expect(
        matchesKeyboardEvent(createKeyboardEvent('K'), 'k' as HotkeyChord),
      ).toBe(true)
    })
  })

  // On Turkish Q, the I position types ı and the US ' position types i
  // `ſ` uppercases to S, so normalizing it made it an ASCII letter
  describe('long s (ſ)', () => {
    it('keeps ſ as its own key', () => {
      expect(normalizeKeyName('ſ')).toBe('ſ')
    })

    it('does not fire ſ on the S key', () => {
      const event = createKeyboardEvent('s', { code: 'KeyS' })
      expect(matchesKeyboardEvent(event, 'ſ' as HotkeyChord, 'linux')).toBe(
        false,
      )
    })

    // German AltGr+W types ſ on Linux
    it('fires ſ typed with AltGr, and not S', () => {
      const event = createKeyboardEvent('ſ', { code: 'KeyW', altGraph: true })
      expect(matchesKeyboardEvent(event, 'ſ' as HotkeyChord, 'linux')).toBe(
        true,
      )
      expect(matchesKeyboardEvent(event, 'S', 'linux')).toBe(false)
    })
  })

  // macOS Hebrew types some letters with a point, two code points each
  describe('letters of several code points', () => {
    it('fires the position of a pointed letter, as for other non-Latin letters', () => {
      const shiftA = createKeyboardEvent('שׁ', { code: 'KeyA', shiftKey: true })
      expect(matchesKeyboardEvent(shiftA, 'Shift+A', 'mac')).toBe(true)
      const optionH = createKeyboardEvent('ײַ', { code: 'KeyH', altKey: true })
      expect(matchesKeyboardEvent(optionH, 'Alt+H', 'mac')).toBe(true)
    })

    // Shift is written, as it is for other letters
    it('still fires the pointed letter itself', () => {
      const shiftA = createKeyboardEvent('שׁ', { code: 'KeyA', shiftKey: true })
      expect(
        matchesKeyboardEvent(shiftA, 'Shift+שׁ' as HotkeyChord, 'mac'),
      ).toBe(true)
    })
  })

  describe('Turkish dotless ı and dotted İ', () => {
    const dotless = (options: Omit<KeyOptions, 'key' | 'target'> = {}) =>
      createKeyboardEvent('ı', { code: 'KeyI', ...options })
    const dotted = (options: Omit<KeyOptions, 'key' | 'target'> = {}) =>
      createKeyboardEvent('i', { code: 'Quote', ...options })

    it('fires ı only on the key that types ı', () => {
      expect(
        matchesKeyboardEvent(dotless(), 'ı' as HotkeyChord, 'windows'),
      ).toBe(true)
      expect(
        matchesKeyboardEvent(dotted(), 'ı' as HotkeyChord, 'windows'),
      ).toBe(false)
      expect(
        matchesKeyboardEvent(
          createKeyboardEvent('i'),
          'ı' as HotkeyChord,
          'windows',
        ),
      ).toBe(false)
      expect(
        matchesKeyboardEvent(
          createKeyboardEvent('I', { shiftKey: true }),
          'Shift+ı' as HotkeyChord,
          'windows',
        ),
      ).toBe(false)
    })

    it('fires I on the keys that type i and ı, as Windows VK_I does', () => {
      for (const platform of ['windows', 'mac', 'linux'] as const) {
        expect(matchesKeyboardEvent(dotless(), 'I', platform)).toBe(true)
        expect(matchesKeyboardEvent(dotted(), 'I', platform)).toBe(true)
        expect(
          matchesKeyboardEvent(
            dotless({ ctrlKey: true }),
            'Control+I',
            platform,
          ),
        ).toBe(true)
      }
      expect(
        matchesKeyboardEvent(dotless({ ctrlKey: true }), 'Mod+I', 'windows'),
      ).toBe(true)
      expect(
        matchesKeyboardEvent(dotless({ metaKey: true }), 'Mod+I', 'mac'),
      ).toBe(true)
      // Modifiers still have to match
      expect(matchesKeyboardEvent(dotless(), 'Mod+I', 'windows')).toBe(false)
      expect(
        matchesKeyboardEvent(dotless({ shiftKey: true }), 'I', 'windows'),
      ).toBe(false)
    })

    it('leaves ı typed with Alt to the key position', () => {
      // macOS Option+Shift+B types ı
      const optionShiftB = createKeyboardEvent('ı', {
        code: 'KeyB',
        altKey: true,
        shiftKey: true,
      })
      expect(matchesKeyboardEvent(optionShiftB, 'Alt+Shift+B', 'mac')).toBe(
        true,
      )
      expect(matchesKeyboardEvent(optionShiftB, 'Alt+Shift+I', 'mac')).toBe(
        false,
      )
      // With AltGr, ı is a typed character, never a shortcut for I
      const altGr = createKeyboardEvent('ı', {
        code: 'KeyI',
        altGraph: true,
      })
      expect(matchesKeyboardEvent(altGr, 'I', 'linux')).toBe(false)
      expect(matchesKeyboardEvent(altGr, 'ı' as HotkeyChord, 'linux')).toBe(
        true,
      )
    })

    it('fires İ only on the key that types İ', () => {
      const shiftDotted = dotted({ shiftKey: true })
      Object.defineProperty(shiftDotted, 'key', { value: 'İ' })
      expect(
        matchesKeyboardEvent(shiftDotted, 'Shift+İ' as HotkeyChord, 'windows'),
      ).toBe(true)
      expect(matchesKeyboardEvent(shiftDotted, 'Shift+I', 'windows')).toBe(
        false,
      )
      expect(
        matchesKeyboardEvent(dotted(), 'İ' as HotkeyChord, 'windows'),
      ).toBe(false)
      expect(
        matchesKeyboardEvent(
          createKeyboardEvent('I', { shiftKey: true }),
          'Shift+İ' as HotkeyChord,
          'windows',
        ),
      ).toBe(false)
    })

    it('keeps ı, I and İ as different hotkeys', () => {
      expect(areHotkeysEqual('ı' as HotkeyChord, 'I', 'windows')).toBe(false)
      expect(areHotkeysEqual('İ' as HotkeyChord, 'I', 'windows')).toBe(false)
      expect(
        areHotkeysEqual('ı' as HotkeyChord, 'İ' as HotkeyChord, 'windows'),
      ).toBe(false)
      expect(areHotkeysEqual('i' as HotkeyChord, 'I', 'windows')).toBe(true)
    })

    it('fires an ı registration over an I registration on the ı key', () => {
      const manager = HotkeyManager.getInstance()
      const onDotless = vi.fn()
      const onI = vi.fn()
      manager.register('I', onI, { platform: 'windows' })
      manager.register('ı' as HotkeyChord, onDotless, { platform: 'windows' })
      keydown({ key: 'ı', code: 'KeyI', target: document })
      keyup({ key: 'ı', code: 'KeyI', target: document })
      expect(onDotless).toHaveBeenCalledOnce()
      expect(onI).not.toHaveBeenCalled()
      keydown({ key: 'i', code: 'Quote', target: document })
      keyup({ key: 'i', code: 'Quote', target: document })
      expect(onI).toHaveBeenCalledOnce()
      expect(onDotless).toHaveBeenCalledOnce()
      HotkeyManager.resetInstance()
    })
  })

  describe('dead key with punctuation codes', () => {
    it('should match dead key with punctuation code via fallback', () => {
      const event = createKeyboardEvent('Dead', {
        altKey: true,
        code: 'BracketLeft',
      })
      expect(matchesKeyboardEvent(event, 'Alt+[' as HotkeyChord)).toBe(true)
    })

    // Swiss German types a dead ^ on the US = key, and French on the US [ key
    it.each([
      ['Swiss ^ does not fire =', 'Equal', '='],
      ['French ^ does not fire [', 'BracketLeft', '['],
      ['German ´ does not fire =', 'Equal', '='],
      ['Greek tonos does not fire ;', 'Semicolon', ';'],
      ['French Shift+^ (¨) does not fire Shift+[', 'BracketLeft', 'Shift+['],
    ] as const)('%s', (_, code, hotkey) => {
      const event = createKeyboardEvent('Dead', {
        code,
        shiftKey: hotkey.startsWith('Shift+'),
      })
      for (const platform of ['windows', 'linux', 'mac'] as const) {
        expect(
          matchesKeyboardEvent(event, hotkey as HotkeyChord, platform),
        ).toBe(false)
      }
    })

    // US International types dead ' and ` on their own keys
    it("fires ' and ` on US International dead keys", () => {
      const quote = createKeyboardEvent('Dead', { code: 'Quote' })
      expect(matchesKeyboardEvent(quote, "'" as HotkeyChord, 'windows')).toBe(
        true,
      )
      const grave = createKeyboardEvent('Dead', { code: 'Backquote' })
      expect(matchesKeyboardEvent(grave, '`' as HotkeyChord, 'windows')).toBe(
        true,
      )
    })

    it('keeps the position of a dead key pressed with Control', () => {
      const event = createKeyboardEvent('Dead', {
        code: 'BracketLeft',
        ctrlKey: true,
      })
      expect(matchesKeyboardEvent(event, 'Mod+[' as HotkeyChord, 'linux')).toBe(
        true,
      )
    })

    it('should not match dead key with unknown code', () => {
      const event = createKeyboardEvent('Dead', {
        altKey: true,
        code: 'UnknownCode',
      })
      expect(matchesKeyboardEvent(event, 'Alt+[' as HotkeyChord)).toBe(false)
    })
  })

  describe('event.code fallback for punctuation keys', () => {
    it('should fallback to event.code when macOS Option+minus produces en-dash', () => {
      const event = createKeyboardEvent('–', {
        altKey: true,
        code: 'Minus',
      })
      expect(matchesKeyboardEvent(event, 'Alt+-' as HotkeyChord)).toBe(true)
    })

    it('should fallback to event.code for all punctuation keys with Alt', () => {
      const cases: Array<[string, string, string]> = [
        ['–', 'Minus', '-'], // Option+- → en-dash
        ['≠', 'Equal', '='], // Option+= → ≠
        ['÷', 'Slash', '/'], // Option+/ → ÷
        ['\u201c', 'BracketLeft', '['], // Option+[ → "
        ['\u2018', 'BracketRight', ']'], // Option+] → '
        ['«', 'Backslash', '\\'], // Option+\ → «
        ['≤', 'Comma', ','], // Option+, → ≤
        ['≥', 'Period', '.'], // Option+. → ≥
        ['…', 'Semicolon', ';'], // Option+; → …
        ['`', 'Backquote', '`'], // Option+` → ` (dead key on some layouts)
      ]

      for (const [composedChar, code, expectedKey] of cases) {
        const event = createKeyboardEvent(composedChar, {
          altKey: true,
          code,
        })
        expect(
          matchesKeyboardEvent(event, `Alt+${expectedKey}` as HotkeyChord),
        ).toBe(true)
      }
    })

    it('should match punctuation keys with multiple modifiers', () => {
      // Cmd+Alt+- on macOS
      const event = createKeyboardEvent('–', {
        altKey: true,
        metaKey: true,
        code: 'Minus',
      })
      expect(
        matchesKeyboardEvent(event, 'Mod+Alt+-' as HotkeyChord, 'mac'),
      ).toBe(true)
    })

    it('should still match punctuation keys directly without fallback', () => {
      const event = createKeyboardEvent('-', { code: 'Minus' })
      expect(matchesKeyboardEvent(event, '-' as HotkeyChord)).toBe(true)
    })

    it('should not match punctuation fallback if code is missing', () => {
      const event = createKeyboardEvent('–', {
        altKey: true,
        code: undefined,
      })
      expect(matchesKeyboardEvent(event, 'Alt+-' as HotkeyChord)).toBe(false)
    })

    it('should match Ctrl+punctuation without needing fallback (non-macOS)', () => {
      const event = createKeyboardEvent('-', {
        ctrlKey: true,
        code: 'Minus',
      })
      expect(matchesKeyboardEvent(event, 'Control+-' as HotkeyChord)).toBe(true)
    })
  })

  describe('a reported character beats the key position', () => {
    const press = (
      key: string,
      code: string,
      modifiers: Parameters<typeof createKeyboardEvent>[1] = {},
    ) => createKeyboardEvent(key, { ...modifiers, code })

    it.each([
      [
        'AZERTY Cmd+= (zoom in) does not fire Mod+/',
        '=',
        'Slash',
        { metaKey: true },
        'Mod+/',
      ],
      [
        'AZERTY Cmd++ (zoom in) does not fire Mod+/',
        '+',
        'Slash',
        { metaKey: true },
        'Mod+/',
      ],
      [
        'QWERTZ Cmd+- (zoom out) does not fire Mod+/',
        '-',
        'Slash',
        { metaKey: true },
        'Mod+/',
      ],
      ['QWERTZ - does not fire /', '-', 'Slash', {}, '/'],
      ['NumLock-off Numpad1 does not fire 1', 'End', 'Numpad1', {}, '1'],
      ['NumLock-off Numpad8 does not fire 8', 'ArrowUp', 'Numpad8', {}, '8'],
      ['NumLock-off Numpad0 does not fire 0', 'Insert', 'Numpad0', {}, '0'],
      [
        'NumLock-off NumpadDecimal does not fire .',
        'Delete',
        'NumpadDecimal',
        {},
        '.',
      ],
      ['QWERTZ ß does not fire -', 'ß', 'Minus', {}, '-'],
      ['QWERTZ ü does not fire [', 'ü', 'BracketLeft', {}, '['],
      [
        'Ctrl+é on a letter key does not fire Control+E',
        'é',
        'KeyE',
        { ctrlKey: true },
        'Control+E',
      ],
      ['AZERTY ù does not fire quote', 'ù', 'Quote', {}, "'"],
      ['Norwegian ø does not fire ;', 'ø', 'Semicolon', {}, ';'],
      ['Dvorak apostrophe does not fire Q', "'", 'KeyQ', {}, 'Q'],
      [
        'Dvorak Ctrl+; does not fire Control+Z',
        ';',
        'KeyZ',
        { ctrlKey: true },
        'Control+Z',
      ],
      [
        'AZERTY Ctrl+, does not fire Control+M',
        ',',
        'KeyM',
        { ctrlKey: true },
        'Control+M',
      ],
    ] as const)('%s', (_, key, code, modifiers, hotkey) => {
      expect(
        matchesKeyboardEvent(press(key, code, modifiers), hotkey, 'mac'),
      ).toBe(false)
    })

    it.each([
      ['Russian ы fires S', 'ы', 'KeyS', {}, 'S'],
      [
        'Russian Ctrl+ж fires Control+;',
        'ж',
        'Semicolon',
        { ctrlKey: true },
        'Control+;',
      ],
      ['AZERTY & fires 1', '&', 'Digit1', {}, '1'],
      ['AZERTY é fires 2', 'é', 'Digit2', {}, '2'],
      ['AZERTY Cmd+& fires Mod+1', '&', 'Digit1', { metaKey: true }, 'Mod+1'],
      [
        'US Shift+1 (!) fires Shift+1',
        '!',
        'Digit1',
        { shiftKey: true },
        'Shift+1',
      ],
      [
        'US Shift+/ (?) fires Shift+/',
        '?',
        'Slash',
        { shiftKey: true },
        'Shift+/',
      ],
      [
        'US Shift+; (:) fires Shift+;',
        ':',
        'Semicolon',
        { shiftKey: true },
        'Shift+;',
      ],
      ['Option+- (–) fires Alt+-', '–', 'Minus', { altKey: true }, 'Alt+-'],
      ['Option+O (ø) fires Alt+O', 'ø', 'KeyO', { altKey: true }, 'Alt+O'],
      [
        'dead key fires its position',
        'Dead',
        'BracketLeft',
        { altKey: true },
        'Alt+[',
      ],
      ['NumLock-on Numpad1 fires 1', '1', 'Numpad1', {}, '1'],
      [
        'QWERTZ Cmd+ü fires Mod+[',
        'ü',
        'BracketLeft',
        { metaKey: true },
        'Mod+[',
      ],
      [
        'QWERTZ Ctrl+ö fires Control+;',
        'ö',
        'Semicolon',
        { ctrlKey: true },
        'Control+;',
      ],
    ] as const)('%s', (_, key, code, modifiers, hotkey) => {
      expect(
        matchesKeyboardEvent(
          press(key, code, modifiers),
          hotkey as HotkeyChord,
          'mac',
        ),
      ).toBe(true)
    })
  })

  // A Shift+symbol binding names the symbol US Shift types with that key, so
  // `Shift+-` is `_` and `Shift+/` is `?`, wherever the layout puts them
  describe('Shift with a symbol on other layouts', () => {
    const shifted = (key: string, code: string) =>
      createKeyboardEvent(key, { code, shiftKey: true })

    it.each([
      ['German Shift+ß (?) does not fire Shift+-', '?', 'Minus', 'Shift+-'],
      ['German Shift+- (_) does not fire Shift+/', '_', 'Slash', 'Shift+/'],
      ['AZERTY Shift+, (?) does not fire Shift+M', '?', 'KeyM', 'Shift+M'],
      ['Dvorak Shift+W (<) does not fire Shift+W', '<', 'KeyW', 'Shift+W'],
      ['Nordic Shift++ (?) does not fire Shift+-', '?', 'Minus', 'Shift+-'],
    ] as const)('%s', (_, key, code, hotkey) => {
      for (const platform of ['windows', 'linux', 'mac'] as const) {
        expect(
          matchesKeyboardEvent(shifted(key, code), untyped(hotkey), platform),
        ).toBe(false)
      }
    })

    it.each([
      ['German Shift+- (_) fires Shift+-', '_', 'Slash', 'Shift+-'],
      ['German Shift+ß (?) fires Shift+/', '?', 'Minus', 'Shift+/'],
      ['AZERTY Shift+, (?) fires Shift+/', '?', 'KeyM', 'Shift+/'],
      ['Dvorak Shift+W (<) fires Shift+,', '<', 'KeyW', 'Shift+,'],
      ['Dvorak Shift+[ ({) fires Shift+[', '{', 'Minus', 'Shift+['],
      ['US Shift+/ (?) still fires Shift+/', '?', 'Slash', 'Shift+/'],
      ['US Shift+; (:) still fires Shift+;', ':', 'Semicolon', 'Shift+;'],
      // `@` has no US punctuation key, so the position stands in
      ["UK Shift+' (@) still fires Shift+'", '@', 'Quote', "Shift+'"],
      ['Swiss Shift+2 (") still fires Shift+2', '"', 'Digit2', 'Shift+2'],
    ] as const)('%s', (_, key, code, hotkey) => {
      for (const platform of ['windows', 'linux', 'mac'] as const) {
        expect(
          matchesKeyboardEvent(
            shifted(key, code),
            hotkey as HotkeyChord,
            platform,
          ),
        ).toBe(true)
      }
    })
  })

  // Greek types `;` and Hebrew `/` on the Q key. Windows still names the key
  // VK_Q, and Chromium and Firefox on Linux report 81 for Hebrew.
  describe('letter keys that type punctuation', () => {
    const q = (key: string, keyCode: number) =>
      createKeyboardEvent(key, { code: 'KeyQ', ctrlKey: true, keyCode })

    it('fires Mod+Q when the key code names Q', () => {
      expect(matchesKeyboardEvent(q(';', 81), 'Mod+Q', 'windows')).toBe(true)
      expect(matchesKeyboardEvent(q('/', 81), 'Mod+Q', 'linux')).toBe(true)
    })

    // The key code beats the US shift pair, which would make `:` Shift+;
    it('fires Shift+Q for Greek Shift+Q typing : when the key code names Q', () => {
      const event = createKeyboardEvent(':', {
        code: 'KeyQ',
        shiftKey: true,
        keyCode: 81,
      })
      expect(matchesKeyboardEvent(event, 'Shift+Q', 'windows')).toBe(true)
      expect(matchesKeyboardEvent(event, untyped('Shift+;'), 'windows')).toBe(
        false,
      )
    })

    it('still fires the character it typed', () => {
      expect(matchesKeyboardEvent(q('/', 81), 'Mod+/', 'linux')).toBe(true)
    })

    it('fires Alt+Shift+Q for Greek Alt+Shift+Q on Windows', () => {
      const event = createKeyboardEvent(':', {
        code: 'KeyQ',
        altKey: true,
        shiftKey: true,
        keyCode: 81,
      })
      expect(matchesKeyboardEvent(event, 'Alt+Shift+Q', 'windows')).toBe(true)
    })

    // German AltGr+Q types `@` and still reports VK_Q
    it('does not fire the letter for a symbol AltGr typed', () => {
      for (const flags of [{ ctrlKey: true, altKey: true }, {}]) {
        const event = createKeyboardEvent('@', {
          ...flags,
          code: 'KeyQ',
          altGraph: true,
          keyCode: 81,
        })
        expect(matchesKeyboardEvent(event, 'Q', 'windows')).toBe(false)
      }
    })

    // Chromium on Linux reports 186 for Greek, the code of `;`
    it('does not fire Mod+Q when the key code names the character', () => {
      expect(matchesKeyboardEvent(q(';', 186), 'Mod+Q', 'linux')).toBe(false)
    })

    // AZERTY types `,` on the US M key, and Dvorak `'` on the US Q key
    it('does not fire the US letter on Latin layouts', () => {
      const azerty = createKeyboardEvent(',', {
        code: 'KeyM',
        ctrlKey: true,
        keyCode: 188,
      })
      expect(matchesKeyboardEvent(azerty, 'Mod+M', 'windows')).toBe(false)
      expect(matchesKeyboardEvent(q("'", 222), 'Mod+Q', 'windows')).toBe(false)
    })
  })

  // Persian types the zero-width non-joiner with Ctrl+Shift+2
  it('does not fire the digit for a format character typed on the digit row', () => {
    const event = createKeyboardEvent('\u200c', {
      code: 'Digit2',
      ctrlKey: true,
      shiftKey: true,
    })
    expect(matchesKeyboardEvent(event, 'Mod+Shift+2', 'windows')).toBe(false)
  })

  describe('edge cases', () => {
    it('should not guess a letter when event.key is Unidentified', () => {
      const event = createKeyboardEvent('Unidentified', { code: 'KeyA' })
      expect(matchesKeyboardEvent(event, 'A')).toBe(false)
    })

    // Chrome on Linux Wayland reports Ctrl+` as key Unidentified (#229)
    it('matches an Unidentified key by its code, except logical letters', () => {
      const backquote = {
        ...createKeyboardEvent('Unidentified', {
          code: 'Backquote',
          ctrlKey: true,
        }),
        keyCode: 192,
      } as KeyboardEvent
      expect(matchesKeyboardEvent(backquote, 'Control+`', 'linux')).toBe(true)
      expect(
        matchesKeyboardEvent(backquote, 'Control+[Backquote]', 'linux'),
      ).toBe(true)
      expect(matchesKeyboardEvent(backquote, '`', 'linux')).toBe(false)
      expect(matchesKeyboardEvent(backquote, 'Control+-', 'linux')).toBe(false)

      const space = createKeyboardEvent('Unidentified', {
        code: 'Space',
        ctrlKey: true,
      })
      expect(matchesKeyboardEvent(space, 'Control+Space', 'linux')).toBe(true)
      const digit = createKeyboardEvent('Unidentified', {
        code: 'Digit2',
        ctrlKey: true,
      })
      expect(matchesKeyboardEvent(digit, 'Control+2', 'linux')).toBe(true)

      // Layouts such as AZERTY move letters, so only physical bindings match
      const letter = createKeyboardEvent('Unidentified', {
        code: 'KeyQ',
        ctrlKey: true,
      })
      expect(matchesKeyboardEvent(letter, 'Control+Q', 'linux')).toBe(false)
      expect(matchesKeyboardEvent(letter, 'Control+[KeyQ]', 'linux')).toBe(true)

      const codeless = createKeyboardEvent('Unidentified', { code: '' })
      expect(matchesKeyboardEvent(codeless, 'A')).toBe(false)
    })

    // Firefox on Linux has reported Shift+Tab (ISO_Left_Tab) this way
    it('matches an Unidentified named key by its code', () => {
      const shiftTab = createKeyboardEvent('Unidentified', {
        code: 'Tab',
        shiftKey: true,
      })
      expect(matchesKeyboardEvent(shiftTab, 'Shift+Tab', 'linux')).toBe(true)
      expect(matchesKeyboardEvent(shiftTab, 'Tab', 'linux')).toBe(false)
      const f13 = createKeyboardEvent('Unidentified', { code: 'F13' })
      expect(matchesKeyboardEvent(f13, 'F13', 'linux')).toBe(true)
      const arrow = createKeyboardEvent('Unidentified', {
        code: 'ArrowUp',
        altKey: true,
      })
      expect(matchesKeyboardEvent(arrow, 'Alt+ArrowUp', 'linux')).toBe(true)
      // A code that names no key never matches a key name
      const intl = createKeyboardEvent('Unidentified', {
        code: 'IntlBackslash',
      })
      expect(matchesKeyboardEvent(intl, '\\' as HotkeyChord, 'linux')).toBe(
        false,
      )
    })

    // Firefox reports numpad 5 with NumLock off as key Unidentified
    it('does not match an Unidentified numpad key by its digit or operator', () => {
      const numpad5 = createKeyboardEvent('Unidentified', { code: 'Numpad5' })
      expect(matchesKeyboardEvent(numpad5, '5', 'linux')).toBe(false)
      expect(matchesKeyboardEvent(numpad5, '[Numpad5]', 'linux')).toBe(true)

      const control5 = createKeyboardEvent('Unidentified', {
        code: 'Numpad5',
        ctrlKey: true,
      })
      expect(matchesKeyboardEvent(control5, 'Control+5', 'linux')).toBe(false)
      expect(matchesKeyboardEvent(control5, 'Control+[Numpad5]', 'linux')).toBe(
        true,
      )

      const add = createKeyboardEvent('Unidentified', { code: 'NumpadAdd' })
      expect(matchesKeyboardEvent(add, '+', 'linux')).toBe(false)
      expect(matchesKeyboardEvent(add, '[NumpadAdd]', 'linux')).toBe(true)
    })

    it('ignores Unidentified keys with keyCode 229, as Android IMEs send', () => {
      const event = {
        ...createKeyboardEvent('Unidentified', { code: 'KeyA' }),
        keyCode: 229,
      } as KeyboardEvent
      expect(matchesKeyboardEvent(event, '[KeyA]')).toBe(false)
      expect(matchesKeyboardEvent(event, 'A')).toBe(false)
    })

    it('should trust event.key for ASCII letters with Alt on Windows (no fallback needed)', () => {
      const event = createKeyboardEvent('a', {
        altKey: true,
        code: 'KeyA',
      })
      expect(matchesKeyboardEvent(event, 'Alt+A', 'windows')).toBe(true)
      expect(matchesKeyboardEvent(event, 'Alt+B', 'windows')).toBe(false)
    })

    it('should not match a letter hotkey when event.key is a modifier name', () => {
      const event = createKeyboardEvent('Control', { ctrlKey: true })
      expect(matchesKeyboardEvent(event, 'Control+A')).toBe(false)
    })
  })
})

describe('areHotkeysEqual', () => {
  it('returns false without parsing steps it does not need to compare', () => {
    // A bracketed token in the key field cannot be parsed
    const unparsable = { key: '[KeyS]' } as never
    expect(areHotkeysEqual(['G', 'G'], unparsable, 'mac')).toBe(false)
    expect(areHotkeysEqual(['G', unparsable], ['X', 'G'], 'mac')).toBe(false)
    expect(() =>
      areHotkeysEqual(['G', unparsable], ['G', 'G'], 'mac'),
    ).toThrow()
  })
})

describe('createHotkeyChordHandler', () => {
  it('accepts a chord object and reports it as register does', () => {
    const callback = vi.fn()
    const handler = createHotkeyChordHandler(
      // @ts-expect-error key names are case-sensitive; this checks untyped input
      { key: 's', mod: true },
      callback,
      {
        platform: 'mac',
      },
    )
    const event = createKeyboardEvent('s', { metaKey: true })
    handler(event)
    expect(callback).toHaveBeenCalledWith(
      event,
      expect.objectContaining({ kind: 'chord', hotkey: 'Mod+S' }),
    )
  })

  it('should call callback with event and context when hotkey matches', () => {
    const callback = vi.fn()
    const handler = createHotkeyChordHandler('Mod+S', callback, {
      platform: 'mac',
    })

    const event = createKeyboardEvent('s', { metaKey: true })
    handler(event)

    expect(callback).toHaveBeenCalledWith(event, {
      kind: 'chord',
      hotkey: 'Mod+S',
      parsedChord: expect.objectContaining({
        key: 'S',
        meta: true,
      }),
    })
  })

  it('should not call callback when hotkey does not match', () => {
    const callback = vi.fn()
    const handler = createHotkeyChordHandler('Mod+S', callback, {
      platform: 'mac',
    })

    const event = createKeyboardEvent('a', { metaKey: true })
    handler(event)

    expect(callback).not.toHaveBeenCalled()
  })

  it('should preventDefault when option is set', () => {
    const callback = vi.fn()
    const handler = createHotkeyChordHandler('Mod+S', callback, {
      platform: 'mac',
      preventDefault: true,
    })

    const event = createKeyboardEvent('s', { metaKey: true })
    handler(event)

    expect(event.preventDefault).toHaveBeenCalled()
  })

  it('should stopPropagation when option is set', () => {
    const callback = vi.fn()
    const handler = createHotkeyChordHandler('Mod+S', callback, {
      platform: 'mac',
      stopPropagation: true,
    })

    const event = createKeyboardEvent('s', { metaKey: true })
    handler(event)

    expect(event.stopPropagation).toHaveBeenCalled()
  })

  it('should preventDefault and stopPropagation by default', () => {
    const callback = vi.fn()
    const handler = createHotkeyChordHandler('Mod+S', callback, {
      platform: 'mac',
    })

    const event = createKeyboardEvent('s', { metaKey: true })
    handler(event)

    expect(event.preventDefault).toHaveBeenCalled()
    expect(event.stopPropagation).toHaveBeenCalled()
  })

  it('should not preventDefault or stopPropagation when explicitly set to false', () => {
    const callback = vi.fn()
    const handler = createHotkeyChordHandler('Mod+S', callback, {
      platform: 'mac',
      preventDefault: false,
      stopPropagation: false,
    })

    const event = createKeyboardEvent('s', { metaKey: true })
    handler(event)

    expect(event.preventDefault).not.toHaveBeenCalled()
    expect(event.stopPropagation).not.toHaveBeenCalled()
  })

  it('should accept ParsedHotkeyChord and provide formatted hotkey string in context', () => {
    const callback = vi.fn()
    const parsed = {
      key: 'S',
      ctrl: false,
      shift: false,
      alt: false,
      meta: true,
      modifiers: ['Meta'] as Array<CanonicalModifier>,
    }
    const handler = createHotkeyChordHandler(parsed, callback, {
      platform: 'mac',
    })

    const event = createKeyboardEvent('s', { metaKey: true })
    handler(event)

    expect(callback).toHaveBeenCalledWith(event, {
      kind: 'chord',
      hotkey: 'Meta+S',
      parsedChord: parsed,
    })
  })
})

describe('createMultiHotkeyChordHandler', () => {
  it('should call the correct handler with event and context', () => {
    const saveHandler = vi.fn()
    const undoHandler = vi.fn()

    const handler = createMultiHotkeyChordHandler(
      {
        'Mod+S': saveHandler,
        'Mod+Z': undoHandler,
      },
      { platform: 'mac' },
    )

    const saveEvent = createKeyboardEvent('s', { metaKey: true })
    handler(saveEvent)
    expect(saveHandler).toHaveBeenCalledWith(
      saveEvent,
      expect.objectContaining({
        hotkey: 'Mod+S',
      }),
    )
    expect(undoHandler).not.toHaveBeenCalled()

    saveHandler.mockClear()

    const undoEvent = createKeyboardEvent('z', { metaKey: true })
    handler(undoEvent)
    expect(undoHandler).toHaveBeenCalledWith(
      undoEvent,
      expect.objectContaining({
        hotkey: 'Mod+Z',
      }),
    )
    expect(saveHandler).not.toHaveBeenCalled()
  })

  it('should not call any handler for non-matching events', () => {
    const saveHandler = vi.fn()
    const handler = createMultiHotkeyChordHandler(
      { 'Mod+S': saveHandler },
      { platform: 'mac' },
    )

    const event = createKeyboardEvent('a')
    handler(event)

    expect(saveHandler).not.toHaveBeenCalled()
  })

  it('should only call the first matching handler', () => {
    // This tests that we stop at the first match
    const handler1 = vi.fn()
    const handler2 = vi.fn()

    // Note: These are the same hotkey (unlikely in practice, but tests the behavior)
    const handler = createMultiHotkeyChordHandler(
      {
        'Mod+S': handler1,
        'Meta+S': handler2, // Same as Mod+S on Mac
      },
      { platform: 'mac' },
    )

    const event = createKeyboardEvent('s', { metaKey: true })
    handler(event)

    // Only first one should be called
    expect(handler1).toHaveBeenCalled()
    // Second one might or might not be called depending on iteration order
    // but the function returns after first match, so it shouldn't
  })

  it('should apply preventDefault to matching hotkeys', () => {
    const handler = createMultiHotkeyChordHandler(
      {
        'Mod+S': vi.fn(),
      },
      { platform: 'mac' },
    )

    const event = createKeyboardEvent('s', { metaKey: true })
    handler(event)

    expect(event.preventDefault).toHaveBeenCalled()
  })

  it('should skip undefined handler values without crashing', () => {
    const saveHandler = vi.fn()
    const handler = createMultiHotkeyChordHandler(
      {
        'Mod+S': saveHandler,
        'Mod+Z': undefined as unknown as () => void,
      },
      { platform: 'mac' },
    )

    const event = createKeyboardEvent('z', { metaKey: true })
    handler(event)
    expect(saveHandler).not.toHaveBeenCalled()
  })
})
