import { describe, expect, it } from 'vitest'
import { matchesKeyboardEvent } from '../src'
import { OS_HANDLED_KEYS } from './typed-keys'
import type { Hotkey, HotkeyChord } from '../src'

// Type checks run with `pnpm test:types`.
const accepted: Array<HotkeyChord> = [
  'CapsLock',
  'ScrollLock',
  'Pause',
  'Insert',
  'MediaPlayPause',
  'AudioVolumeMute',
  'BrowserBack',
  'Mod+[Pause]',
]

// The operating system or the keyboard firmware handles these keys before a
// page sees them, so the types leave them out
const rejected = [
  // @ts-expect-error Windows sends PrintScreen without a keydown, and every desktop takes it for screenshots
  'PrintScreen' satisfies HotkeyChord,
  // @ts-expect-error with modifiers too
  'Mod+PrintScreen' satisfies HotkeyChord,
  // @ts-expect-error the keyboard firmware handles Fn
  'Fn' satisfies HotkeyChord,
  // @ts-expect-error the keyboard firmware handles Fn Lock
  'FnLock' satisfies HotkeyChord,
  // @ts-expect-error a modifier key, which browsers report as Meta
  'Super' satisfies HotkeyChord,
  // @ts-expect-error a modifier key
  'Hyper' satisfies HotkeyChord,
  // @ts-expect-error the operating system handles power keys
  'Power' satisfies HotkeyChord,
  // @ts-expect-error the operating system handles power keys
  'WakeUp' satisfies HotkeyChord,
  // @ts-expect-error the operating system handles power keys
  'Standby' satisfies HotkeyChord,
  // @ts-expect-error the operating system handles the eject key
  'Eject' satisfies HotkeyChord,
  // Physical codes too
  // @ts-expect-error physical PrintScreen
  '[PrintScreen]' satisfies HotkeyChord,
  // @ts-expect-error physical Fn
  '[Fn]' satisfies HotkeyChord,
  // @ts-expect-error physical FnLock
  '[FnLock]' satisfies HotkeyChord,
  // @ts-expect-error physical Super
  '[Super]' satisfies HotkeyChord,
  // @ts-expect-error physical Hyper
  '[Hyper]' satisfies HotkeyChord,
  // @ts-expect-error physical Power
  '[Power]' satisfies HotkeyChord,
  // @ts-expect-error physical WakeUp
  '[WakeUp]' satisfies HotkeyChord,
  // @ts-expect-error physical Sleep, the key that types Standby
  '[Sleep]' satisfies HotkeyChord,
  // @ts-expect-error physical Eject
  '[Eject]' satisfies HotkeyChord,
  // @ts-expect-error sequence steps follow the same rule
  ['G', 'PrintScreen'] satisfies Hotkey,
]

// Each removed key, with the event a browser sends for it
const EVENTS = OS_HANDLED_KEYS.map((key) => ({ key, code: key }))

describe('keys the operating system handles', () => {
  it.each([...EVENTS, { key: 'Standby', code: 'Sleep' }])(
    'still match by key and by code at runtime, for saved and untyped hotkeys: $key',
    ({ key, code }) => {
      const event = new KeyboardEvent('keydown', { key, code })
      for (const hotkey of [key, `[${code}]`]) {
        expect(
          matchesKeyboardEvent(event, hotkey as HotkeyChord, 'linux'),
          hotkey,
        ).toBe(true)
      }
    },
  )

  it('keeps the type checks above in this file', () => {
    expect(accepted.length + rejected.length).toBeGreaterThan(0)
  })
})
