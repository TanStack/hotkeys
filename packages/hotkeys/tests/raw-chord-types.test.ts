import { expect, expectTypeOf, it } from 'vitest'
import {
  formatForAria,
  formatForDisplay,
  getHotkeyManager,
  normalizeHotkey,
} from '../src'
import type { LogicalKey, RawHotkeyChord } from '../src'

const noop = () => {}

it('accepts the keys and codes a chord string accepts', () => {
  const manager = getHotkeyManager()
  const binding = { key: 'K', mod: true } as { key: LogicalKey; mod: boolean }
  const handles = [
    manager.register({ key: 'S', mod: true }, noop),
    manager.register({ key: 'Escape' }, noop),
    manager.register({ key: '/', ctrl: true }, noop),
    manager.register({ code: 'KeyW', mod: true }, noop),
    manager.register({ code: 'NumpadAdd' }, noop),
    manager.register({ key: binding.key, mod: binding.mod }, noop),
  ]
  for (const handle of handles) handle.unregister()
})

it('rejects keys and codes a chord string rejects', () => {
  expectTypeOf<{ key: 'Esc' }>().not.toExtend<RawHotkeyChord>()
  expectTypeOf<{ key: 'Up' }>().not.toExtend<RawHotkeyChord>()
  expectTypeOf<{ key: 'escape' }>().not.toExtend<RawHotkeyChord>()
  expectTypeOf<{ key: 'Comma' }>().not.toExtend<RawHotkeyChord>()
  expectTypeOf<{ code: 'KeyFoo' }>().not.toExtend<RawHotkeyChord>()
  expectTypeOf<{ code: 'ShiftLeft' }>().not.toExtend<RawHotkeyChord>()
})

it('rejects a key or code typed only as string', () => {
  expectTypeOf<{ key: string }>().not.toExtend<RawHotkeyChord>()
  expectTypeOf<{ code: string }>().not.toExtend<RawHotkeyChord>()

  const manager = getHotkeyManager()
  const stored: string = 'S'
  // @ts-expect-error a sequence step is a chord too
  manager.register(['G', { key: stored }], noop)
  // @ts-expect-error so is a platform entry
  manager.register({ default: { key: stored } }, noop)
  // @ts-expect-error and an alternate
  manager.register({ default: 'Mod+S', alternates: [{ code: stored }] }, noop)
})

it('keeps the key of an object kept in a variable when written with satisfies or as const', () => {
  const widened = { key: 'S', mod: true }
  expectTypeOf(widened).not.toExtend<RawHotkeyChord>()
  const checked = { key: 'S', mod: true } satisfies RawHotkeyChord
  expectTypeOf(checked).toExtend<RawHotkeyChord>()
  const literal = { key: 'S', mod: true } as const
  expectTypeOf(literal).toExtend<RawHotkeyChord>()
})

it('keeps parsing and display loose about keys, not about platforms', () => {
  const heldKey: string = 'Escape'
  expect(formatForDisplay({ key: heldKey }, { platform: 'windows' })).toBe(
    'Esc',
  )
  expect(normalizeHotkey({ key: heldKey, mod: true }, 'windows')).toBe(
    'Mod+Escape',
  )
  // @ts-expect-error a chord object can't also name platforms
  normalizeHotkey({ key: 'S', default: 'Mod+K' })
  // @ts-expect-error a chord object can't also name platforms
  formatForDisplay({ key: heldKey, mac: 'Mod+K' })
})

it('displays a platform hotkey whose chord objects have any key', () => {
  const heldKey: string = 'Escape'
  const platformHotkey = {
    default: { key: heldKey },
    alternates: [{ key: heldKey, mod: true }],
  }
  expect(
    formatForDisplay(platformHotkey, {
      platform: 'windows',
      alternatesSeparator: ' or ',
    }),
  ).toContain('Esc')
  expect(formatForAria(platformHotkey, { platform: 'windows' })).toBe(
    'Escape Control+Escape',
  )
  expect(
    formatForDisplay({ default: [{ key: heldKey }, 'G'] }, { parts: true }),
  ).toHaveLength(2)
})
