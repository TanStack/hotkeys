import { render } from '@testing-library/react'
import React from 'react'
import { expect, vi } from 'vitest'
import { useHotkey } from '../../../src'
import { exercise } from '../exercise'
import * as fixture from './fixture'
import * as solution from './solution'
vi.mock('@tanstack/react-hotkeys', () => import('../../../src'))
exercise(fixture, solution, ({ Feature }) => {
  function Extra() {
    useHotkey('F4', () => {}, { meta: { name: 'Preview' } })
    return null
  }
  function Host({ show }: { show: boolean }) {
    useHotkey('F2', () => {}, { meta: { name: 'Rename' } })
    useHotkey('F3', () => {}, { enabled: false, meta: { name: 'Hidden' } })
    useHotkey('F5', () => {})
    return (
      <>
        {show && <Extra />}
        <Feature />
      </>
    )
  }
  const v = render(<Host show={true} />)
  const rows = () => v.getAllByRole('listitem').map((i) => i.textContent)
  expect(rows()).toHaveLength(2)
  expect(rows()).toEqual(
    expect.arrayContaining([
      expect.stringMatching(/Rename.*F2|F2.*Rename/i),
      expect.stringMatching(/Preview.*F4|F4.*Preview/i),
    ]),
  )
  v.rerender(<Host show={false} />)
  expect(rows()).toHaveLength(1)
  expect(rows()[0]).toContain('Rename')
})
