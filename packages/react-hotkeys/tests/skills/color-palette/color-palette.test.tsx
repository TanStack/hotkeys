import { render } from '@testing-library/react'
import React from 'react'
import { expect, vi } from 'vitest'
import { exercise } from '../exercise'
import * as fixture from './fixture'
import * as solution from './solution'
vi.mock('@tanstack/react-hotkeys', () => import('../../../src'))
exercise(fixture, solution, ({ Feature }) => {
  const v = render(
    <Feature
      colors={[
        { name: 'Blue', hex: '#0000ff' },
        { name: 'Red', hex: '#ff0000' },
      ]}
    />,
  )
  expect(v.getAllByRole('listitem')).toHaveLength(2)
  for (const name of ['Blue', 'Red'])
    expect(
      getComputedStyle(v.getByText(name!).closest('li')!).backgroundColor,
    ).toMatch(
      name === 'Blue'
        ? /^(#0000ff|rgb\(0, 0, 255\))$/i
        : /^(#ff0000|rgb\(255, 0, 0\))$/i,
    )
})
