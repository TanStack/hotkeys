import { HotkeyManager } from '@tanstack/hotkeys'
import { act, cleanup, fireEvent } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

export function press(
  key: string,
  code = key,
  modifiers: KeyboardEventInit = {},
  target: HTMLElement = document.body,
) {
  act(() => {
    if (target === document.body)
      (document.activeElement as HTMLElement | null)?.blur()
    else target.focus()
  })
  const init = { key, code, ...modifiers }
  const allowed = fireEvent.keyDown(target, init)
  fireEvent.keyUp(target, init)
  return allowed
}

export function exercise<T>(fixture: T, solution: T, grade: (app: T) => void) {
  beforeEach(() => {
    vi.spyOn(navigator, 'platform', 'get').mockReturnValue('Win32')
  })
  afterEach(() => {
    cleanup()
    HotkeyManager.resetInstance()
    vi.restoreAllMocks()
  })
  it('accepts the reference implementation', () => grade(solution))
  it('rejects the starting fixture', () =>
    expect(() => grade(fixture)).toThrow())
  const submission = process.env.HOTKEYS_SKILL_SUBMISSION
  it.runIf(submission)('grades the submission', async () => {
    grade(await import(/* @vite-ignore */ submission!))
  })
}
