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
  expect(press('s', 'KeyS', { ctrlKey: true })).toBe(false)
  expect(run).toHaveBeenCalledTimes(1)
  const next = vi.fn()
  view.rerender(<Feature run={next} />)
  press('s', 'KeyS', { ctrlKey: true })
  expect(next).toHaveBeenCalledTimes(1)
  expect(run).toHaveBeenCalledTimes(1)
  view.unmount()
  expect(press('s', 'KeyS', { ctrlKey: true })).toBe(true)
  expect(next).toHaveBeenCalledTimes(1)
})
