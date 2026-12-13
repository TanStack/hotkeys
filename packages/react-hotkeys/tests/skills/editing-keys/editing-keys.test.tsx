import { render } from '@testing-library/react'
import React from 'react'
import { expect, vi } from 'vitest'
import { exercise, press } from '../exercise'
import * as fixture from './fixture'
import * as solution from './solution'

exercise(fixture, solution, ({ Console }) => {
  const run = vi.fn()
  const view = render(<Console run={run} />)
  const message = view.getByLabelText('Message')
  const button = view.getByRole('button')
  const notes = view.getByLabelText('Notes')
  expect(notes.isContentEditable).toBe(true)
  for (const target of [
    document.body,
    view.getByLabelText('Search'),
    message,
    notes,
    button,
    view.getByRole('grid'),
  ]) {
    const editing =
      ['INPUT', 'TEXTAREA'].includes(target.tagName) || target === notes
    const grid = target.getAttribute('role') === 'grid'
    function check(
      key: string,
      action: string | null,
      modifiers: KeyboardEventInit = {},
    ) {
      run.mockClear()
      const allowed = press(
        key,
        key.length === 1 ? 'Key' + key.toUpperCase() : key,
        modifiers,
        target,
      )
      expect(run.mock.calls, target.outerHTML.slice(0, 70) + ' ' + key).toEqual(
        action ? [[action]] : [],
      )
      if (!action) expect(allowed).toBe(true)
    }
    check('k', 'commands', { ctrlKey: true })
    check('z', editing ? null : 'undo', { ctrlKey: true })
    check('ArrowDown', editing || grid ? null : 'next')
    check(
      'Enter',
      target === message
        ? 'send'
        : editing || grid || target === button
          ? null
          : 'open',
    )
    if (target === message) check('Enter', null, { shiftKey: true })
  }
})
