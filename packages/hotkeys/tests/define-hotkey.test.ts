import { describe, expect, expectTypeOf, it } from 'vitest'
import { defineAppHotkeys, defineHotkey, formatForDisplay } from '../src'
import type { Hotkey, PlatformHotkeys, RegisterableHotkey } from '../src'

// Type checks run with `pnpm test:types`.
describe('defineHotkey', () => {
  it('returns the hotkey it was given', () => {
    const hotkey = { default: 'Mod+/', alternates: ['Mod+.'] } as const
    expect(defineHotkey(hotkey)).toBe(hotkey)
    expect(defineHotkey('Mod+S')).toBe('Mod+S')
  })

  it('keeps the literal type of the hotkey', () => {
    expectTypeOf(defineHotkey('Mod+S')).toEqualTypeOf<'Mod+S'>()
    expectTypeOf(defineHotkey(['G', 'G'])).toEqualTypeOf<readonly ['G', 'G']>()
    expectTypeOf(defineHotkey({ key: 'S', mod: true })).toEqualTypeOf<{
      readonly key: 'S'
      readonly mod: true
    }>()

    const openExplorer = defineHotkey({
      default: 'Mod+/',
      alternates: ['Mod+.', { default: null, mac: 'Mod+Shift+7' }],
    })
    expectTypeOf(openExplorer).toEqualTypeOf<{
      readonly default: 'Mod+/'
      readonly alternates: readonly [
        'Mod+.',
        { readonly default: null; readonly mac: 'Mod+Shift+7' },
      ]
    }>()
    expectTypeOf(openExplorer).toExtend<PlatformHotkeys>()
    expectTypeOf(openExplorer.default).toEqualTypeOf<'Mod+/'>()
    expect(formatForDisplay(openExplorer, { platform: 'mac' })).toBe('⌘ /')
  })

  it('accepts what useHotkey accepts', () => {
    // The type check of this function is the test.
    function check(wide: Hotkey) {
      return [
        defineHotkey('Mod+Shift+S'),
        defineHotkey('?'),
        defineHotkey('Mod+?'),
        defineHotkey(['G', 'G']),
        defineHotkey(['G', { key: 'H', shift: true }]),
        defineHotkey({ key: 'K', mod: true }),
        defineHotkey({ default: 'Mod+Y', mac: 'Mod+Shift+Z' }),
        defineHotkey({ default: null, mac: 'Mod+,' }),
        defineHotkey({ default: 'Space', alternates: ['K', 'MediaPlayPause'] }),
        defineHotkey({ default: 'Mod+K', alternates: [['G', 'S']] }),
        defineHotkey({
          default: 'Mod+Y',
          mac: 'Mod+Shift+Z',
          alternates: [{ default: 'Mod+Shift+Z', mac: null }],
        }),
        defineHotkey(wide),
      ]
    }
    expect(check).toBeTypeOf('function')
  })

  it('rejects what useHotkey rejects', () => {
    const appHotkeys = defineAppHotkeys({ save: { hotkey: 'Mod+S' } })
    // The type check of this function is the test.
    function check() {
      return [
        // @ts-expect-error write `?`, the symbol Shift types
        defineHotkey('Shift+/'),
        // @ts-expect-error write `Mod+?`
        defineHotkey('Mod+Shift+/'),
        // @ts-expect-error sequence steps follow the same rule
        defineHotkey(['G', 'Shift+/']),
        // @ts-expect-error not a modifier
        defineHotkey('Mdo+S'),
        // @ts-expect-error not a key
        defineHotkey('Mod+Foo'),
        defineHotkey({
          default: 'Mod+K',
          // @ts-expect-error a misspelled platform
          macos: 'Mod+J',
        }),
        defineHotkey({
          key: 'S',
          // @ts-expect-error a misspelled modifier
          shfit: true,
        }),
        // @ts-expect-error alternates follow the same rule
        defineHotkey({ default: 'Mod+K', alternates: ['Shift+/'] }),
        defineHotkey({
          default: 'Mod+K',
          // @ts-expect-error a misspelled platform in an alternate
          alternates: [{ default: null, macos: 'Mod+J' }],
        }),
        // @ts-expect-error a defined hotkey is never empty
        defineHotkey(null),
        // @ts-expect-error a defined hotkey is never empty
        defineHotkey(undefined),
        // @ts-expect-error declare app hotkeys with `defineAppHotkeys`
        defineHotkey(appHotkeys.save),
        // @ts-expect-error an object with the app hotkey brand is not checked
        defineHotkey({ '~appHotkey': true, default: 'Mod+K', macos: 'Foo' }),
      ]
    }
    expect(check).toBeTypeOf('function')
  })

  it('takes a hotkey type parameter in a wrapper', () => {
    // Compiles: `T` is a type parameter here, as in a wrapper of `useHotkey`.
    function wrap<T extends RegisterableHotkey>(hotkey: T): T {
      return defineHotkey(hotkey)
    }
    expect(wrap('Mod+S')).toBe('Mod+S')
  })
})
