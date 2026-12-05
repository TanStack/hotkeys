import { LitElement } from 'lit'
import { expect, it } from 'vitest'
import { HotkeyController } from '../src/controllers/hotkey'
import { HotkeyHintController } from '../src/controllers/hotkey-hint'
import { hotkey } from '../src/decorators/hotkey'
import type {
  HotkeyCallbackContext,
  HotkeyChordCallbackContext,
  HotkeySequenceCallbackContext,
} from '@tanstack/hotkeys'

class Host extends LitElement {
  chord(_event: KeyboardEvent, _context: HotkeyChordCallbackContext) {}
  sequence(_event: KeyboardEvent, _context: HotkeySequenceCallbackContext) {}
  either(_event: KeyboardEvent, _context: HotkeyCallbackContext) {}
}

// Only type-checked; decorators.test.ts runs real `@hotkey` syntax.
function typeOnly() {
  const proto = Host.prototype
  const { chord, sequence, either } = proto
  const context = <T extends (this: Host, ...args: Array<any>) => void>(
    _method: T,
  ) => ({}) as ClassMethodDecoratorContext<Host, T>

  // Legacy decorators.
  hotkey('Mod+S')(proto, 'chord', { value: chord })
  hotkey('Mod+S')(proto, 'either', { value: either })
  hotkey(['G', 'H'])(proto, 'sequence', { value: sequence })
  hotkey(['Escape'])(proto, 'chord', { value: chord })
  // @ts-expect-error a sequence's context has no parsedChord
  hotkey(['G', 'H'])(proto, 'chord', { value: chord })
  hotkey({ default: 'Mod+Y', mac: 'Mod+Shift+Z' })(proto, 'chord', {
    value: chord,
  })
  // @ts-expect-error macos is not a platform
  hotkey({ default: 'Mod+Y', macos: 'Mod+J' })(proto, 'chord', { value: chord })
  hotkey({ default: 'Space', alternates: ['K'] })(proto, 'chord', {
    value: chord,
  })
  hotkey({ default: 'Space', alternates: [['G', 'P']] })(proto, 'either', {
    value: either,
  })
  hotkey({ default: 'Space', alternates: [['G', 'P']] })(proto, 'chord', {
    // @ts-expect-error one alternate is a sequence, whose context has no parsedChord
    value: chord,
  })
  // @ts-expect-error `default` is required
  hotkey({ alternates: ['K'] })(proto, 'chord', { value: chord })
  // @ts-expect-error only Lit elements
  hotkey('Mod+S')({}, 'chord', { value: chord })

  // Standard decorators.
  hotkey('Mod+S')(chord, context(chord))
  hotkey('Mod+S')(either, context(either))
  hotkey(['G', 'H'])(sequence, context(sequence))
  // @ts-expect-error a sequence's context has no parsedChord
  hotkey(['G', 'H'])(chord, context(chord))
}

// Only type-checked.
function controllerTypes(host: Host) {
  new HotkeyController(
    host,
    { default: 'Mod+Y', mac: 'Mod+Shift+Z', alternates: [['G', 'R']] },
    () => {},
    { timeout: 500, requireReset: true },
  )
  new HotkeyController(
    host,
    () => 'Mod+S',
    () => {},
  )
  // The error is on the hotkey, not on the call.
  new HotkeyController(
    host,
    // @ts-expect-error macos is not a platform
    { default: 'Mod+Y', macos: 'Mod+J' },
    () => {},
  )
  new HotkeyController(
    host,
    // @ts-expect-error not a hotkey
    'Control+Ed',
    () => {},
  )
  // A variable and a getter's return value are checked too.
  const bad = { default: 'Mod+Y', macos: 'Mod+J' } as const
  new HotkeyController(
    host,
    // @ts-expect-error macos is not a platform
    bad,
    () => {},
  )
  new HotkeyController(
    host,
    // @ts-expect-error macos is not a platform
    () => ({ default: 'Mod+S', macos: 'Mod+Z' }),
    () => {},
  )
  // Options and the callback context follow the kind.
  new HotkeyController(
    host,
    'Mod+S',
    (_event, context) => context.parsedChord,
    { requireReset: true },
  )
  new HotkeyController(
    host,
    'Mod+S',
    () => {},
    // @ts-expect-error timeout applies only to sequences
    { timeout: 500 },
  )
  new HotkeyHintController(
    host,
    // @ts-expect-error macos is not a platform
    bad,
  )
  new HotkeyHintController(host, () => 'Mod+S')
}

it('reports a controller hotkey error on the hotkey', () => {
  expect(controllerTypes).toBeTypeOf('function')
})

it('types the decorated method context by hotkey kind', () => {
  expect(typeOnly).toBeTypeOf('function')
})
