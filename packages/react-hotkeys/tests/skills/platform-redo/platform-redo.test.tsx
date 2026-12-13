import { render, fireEvent } from '@testing-library/react'
import React from 'react'
import { expect, vi } from 'vitest'
import { HotkeysProvider } from '../../../src'
import { press, exercise } from '../exercise'
import * as fixture from './fixture'
import * as solution from './solution'
vi.mock('@tanstack/react-hotkeys', () => import('../../../src'))
exercise(fixture, solution, ({ Feature }) => {
  for (const platform of ['Win32', 'Linux x86_64', 'MacIntel']) {
    vi.spyOn(navigator, 'platform', 'get').mockReturnValue(platform)
    const mac = platform === 'MacIntel'
    const run = vi.fn()
    const view = render(
      <HotkeysProvider
        defaultOptions={{
          platform: mac ? 'mac' : platform === 'Win32' ? 'windows' : 'linux',
        }}
      >
        <Feature run={run} />
      </HotkeysProvider>,
    )
    press('y', 'KeyY', { ctrlKey: true })
    expect(run).toHaveBeenCalledTimes(platform === 'MacIntel' ? 0 : 1)
    press('Y', 'KeyY', { metaKey: true })
    expect(run).toHaveBeenCalledTimes(platform === 'MacIntel' ? 0 : 1)
    press('Z', 'KeyZ', { shiftKey: true, metaKey: true })
    expect(run).toHaveBeenCalledTimes(1)
    fireEvent.click(view.getByRole('button'))
    expect(run).toHaveBeenCalledTimes(2)
    view.unmount()
  }
})
