import { render, fireEvent } from '@testing-library/react'
import React from 'react'
import { expect, vi } from 'vitest'
import { exercise } from '../exercise'
import * as fixture from './fixture'
import * as solution from './solution'
vi.mock('@tanstack/react-hotkeys', () => import('../../../src'))
exercise(fixture, solution, ({ Feature }) => {
  const run = vi.fn()
  const view = render(<Feature run={run} />)
  const form = view.getByRole('textbox').closest('form')!
  expect(fireEvent.submit(form)).toBe(false)
  expect(run).toHaveBeenCalledTimes(1)
  expect(view.getByRole('button').getAttribute('type')).not.toBe('button')
})
