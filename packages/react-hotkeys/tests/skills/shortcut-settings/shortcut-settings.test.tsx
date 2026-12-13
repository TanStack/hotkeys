// @vitest-environment happy-dom
import React from 'react'
import { describe, expect, it, vi } from 'vitest'
import { formatForDisplay, useAppHotkeyList } from '../../../src'
import * as fixture from './fixture'
import { gradeSettings } from './grade'
import * as fullListStorage from './mistakes/full-list-storage'
import * as hotkeyValue from './mistakes/hotkey-value'
import * as registrationsCheatSheet from './mistakes/registrations-cheat-sheet'
import * as solution from './solution'
import type { SettingsModule } from './grade'

describe('skill task: shortcut settings', () => {
  it('accepts the expected solution', async () => {
    expect(await gradeSettings(solution)).toEqual([])
  })

  it.each([false, true])(
    'separates labels from Change buttons (nested=%s)',
    async (nested) => {
      function CheatSheet() {
        const items = useAppHotkeyList()
        return (
          <ul aria-label="Keyboard shortcuts">
            {items.map(({ appHotkey }) => {
              const controls = (
                <>
                  <span>
                    {appHotkey.meta?.name}:{' '}
                    {appHotkey.hotkey && formatForDisplay(appHotkey.hotkey)}
                  </span>
                  <button>Change</button>
                </>
              )
              return (
                <li key={appHotkey.id}>
                  {nested ? <div>{controls}</div> : controls}
                </li>
              )
            })}
          </ul>
        )
      }
      expect(await gradeSettings({ ...solution, CheatSheet })).toEqual([])
    },
  )

  it('rejects the starting fixture', async () => {
    expect(await gradeSettings(fixture)).toContain("Command+S didn't save")
  })

  it('rejects a cheat sheet built from registrations', async () => {
    expect(await gradeSettings(registrationsCheatSheet)).toContain(
      "The cheat sheet is missing Print report (⌘ P) while the reports page isn't open",
    )
  })

  it('rejects registering the hotkey value', async () => {
    expect(await gradeSettings(hotkeyValue)).toContain(
      "The recorded shortcut Command+E didn't save",
    )
  })

  it('rejects saving every effective hotkey', async () => {
    expect(
      (await gradeSettings(fullListStorage)).some((failure) =>
        failure.startsWith('Saved data should hold only the changed shortcut'),
      ),
    ).toBe(true)
  })

  const submission = process.env.HOTKEYS_SKILL_SUBMISSION
  it.runIf(submission)('grades the submission', async ({ onTestFinished }) => {
    // A manual handler may determine the platform at module initialization.
    const platform = vi
      .spyOn(navigator, 'platform', 'get')
      .mockReturnValue('MacIntel')
    onTestFinished(() => platform.mockRestore())
    const load = () =>
      import(/* @vite-ignore */ submission!) as Promise<SettingsModule>
    expect(
      await gradeSettings(await load(), () => {
        vi.resetModules()
        return load()
      }),
    ).toEqual([])
  })
})
