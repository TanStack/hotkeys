import { hotkey as coreHotkey } from '@tanstack/hotkeys'
import { expect, it } from 'vitest'
import { hotkey } from '../src'
import { hotkey as decorator } from '../src/decorators/hotkey'

it('exports the method decorator as hotkey, in place of the core helper', () => {
  expect(hotkey).toBe(decorator)
  expect(hotkey).not.toBe(coreHotkey)
})
