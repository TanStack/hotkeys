import { expect, expectTypeOf, it } from 'vitest'
import * as hotkeys from '../src'
import type {
  DisplayHotkey,
  HotkeySequenceRegistration,
  MultiHotkeyChordHandler,
  NonPunctuationKey,
  NonSymbolKey,
  NormalizedKeyboardEvent,
  PunctuationKey,
  SingleModifierHotkeyChord,
  SymbolKey,
  Target,
} from '../src'

it('exports shared types without exposing internal runtime helpers', () => {
  expectTypeOf<NormalizedKeyboardEvent['code']>().toBeString()
  expectTypeOf<'F24'>().toExtend<NonSymbolKey>()
  // The names before 0.41.0, kept until the next minor release (issue #335)
  expectTypeOf<PunctuationKey>().toEqualTypeOf<SymbolKey>()
  expectTypeOf<NonPunctuationKey>().toEqualTypeOf<NonSymbolKey>()
  expectTypeOf<'Mod+[KeyS]'>().toExtend<SingleModifierHotkeyChord>()
  expectTypeOf<'Mod+[KeyS]'>().toExtend<DisplayHotkey>()
  expectTypeOf<{}>().toExtend<MultiHotkeyChordHandler>()
  expectTypeOf<HotkeySequenceRegistration['target']>().toEqualTypeOf<Target>()
  for (const name of [
    'chordRejection',
    'matchKeyboardEvent',
    'normalizeKeyboardEvent',
    'beginRecording',
    'hotkeyChordFromKeydown',
    'isInputElement',
    'optionsEqual',
    'parseRegisterableHotkey',
    'rawHotkeyToParsedHotkey',
    'normalizeRegisterableHotkey',
    'normalizeHotkeyFromParsed',
    'normalizeHotkeyFromEvent',
    'createHotkeyHandler',
    'createMultiHotkeyHandler',
  ])
    expect(hotkeys).not.toHaveProperty(name)
  expect(hotkeys.matchesKeyboardEvent).toBeTypeOf('function')
  expect(hotkeys.parseHotkey).toBeTypeOf('function')
  expect(hotkeys.areHotkeysEqual).toBeTypeOf('function')
})
