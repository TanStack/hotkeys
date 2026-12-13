import { render } from '@testing-library/react'
import React from 'react'
import { expect, vi } from 'vitest'
import { HotkeysProvider } from '../../../src'
import { press, exercise } from '../exercise'
import * as fixture from './fixture'
import * as solution from './solution'
vi.mock('@tanstack/react-hotkeys', () => import('../../../src'))
exercise(fixture, solution, ({ Feature }) => {
  for (const mac of [true, false]) {
    vi.spyOn(navigator, 'platform', 'get').mockReturnValue(
      mac ? 'MacIntel' : 'Win32',
    )
    const run = vi.fn()
    const v = render(
      <HotkeysProvider defaultOptions={{ platform: mac ? 'mac' : 'windows' }}>
        <Feature run={run} />
      </HotkeysProvider>,
    )
    const btn = v.getByRole('button')
    expect(btn.getAttribute('aria-keyshortcuts')).toMatch(
      mac ? /^meta\+s$/i : /^control\+s$/i,
    )
    expect(btn.textContent?.replace('Save', '')).toMatch(
      mac ? /(cmd|command|⌘).*s/i : /(ctrl|control).*s/i,
    )
    press('s', 'KeyS', { ctrlKey: mac, metaKey: !mac })
    expect(run).not.toHaveBeenCalled()
    press('s', 'KeyS', { ctrlKey: !mac, metaKey: mac })
    expect(run).toHaveBeenCalledTimes(1)
    v.unmount()
  }
})
