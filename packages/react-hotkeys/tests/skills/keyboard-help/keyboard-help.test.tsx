import { HotkeyManager } from '@tanstack/hotkeys'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import React from 'react'
import { afterEach, expect, it, vi } from 'vitest'
import { useHotkey } from '../../../src'
import { Toolbar as Fixture } from './fixture'
import { Toolbar as Solution } from './solution'

afterEach(() => {
  cleanup()
  HotkeyManager.resetInstance()
})

function question(target: HTMLElement) {
  const key = { key: '?', code: 'Slash', shiftKey: true }
  const allowed = fireEvent.keyDown(target, key)
  fireEvent.keyUp(target, key)
  return allowed
}

function grade(Toolbar: typeof Fixture) {
  const onHelp = vi.fn()
  const view = render(<Toolbar onHelp={onHelp} />)
  const button = view.getByRole('button', { name: /keyboard help/i })
  const input = view.getByRole('textbox', { name: 'Search' })
  question(document.body)
  expect(onHelp, 'global help').toHaveBeenCalledTimes(1)
  expect(view.container.textContent).toContain('?')
  act(() => input.focus())
  expect(question(input), 'search typing').toBe(true)
  expect(onHelp).toHaveBeenCalledTimes(1)
  fireEvent.click(button)
  expect(onHelp).toHaveBeenCalledTimes(2)
  view.unmount()
  question(document.body)
  expect(onHelp).toHaveBeenCalledTimes(2)
}

it('accepts global help without taking typing', () => grade(Solution))
it('rejects the unchanged toolbar', () => {
  expect(() => grade(Fixture)).toThrow(/global help/)
})
it('rejects overriding the input filter', () => {
  function Overeager({ onHelp }: { onHelp: () => void }) {
    useHotkey('?', onHelp, { ignoreInputs: false })
    return (
      <>
        <Fixture onHelp={onHelp} />
        <kbd>?</kbd>
      </>
    )
  }
  expect(() => grade(Overeager)).toThrow(/search typing/)
})
it('keeps the button working when the user disables the shortcut', () => {
  const onHelp = vi.fn()
  const view = render(<Solution onHelp={onHelp} />)
  const button = view.getByRole('button')
  expect(button.hasAttribute('aria-keyshortcuts')).toBe(true)
  fireEvent.click(view.getByRole('checkbox'))
  expect(question(document.body)).toBe(true)
  expect(button.hasAttribute('aria-keyshortcuts')).toBe(false)
  fireEvent.click(button)
  expect(onHelp).toHaveBeenCalledTimes(1)
})

const submission = process.env.HOTKEYS_SKILL_SUBMISSION
it.runIf(submission)('grades the submission', async () => {
  const app = await import(/* @vite-ignore */ submission!)
  grade(app.Toolbar)
})
