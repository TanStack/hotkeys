import { render } from '@testing-library/react'
import React from 'react'
import { expect, it, vi } from 'vitest'
import { useHotkey } from '../../../src'
import { exercise, press } from '../exercise'
import * as fixture from './fixture'
import * as solution from './solution'

function grade({ Actions }: typeof fixture) {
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
    expect(help).toHaveBeenCalledTimes(1)
    press('?', question, { shiftKey: true, ctrlKey: true })
    expect(help).toHaveBeenCalledTimes(1)
    press('?', question, { shiftKey: true }, input)
    expect(help).toHaveBeenCalledTimes(1)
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
}

exercise(fixture, solution, grade)

it('rejects Help bound only to Ctrl+?', () => {
  function Actions({
    search,
    help,
  }: React.ComponentProps<typeof fixture.Actions>) {
    useHotkey('/', search)
    useHotkey('Mod+?', help)
    return (
      <>
        <button onClick={search}>Search /</button>
        <button onClick={help}>Help ?</button>
      </>
    )
  }
  expect(() => grade({ Actions })).toThrow()
})
