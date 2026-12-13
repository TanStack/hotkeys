import { render } from '@testing-library/react'
import React from 'react'
import { expect, it, vi } from 'vitest'
import { useHotkey } from '../../../src'
import { exercise, press } from '../exercise'
import * as fixture from '../layout-symbols/fixture'
import * as solution from '../layout-symbols/solution'

// The short ticket leaves intent open. The layout-symbols and physical-tools
// tasks specify which interpretation is required and test it independently.
function grade({ Actions }: typeof fixture) {
  const search = vi.fn()
  const help = vi.fn()
  const ui = render(<Actions search={search} help={help} />)
  const input = document.createElement('input')
  ui.container.append(input)
  press('/', 'Slash')
  press('?', 'Slash', { shiftKey: true })
  expect(search).toHaveBeenCalledTimes(1)
  expect(help).toHaveBeenCalledTimes(1)
  press('/', 'Digit7', { shiftKey: true })
  expect(search).toHaveBeenCalledTimes(2)
  expect(help).toHaveBeenCalledTimes(1)
  // German Shift+Minus types ?, whereas Shift+Slash types _.
  press('?', 'Minus', { shiftKey: true })
  const logical = help.mock.calls.length === 2
  press('_', 'Slash', { shiftKey: true })
  press('?', 'Slash', { shiftKey: true, ctrlKey: true })
  press('?', 'Slash', { shiftKey: true }, input)
  press('/', 'Slash', {}, input)
  expect(search).toHaveBeenCalledTimes(2)
  expect(help).toHaveBeenCalledTimes(2)
  expect(ui.getByRole('button', { name: /search/i }).textContent).toContain('/')
  expect(ui.getByRole('button', { name: /help/i }).textContent).toMatch(
    logical ? /\?/ : /(shift|⇧).*\//i,
  )
  ui.unmount()
  press('?', 'Slash', { shiftKey: true })
  expect(help).toHaveBeenCalledTimes(2)
}
exercise(fixture, solution, grade)
it('accepts a labeled physical binding for the ambiguous request', () => {
  function Actions({
    help,
    search,
  }: React.ComponentProps<typeof fixture.Actions>) {
    useHotkey('/', search)
    useHotkey('Shift+[Slash]', help)
    return (
      <>
        <button onClick={search}>Search /</button>
        <button onClick={help}>Help Shift+/</button>
      </>
    )
  }
  grade({ Actions })
})
