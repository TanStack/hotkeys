import { fireEvent, render, within } from '@testing-library/react'
import React from 'react'
import { expect, vi } from 'vitest'
import { HotkeysProvider, getHotkeyManager, useHotkey } from '../../../src'
import { exercise, press } from '../exercise'
import * as fixture from './fixture'
import * as solution from './solution'

// The consumer imports the public package. Its hooks must share the host's React context.
vi.mock('@tanstack/react-hotkeys', () => import('../../../src'))

exercise(fixture, solution, ({ Palette }) => {
  const save = vi.fn()
  const second = vi.fn()
  const remove = vi.fn()
  function Extra() {
    useHotkey('F6', second, { meta: { name: 'Save' } })
    return null
  }
  function Host({ updated }: { updated: boolean }) {
    useHotkey({ default: 'F2', alternates: ['F3'] }, save, {
      meta: { name: 'Save' },
    })
    useHotkey('F4', remove, { enabled: updated, meta: { name: 'Remove' } })
    useHotkey('F7', () => {})
    return (
      <>
        {!updated && <Extra />}
        <HotkeysProvider scope="palette" exclusive>
          <Palette />
        </HotkeysProvider>
      </>
    )
  }
  const view = render(<Host updated={false} />)
  const commands = () => within(view.getByRole('region', { name: 'Commands' }))
  press('F2')
  expect(save).not.toHaveBeenCalled()
  expect(commands().getAllByRole('button')).toHaveLength(2)
  const saves = commands().getAllByRole('button', { name: /Save/ })
  expect(saves).toHaveLength(2)
  for (const button of saves) fireEvent.click(button)
  expect(save).toHaveBeenCalledTimes(1)
  expect(second).toHaveBeenCalledTimes(1)
  expect(remove).not.toHaveBeenCalled()
  const count = () =>
    [...getHotkeyManager().registrations.state.values()].reduce(
      (n, r) => n + r.triggerCount,
      0,
    )
  expect(count()).toBe(2)
  view.rerender(<Host updated />)
  expect(commands().getAllByRole('button', { name: /Save/ })).toHaveLength(1)
  const before = count() // The unmounted action took its trigger count with it.
  fireEvent.click(commands().getByRole('button', { name: /Remove/ }))
  expect(remove).toHaveBeenCalledTimes(1)
  expect(count()).toBe(before + 1)
})
