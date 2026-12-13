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
  const b = view.getByRole('button')
  expect(b.tagName).toBe('BUTTON')
  for (const k of ['Enter', ' '])
    expect(press(k, k === ' ' ? 'Space' : k, {}, b)).toBe(true)
  expect(run).not.toHaveBeenCalled()
  fireEvent.click(b)
  expect(run).toHaveBeenCalledTimes(1)
})
