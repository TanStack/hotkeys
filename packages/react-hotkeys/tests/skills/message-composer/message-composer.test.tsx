import { render } from '@testing-library/react'
import React from 'react'
import { expect, vi } from 'vitest'
import { press, exercise } from '../exercise'
import * as fixture from './fixture'
import * as solution from './solution'
vi.mock('@tanstack/react-hotkeys', () => import('../../../src'))
exercise(fixture, solution, ({ Feature }) => {
  const run = vi.fn()
  const view = render(<Feature run={run} />)
  for (const t of [
    document.body,
    view.getByLabelText('Message'),
    view.getByLabelText('Subject'),
    view.getByLabelText('Notes'),
    view.getByRole('button'),
  ]) {
    run.mockClear()
    press('k', 'KeyK', { ctrlKey: true }, t)
    expect(run.mock.calls).toEqual([['commands']])
    run.mockClear()
    const editing = t !== document.body && t !== view.getByRole('button')
    const undo = press('z', 'KeyZ', { ctrlKey: true }, t)
    if (editing) expect(undo).toBe(true)
    expect(run.mock.calls).toEqual(editing ? [] : [['undo']])
    run.mockClear()
    const send = press('Enter', 'Enter', {}, t)
    if (t !== view.getByLabelText('Message')) expect(send).toBe(true)
    expect(run.mock.calls).toEqual(
      t === view.getByLabelText('Message') ? [['send']] : [],
    )
    run.mockClear()
    expect(press('Enter', 'Enter', { shiftKey: true }, t)).toBe(true)
    expect(run).not.toHaveBeenCalled()
  }
})
