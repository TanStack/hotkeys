import { render } from '@testing-library/react'
import React from 'react'
import { expect, vi } from 'vitest'
import { exercise, press } from '../exercise'
import * as fixture from './fixture'
import * as solution from './solution'

exercise(fixture, solution, ({ Actions }) => {
  const search = vi.fn(),
    help = vi.fn()
  const view = render(<Actions search={search} help={help} />)
  const input = document.createElement('input')
  view.container.append(input)
  for (const [slash, question] of [
    ['Slash', 'Slash'],
    ['Digit7', 'Minus'],
  ] as const) {
    search.mockClear()
    help.mockClear()
    press('/', slash, { shiftKey: slash === 'Digit7' })
    expect(search).toHaveBeenCalledTimes(1)
    expect(help).not.toHaveBeenCalled()
    press('?', question, { shiftKey: true })
    press('?', question, { shiftKey: true, ctrlKey: true })
    press('?', question, { shiftKey: true }, input)
    press('/', slash, { shiftKey: slash === 'Digit7' }, input)
    expect(help).toHaveBeenCalledTimes(1)
    expect(search).toHaveBeenCalledTimes(1)
  }
  expect(view.getByRole('button', { name: /search/i }).textContent).toContain(
    '/',
  )
  expect(view.getByRole('button', { name: /help/i }).textContent).toContain('?')
  view.unmount()
  press('?', 'Slash', { shiftKey: true })
  expect(help).toHaveBeenCalledTimes(1)
})
