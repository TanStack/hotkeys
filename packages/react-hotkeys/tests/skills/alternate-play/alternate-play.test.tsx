import { render, fireEvent } from '@testing-library/react'
import React from 'react'
import { expect, vi } from 'vitest'
import { press, exercise } from '../exercise'
import * as fixture from './fixture'
import * as solution from './solution'
vi.mock('@tanstack/react-hotkeys', () => import('../../../src'))
exercise(fixture, solution, ({ Feature }) => {
  const run = vi.fn()
  const view = render(<Feature run={run} />)
  press(' ', 'Space')
  expect(run).toHaveBeenCalledTimes(1)
  press('k', 'KeyK')
  expect(run).toHaveBeenCalledTimes(2)
  expect(press('k', 'KeyK', {}, view.getByRole('textbox'))).toBe(true)
  expect(press(' ', 'Space', {}, view.getByRole('button'))).toBe(true)
  press('k', 'KeyK', { ctrlKey: true })
  expect(run).toHaveBeenCalledTimes(2)
  fireEvent.click(view.getByRole('button'))
  expect(run).toHaveBeenCalledTimes(3)
})
