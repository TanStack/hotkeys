import { describe, expect, expectTypeOf, it } from 'vitest'
import { defineAppHotkeys, formatForDisplay, hotkey } from '../src'
import type { Hotkey, PlatformHotkeys, RegisterableHotkey } from '../src'

// Type checks run with `pnpm test:types`.
describe('hotkey', () => {
  it('returns the hotkey it was given', () => {
    const search = { default: 'Mod+/', alternates: ['Mod+.'] } as const
    expect(hotkey(search)).toBe(search)
    expect(hotkey('Mod+S')).toBe('Mod+S')
  })

  it('keeps the literal type of the hotkey', () => {
    expectTypeOf(hotkey('Mod+S')).toEqualTypeOf<'Mod+S'>()
    expectTypeOf(hotkey(['G', 'G'])).toEqualTypeOf<readonly ['G', 'G']>()
    expectTypeOf(hotkey({ key: 'S', mod: true })).toEqualTypeOf<{
      readonly key: 'S'
      readonly mod: true
    }>()

    const openExplorer = hotkey({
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

  it('preserves a sequence with a physical key step in a platform alternate', () => {
    const sequence = ['G', { code: 'KeyH', shift: true }] as const
    const shortcut = hotkey({
      default: 'Mod+K',
      alternates: [{ default: null, linux: sequence }],
    })

    expect(shortcut.alternates[0].linux).toBe(sequence)
    expectTypeOf(shortcut.alternates[0].linux).toEqualTypeOf<
      readonly ['G', { readonly code: 'KeyH'; readonly shift: true }]
    >()
    expectTypeOf(shortcut.alternates[0].default).toEqualTypeOf<null>()
  })

  it('accepts what useHotkey accepts', () => {
    const either = 'Mod+K' as 'Mod+K' | readonly ['G', 'G']
    // The type check of this function is the test.
    function check(wide: Hotkey) {
      return [
        hotkey('Mod+Shift+S'),
        hotkey('?'),
        hotkey('Mod+?'),
        hotkey(['G', 'G']),
        hotkey(['G', { key: 'H', shift: true }]),
        hotkey({ key: 'K', mod: true }),
        hotkey({ default: 'Mod+Y', mac: 'Mod+Shift+Z' }),
        hotkey({ default: null, mac: 'Mod+,' }),
        hotkey({ default: 'Space', alternates: ['K', 'MediaPlayPause'] }),
        hotkey({ default: 'Mod+K', alternates: [['G', 'S']] }),
        hotkey({
          default: 'Mod+Y',
          mac: 'Mod+Shift+Z',
          alternates: [{ default: 'Mod+Shift+Z', mac: null }],
        }),
        hotkey(either),
        hotkey(wide),
      ]
    }
    expect(check).toBeTypeOf('function')
  })

  it('rejects what useHotkey rejects', () => {
    const appHotkeys = defineAppHotkeys({ save: { hotkey: 'Mod+S' } })
    const branded = 'Mod+K' as
      | 'Mod+K'
      | (readonly ['G', 'G'] & { readonly '~appHotkey': true })
    // The type check of this function is the test.
    function check() {
      return [
        // @ts-expect-error write `?`, the symbol Shift types
        hotkey('Shift+/'),
        // @ts-expect-error write `Mod+?`
        hotkey('Mod+Shift+/'),
        // @ts-expect-error sequence steps follow the same rule
        hotkey(['G', 'Shift+/']),
        // @ts-expect-error not a modifier
        hotkey('Mdo+S'),
        // @ts-expect-error not a key
        hotkey('Mod+Foo'),
        hotkey({
          default: 'Mod+K',
          // @ts-expect-error a misspelled platform
          macos: 'Mod+J',
        }),
        hotkey({
          key: 'S',
          // @ts-expect-error a misspelled modifier
          shfit: true,
        }),
        // @ts-expect-error alternates follow the same rule
        hotkey({ default: 'Mod+K', alternates: ['Shift+/'] }),
        hotkey({
          default: 'Mod+K',
          // @ts-expect-error a misspelled platform in an alternate
          alternates: [{ default: null, macos: 'Mod+J' }],
        }),
        // @ts-expect-error a defined hotkey is never empty
        hotkey(null),
        // @ts-expect-error a defined hotkey is never empty
        hotkey(undefined),
        // @ts-expect-error declare app hotkeys with `defineAppHotkeys`
        hotkey(appHotkeys.save),
        // @ts-expect-error an object with the app hotkey brand is not checked
        hotkey({ '~appHotkey': true, default: 'Mod+K', macos: 'Foo' }),
        // @ts-expect-error nor is a branded alternate
        hotkey({
          default: 'Mod+K',
          alternates: [
            { '~appHotkey': true, default: 'Mod+S', macos: 'Mod+J' },
          ],
        }),
        // @ts-expect-error nor a branded platform entry
        hotkey({ default: { '~appHotkey': true, key: 'S', shfit: true } }),
        hotkey(
          // @ts-expect-error nor a branded sequence
          Object.assign(['G', 'G'] as const, { '~appHotkey': true as const }),
        ),
        // @ts-expect-error nor a branded sequence in a union
        hotkey(branded),
        // @ts-expect-error nor a branded sequence step
        hotkey(['G', { '~appHotkey': true, key: 'H', shfit: true }]),
      ]
    }
    expect(check).toBeTypeOf('function')
  })

  it('takes a hotkey type parameter in a wrapper', () => {
    // Compiles: `T` is a type parameter here, as in a wrapper of `useHotkey`.
    function wrap<T extends RegisterableHotkey>(shortcut: T): T {
      return hotkey(shortcut)
    }
    expect(wrap('Mod+S')).toBe('Mod+S')
  })

  it('rejects a branded sequence in an alternate platform entry', () => {
    const sequence = Object.assign(['G', 'H'] as const, {
      '~appHotkey': true as const,
    })
    const shortcut = {
      default: 'Mod+K',
      alternates: ['/', { default: null, linux: sequence }],
    } as const

    expectTypeOf(hotkey<typeof shortcut>)
      .parameter(0)
      .toBeNever()
  })
})
