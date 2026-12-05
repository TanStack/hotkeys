// @vitest-environment happy-dom

import { HotkeyManager, defineAppHotkeys } from '@tanstack/hotkeys'
import { act, renderHook } from '@testing-library/react'
import React from 'react'
import { afterEach, describe, expect, expectTypeOf, it, vi } from 'vitest'
import { HotkeysProvider } from '../src/HotkeysProvider'
import { useAppHotkeyList } from '../src/useAppHotkeys'
import { useFormatForAria } from '../src/useFormatForAria'
import { useFormatForDisplay } from '../src/useFormatForDisplay'
import { useHotkey } from '../src/useHotkey'
import { useHotkeys } from '../src/useHotkeys'
import type {
  HotkeyCallbackContext,
  HotkeyChordCallbackContext,
  HotkeyPlatform,
  HotkeySequenceCallbackContext,
  RegisterableHotkey,
} from '@tanstack/hotkeys'
import type { ReactNode } from 'react'

const redo = { default: 'Mod+Y', mac: 'Mod+Shift+Z' } as const

const appHotkeys = defineAppHotkeys({
  'edit.redo': { hotkey: redo, options: { requireReset: true } },
  'app.preferences': { hotkey: { default: null, mac: 'Mod+,' } },
})

function wrapperFor(platform: HotkeyPlatform) {
  return ({ children }: { children: ReactNode }) => (
    <HotkeysProvider appHotkeys={appHotkeys} defaultOptions={{ platform }}>
      {children}
    </HotkeysProvider>
  )
}

function press(key: string, init: KeyboardEventInit = {}) {
  act(() => {
    document.dispatchEvent(
      new KeyboardEvent('keydown', { key, bubbles: true, ...init }),
    )
    document.dispatchEvent(
      new KeyboardEvent('keyup', { key, bubbles: true, ...init }),
    )
  })
}

function registered() {
  return [...HotkeyManager.getInstance().registrations.state.values()].map(
    (registration) => registration.hotkey,
  )
}

afterEach(() => {
  HotkeyManager.resetInstance()
})

