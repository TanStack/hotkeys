import { getHotkeyManager } from '@tanstack/hotkeys'
import { render } from '@testing-library/react'
import React from 'react'
import { expect, vi } from 'vitest'
import { exercise, press } from '../exercise'
import * as fixture from './fixture'
import * as solution from './solution'

exercise(fixture, solution, ({ Sheet }) => {
  const page = vi.fn(),
    first = { close: vi.fn(), apply: vi.fn() },
    second = { close: vi.fn(), apply: vi.fn() }
  getHotkeyManager().register('F8', page)
  const stack = (show: boolean) => (
    <>
      <Sheet name="Details" {...first} />
      {show && <Sheet name="Details" {...second} />}
    </>
  )
  const view = render(stack(false))
  view.rerender(stack(true))
  function keys(input: HTMLElement) {
    press('F8', 'F8', {}, input)
    press('Enter', 'Enter', { ctrlKey: true }, input)
    press('Escape', 'Escape', {}, input)
  }
  keys(view.getAllByRole('textbox')[1]!)
  expect(second.apply).toHaveBeenCalledTimes(1)
  expect(second.close).toHaveBeenCalledTimes(1)
  expect(first.apply).not.toHaveBeenCalled()
  expect(first.close).not.toHaveBeenCalled()
  expect(page).not.toHaveBeenCalled()
  view.rerender(stack(false))
  keys(view.getByRole('textbox'))
  expect(first.apply).toHaveBeenCalledTimes(1)
  expect(first.close).toHaveBeenCalledTimes(1)
  expect(second.close).toHaveBeenCalledTimes(1)
  expect(page).not.toHaveBeenCalled()
  view.unmount()
  press('F8')
  expect(page).toHaveBeenCalledTimes(1)
})
