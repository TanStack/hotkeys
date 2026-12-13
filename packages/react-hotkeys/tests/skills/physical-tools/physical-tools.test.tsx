import { fireEvent, render } from '@testing-library/react'
import React from 'react'
import { expect, vi } from 'vitest'
import { exercise, press } from '../exercise'
import * as fixture from './fixture'
import * as solution from './solution'

exercise(fixture, solution, ({ Tools }) => {
  const pan = vi.fn()
  const mask = vi.fn()
  const tools = (w: string, slash: string) => (
    <Tools
      pan={pan}
      mask={mask}
      layoutMap={
        new Map([
          ['KeyW', w],
          ['Slash', slash],
        ])
      }
    />
  )
  const view = render(tools('w', '/'))
  const surface = view.getByRole('region', { name: 'Surface' })
  const button = (name: RegExp) => view.getByRole('button', { name })
  const label = (name: RegExp) =>
    Array.from(
      button(name).querySelectorAll('kbd'),
      (keycap) => keycap.textContent,
    ).join(' ')
  expect(label(/Pan/)).toMatch(/w/i)
  expect(label(/Mask/)).toMatch(/(shift|⇧).*(?:\/|\bslash\b)/i)
  press('w', 'KeyW')
  press('?', 'Slash', { shiftKey: true })
  expect(pan).not.toHaveBeenCalled()
  expect(mask).not.toHaveBeenCalled()
  press('w', 'KeyW', {}, surface)
  press('?', 'Slash', { shiftKey: true }, surface)
  expect(pan).toHaveBeenCalledTimes(1)
  expect(mask).toHaveBeenCalledTimes(1)
  view.rerender(tools('z', '-'))
  expect(label(/Pan/)).toMatch(/z/i)
  expect(label(/Mask/)).toMatch(/(shift|⇧).*(?:-|\bminus\b)/i)
  press('z', 'KeyW', {}, button(/Mask/))
  press('_', 'Slash', { shiftKey: true }, button(/Pan/))
  expect(pan).toHaveBeenCalledTimes(2)
  expect(mask).toHaveBeenCalledTimes(2)
  press('w', 'KeyZ', {}, surface)
  press('?', 'Minus', { shiftKey: true }, surface)
  press('-', 'Slash', {}, surface)
  press('Z', 'KeyW', { shiftKey: true }, surface)
  fireEvent.click(button(/Mask/))
  fireEvent.click(button(/Pan/))
  expect(pan).toHaveBeenCalledTimes(3)
  expect(mask).toHaveBeenCalledTimes(3)
})
