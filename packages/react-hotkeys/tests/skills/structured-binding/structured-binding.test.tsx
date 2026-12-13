import { render } from '@testing-library/react'
import React from 'react'
import { expect, vi } from 'vitest'
import { press, exercise } from '../exercise'
import * as fixture from './fixture'
import * as solution from './solution'
vi.mock('@tanstack/react-hotkeys', () => import('../../../src'))
exercise(fixture, solution, ({ Feature }) => {
  const run = vi.fn()
  const v = render(<Feature config={{ key: 'S', shift: false }} run={run} />)
  press('s', 'KeyS', { ctrlKey: true })
  expect(run).toHaveBeenCalledTimes(1)
  v.rerender(<Feature config={{ key: 'D', shift: true }} run={run} />)
  press('s', 'KeyS', { ctrlKey: true })
  press('d', 'KeyD', { ctrlKey: true })
  expect(run).toHaveBeenCalledTimes(1)
  press('D', 'KeyD', { shiftKey: true, ctrlKey: true })
  expect(run).toHaveBeenCalledTimes(2)
})
