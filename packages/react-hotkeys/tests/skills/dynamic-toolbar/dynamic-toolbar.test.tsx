import { render } from '@testing-library/react'
import React from 'react'
import { expect, vi } from 'vitest'
import { press, exercise } from '../exercise'
import * as fixture from './fixture'
import * as solution from './solution'
vi.mock('@tanstack/react-hotkeys', () => import('../../../src'))
exercise(fixture, solution, ({ Feature }) => {
  const a = vi.fn(),
    b = vi.fn(),
    c = vi.fn()
  const v = render(<Feature items={[{ key: 'F2', action: a }]} busy={false} />)
  press('F2')
  expect(a).toHaveBeenCalledTimes(1)
  const ui = (busy: boolean) => (
    <Feature
      busy={busy}
      items={[
        { key: 'F2', action: b },
        { key: 'F4', action: c },
      ]}
    />
  )
  v.rerender(ui(true))
  press('F2')
  press('F4')
  expect(b).not.toHaveBeenCalled()
  expect(c).not.toHaveBeenCalled()
  v.rerender(ui(false))
  press('F2')
  press('F4')
  expect(b).toHaveBeenCalledTimes(1)
  expect(c).toHaveBeenCalledTimes(1)
  v.rerender(<Feature items={[]} busy={false} />)
  press('F2')
  press('F4')
  expect(a).toHaveBeenCalledTimes(1)
  expect(b).toHaveBeenCalledTimes(1)
  expect(c).toHaveBeenCalledTimes(1)
})