describe('a hotkey per platform', () => {
  it('registers the entry for the provider platform', () => {
    const callback = vi.fn()
    renderHook(() => useHotkey(redo, callback), { wrapper: wrapperFor('mac') })
    expect(registered()).toEqual(['Mod+Shift+Z'])
    press('y', { metaKey: true })
    expect(callback).not.toHaveBeenCalled()
    press('z', { metaKey: true, shiftKey: true })
    expect(callback).toHaveBeenCalledTimes(1)
  })

  it('registers the default where the platform has no entry', () => {
    const callback = vi.fn()
    renderHook(() => useHotkey(redo, callback), {
      wrapper: wrapperFor('windows'),
    })
    expect(registered()).toEqual(['Mod+Y'])
    press('y', { ctrlKey: true })
    expect(callback).toHaveBeenCalledTimes(1)
  })

  it('keeps one registration when the same object is passed inline', () => {
    const { rerender } = renderHook(
      () => useHotkey({ default: 'Mod+Y', mac: 'Mod+Shift+Z' }, () => {}),
      { wrapper: wrapperFor('mac') },
    )
    const [id] = HotkeyManager.getInstance().registrations.state.keys()
    rerender()
    expect([...HotkeyManager.getInstance().registrations.state.keys()]).toEqual(
      [id],
    )
  })

  it('takes a platform option over the provider', () => {
    renderHook(() => useHotkey(redo, () => {}, { platform: 'linux' }), {
      wrapper: wrapperFor('mac'),
    })
    expect(registered()).toEqual(['Mod+Y'])
  })

  it('registers nothing where the platform is set to null', () => {
    renderHook(() => useHotkey({ default: null, mac: 'Mod+,' }, () => {}), {
      wrapper: wrapperFor('windows'),
    })
    expect(registered()).toEqual([])
  })

  it('registers each row of useHotkeys for the platform', () => {
    renderHook(
      () =>
        useHotkeys([
          { hotkey: redo, callback: () => {}, options: { requireReset: true } },
          { hotkey: 'Mod+S', callback: () => {} },
          {
            hotkey: { default: ['G', 'B'], mac: ['G', 'P'] },
            callback: () => {},
            options: { timeout: 500 },
          },
        ]),
      { wrapper: wrapperFor('mac') },
    )
    expect(registered()).toEqual(['Mod+Shift+Z', 'Mod+S', ['G', 'P']])
  })

  it('formats the entry for the provider platform', () => {
    const format = (platform: HotkeyPlatform) =>
      renderHook(
        () => [useFormatForDisplay()(redo), useFormatForAria()(redo)],
        { wrapper: wrapperFor(platform) },
      ).result.current
    expect(format('windows')).toEqual(['Ctrl+Y', undefined])
    expect(format('mac')).toEqual(['⇧ ⌘ Z', undefined])
  })

  it('announces the entry once it is registered', () => {
    const { result } = renderHook(
      () => {
        useHotkey(redo, () => {})
        return useFormatForAria()(redo)
      },
      { wrapper: wrapperFor('mac') },
    )
    expect(result.current).toBe('Shift+Meta+Z')
  })

  it('registers an app hotkey for the provider platform', () => {
    const callback = vi.fn()
    const { result } = renderHook(
      () => {
        useHotkey(appHotkeys['edit.redo'], callback)
        useHotkey(appHotkeys['app.preferences'], () => {})
        return useAppHotkeyList()
      },
      { wrapper: wrapperFor('windows') },
    )
    expect(registered()).toEqual(['Mod+Y'])
    expect(
      result.current.map((item) => [item.appHotkey.id, item.status]),
    ).toEqual([
      ['edit.redo', 'active'],
      ['app.preferences', 'unbound'],
    ])
    press('y', { ctrlKey: true })
    expect(callback).toHaveBeenCalledTimes(1)
  })

  it('types the callback and the options by the kind of the entries', () => {
    renderHook(() => {
      useHotkey(
        { default: 'Mod+Y', mac: 'Mod+Shift+Z' },
        (_event, context) => {
          expectTypeOf(context).toEqualTypeOf<HotkeyChordCallbackContext>()
        },
        { requireReset: true },
      )
      useHotkey(
        { default: ['G', 'B'], mac: ['G', 'P'], linux: null },
        (_event, context) => {
          expectTypeOf(context).toEqualTypeOf<HotkeySequenceCallbackContext>()
        },
        { timeout: 500 },
      )
      // @ts-expect-error timeout applies only to sequences
      useHotkey({ default: 'Mod+Y', mac: 'Mod+J' }, () => {}, { timeout: 1 })
      // @ts-expect-error not a hotkey
      useHotkey({ default: 'Mdo+Y', mac: 'Mod+J' }, () => {})
      // @ts-expect-error there is no default
      useHotkey({ mac: 'Mod+J', windows: 'Mod+Y', linux: 'Mod+Y' }, () => {})
      // @ts-expect-error a chord object can't name a platform
      useHotkey({ key: 'S', mod: true, mac: 'Mod+S' }, () => {})
      // @ts-expect-error a platform object can't name a key
      useHotkey({ default: 'Mod+Y', mac: 'Mod+J', key: 'S' }, () => {})
      // @ts-expect-error macos is not a platform
      useHotkey({ default: 'Mod+Y', macos: 'Mod+J' }, () => {})
      // A conditional hotkey reports on the call.
      // @ts-expect-error macos is not a platform
      useHotkey(
        Math.random() ? { default: 'Mod+Y', macos: 'Mod+J' } : 'Mod+S',
        () => {},
      )
      useHotkey(Math.random() ? redo : 'Mod+S', () => {})
      // Each error is reported on the hotkey, not on the call.
      useHotkey(
        {
          default: 'Mod+Y',
          // @ts-expect-error macos is not a platform
          macos: 'Mod+J',
        },
        () => {},
      )
      useHotkey(
        // @ts-expect-error not a hotkey
        { default: 'Mod+E', windows: 'Control+Ed', linux: 'Control+E' },
        () => {},
        { requireReset: true },
      )
      // @ts-expect-error shfit is not a modifier
      useHotkey({ key: 'S', shfit: true }, () => {})
      useHotkey(redo as RegisterableHotkey, (_event, context) => {
        expectTypeOf(context).toEqualTypeOf<HotkeyCallbackContext>()
      })
      useHotkey(appHotkeys['edit.redo'], () => {}, { requireReset: true })
      // @ts-expect-error timeout applies only to sequences
      useHotkey(appHotkeys['edit.redo'], () => {}, { timeout: 1 })
    })
  })
})
