import { fireEvent, render } from '@testing-library/react'
import React from 'react'
import { expect, vi } from 'vitest'
import { HotkeysProvider, defineAppHotkeys } from '../../../src'
import { exercise, press } from '../exercise'
import * as fixture from './fixture'
import * as solution from './solution'

// The consumer imports the public package. Its hooks must share the host's React context.
vi.mock('@tanstack/react-hotkeys', () => import('../../../src'))

exercise(fixture, solution, ({ ChangeBrush }) => {
  const changed = vi.fn()
  // No page registrations are mounted. The same chord in Reports is legal.
  const catalog = defineAppHotkeys({
    brush: { hotkey: 'B', scope: 'canvas' },
    help: { hotkey: '?', meta: { name: 'Keyboard help' } },
    guides: {
      hotkey: ['[KeyG]', '[KeyH]'],
      scope: 'canvas',
      meta: { name: 'Show guides' },
    },
    report: { hotkey: '[KeyP]', scope: 'reports', meta: { name: 'Print' } },
  })
  const ui = render(
    <HotkeysProvider appHotkeys={catalog} onCustomHotkeysChange={changed}>
      <ChangeBrush />
    </HotkeysProvider>,
  )
  const start = () =>
    fireEvent.click(ui.getByRole('button', { name: /change brush/i }))
  start()
  press('?', 'Slash', { shiftKey: true })
  expect(ui.getByRole('alert').textContent).toContain('Keyboard help')
  expect(changed).not.toHaveBeenCalled()
  press('g', 'KeyG')
  expect(ui.getByRole('alert').textContent).toContain('Show guides')
  expect(changed).not.toHaveBeenCalled()
  press('p', 'KeyP')
  expect(changed).toHaveBeenCalledTimes(1)
  expect(changed.mock.calls[0]?.[0]).toEqual({ brush: '[KeyP]' })
  expect(ui.queryByRole('alert')?.textContent ?? '').toBe('')
  start()
  press('Escape')
  press('q', 'KeyQ')
  expect(changed).toHaveBeenCalledTimes(1)
})
