import { render } from '@solidjs/testing-library'
import { HotkeyManager } from '@tanstack/hotkeys'
import { action, createEffect, createSignal } from 'solid-js'
// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest'
import { createFormatForAria } from '../src/createFormatForAria'
import { createHotkey } from '../src/createHotkey'
import { createHotkeyHint } from '../src/createHotkeyHint'
import { createHotkeyHints } from '../src/createHotkeyHints'
import { createHotkeyRegistrations } from '../src/createHotkeyRegistrations'

async function press(key: string) {
  document.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))
  document.dispatchEvent(new KeyboardEvent('keyup', { key, bubbles: true }))
  await new Promise((resolve) => setTimeout(resolve))
}

afterEach(() => {
  HotkeyManager.resetInstance()
})

describe('a hotkey pressed while an action runs', () => {
  // Known bug: https://github.com/TanStack/hotkeys/issues/394
  // Once fixed, these fail: change `it.fails` to `it`.
  it.fails.each([
    ['createFormatForAria', () => createFormatForAria()('H')],
    ['createHotkeyHint', () => createHotkeyHint('H')()],
    ['createHotkeyHints', () => createHotkeyHints()().length],
    ['createHotkeyRegistrations', () => createHotkeyRegistrations()().length],
  ])('should apply its writes at once with %s', async (_, read) => {
    let help = false

    render(() => {
      const [open, setOpen] = createSignal(false)
      const save = action(function* () {
        yield new Promise(() => {})
      })
      createHotkey('S', () => void save())
      createHotkey('H', () => setOpen(true))
      createEffect(open, (value) => {
        help = value
      })
      return <i title={String(read())} />
    })

    await press('s')
    await press('h')

    expect(help).toBe(true)
  })
})
