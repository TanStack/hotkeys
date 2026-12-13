import { getHotkeyManager } from '@tanstack/hotkeys'
import { getHotkeyRegistrationViews } from '@tanstack/hotkeys/adapter'
import { render } from '@testing-library/react'
import React from 'react'
import { expect, vi } from 'vitest'
import { exercise, press } from '../exercise'
import * as fixture from './fixture'
import * as solution from './solution'

exercise(fixture, solution, ({ Logs, Tables }) => {
  const logs = vi.fn(),
    tables = vi.fn(),
    latest = vi.fn(),
    global = vi.fn()
  const manager = getHotkeyManager()
  manager.register('F8', global)
  const refresh = () => press('R', 'KeyR', { shiftKey: true })
  const view = render(<Logs refresh={logs} />)
  refresh()
  expect(logs).toHaveBeenCalledTimes(1)
  view.rerender(<Tables refresh={tables} fetching={false} />)
  refresh()
  expect(tables).toHaveBeenCalledTimes(1)
  view.rerender(<Tables refresh={tables} fetching />)
  refresh()
  expect(tables).toHaveBeenCalledTimes(1)
  expect(
    getHotkeyRegistrationViews(manager.registrations.state)
      .map((r) => r.status)
      .sort(),
  ).toEqual(['active', 'disabled'])
  press('F8')
  expect(global).toHaveBeenCalledTimes(1)
  view.rerender(<Tables refresh={latest} fetching={false} />)
  refresh()
  expect(latest).toHaveBeenCalledTimes(1)
  view.unmount()
  refresh()
  expect(logs).toHaveBeenCalledTimes(1)
  expect(latest).toHaveBeenCalledTimes(1)
  expect(manager.getRegistrationCount()).toBe(1)
})
