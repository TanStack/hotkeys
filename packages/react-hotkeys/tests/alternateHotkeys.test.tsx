// @vitest-environment happy-dom

import { HotkeyManager, defineAppHotkeys } from '@tanstack/hotkeys'
import { act, renderHook } from '@testing-library/react'
import React from 'react'
import { afterEach, describe, expect, expectTypeOf, it, vi } from 'vitest'
import { HotkeysProvider } from '../src/HotkeysProvider'
import { useAppHotkeyList } from '../src/useAppHotkeys'
import { useFormatForDisplay } from '../src/useFormatForDisplay'
import { useHotkey } from '../src/useHotkey'
import { useHotkeyHint } from '../src/useHotkeyHint'
import { useHotkeys } from '../src/useHotkeys'
import type {
  AppHotkey,
  Hotkey,
  HotkeyCallback,
  HotkeyCallbackContext,
  HotkeyChord,
  HotkeyChordCallbackContext,
  HotkeyPlatform,
  HotkeySequenceCallbackContext,
  RegisterableHotkey,
} from '@tanstack/hotkeys'
import type { ReactNode } from 'react'

const redo = {
  default: 'Mod+Y',
  mac: 'Mod+Shift+Z',
  alternates: [{ default: 'Mod+Shift+Z', mac: null }],
} as const

const appHotkeys = defineAppHotkeys({
  'edit.redo': { hotkey: redo },
  'media.toggle': { hotkey: { default: 'Space', alternates: ['K'] } },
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

describe('a hotkey with alternates', () => {
  it('fires for the primary and for each alternate', () => {
    const callback = vi.fn()
    renderHook(() =>
      useHotkey({ default: 'Space', alternates: ['K', ['G', 'P']] }, callback),
    )
    expect(registered()).toEqual(['Space', 'K', ['G', 'P']])
    press(' ')
    press('k')
    press('g')
    press('p')
    expect(callback.mock.calls.map((call) => call[1].hotkey)).toEqual([
      'Space',
      'K',
      ['G', 'P'],
    ])
  })

  it('resolves the alternates on the provider platform', () => {
    const windows = renderHook(() => useHotkey(redo, () => {}), {
      wrapper: wrapperFor('windows'),
    })
    expect(registered()).toEqual(['Mod+Y', 'Mod+Shift+Z'])
    windows.unmount()
    expect(registered()).toEqual([])

    renderHook(() => useHotkey(redo, () => {}), { wrapper: wrapperFor('mac') })
    expect(registered()).toEqual(['Mod+Shift+Z'])
  })

  it('applies the options and the latest callback to every hotkey', () => {
    const first = vi.fn()
    const second = vi.fn()
    const { rerender } = renderHook(
      ({ enabled, callback }) =>
        useHotkey({ default: 'Space', alternates: ['K'] }, callback, {
          enabled,
        }),
      { initialProps: { enabled: false, callback: first } },
    )
    press(' ')
    press('k')
    expect(first).not.toHaveBeenCalled()

    rerender({ enabled: true, callback: second })
    press(' ')
    press('k')
    expect(first).not.toHaveBeenCalled()
    expect(second).toHaveBeenCalledTimes(2)
  })

  it('registers again when the alternates change', () => {
    const { rerender } = renderHook(
      ({ alternate }: { alternate: 'K' | 'J' }) =>
        useHotkey({ default: 'Space', alternates: [alternate] }, () => {}),
      { initialProps: { alternate: 'K' } },
    )
    expect(registered()).toEqual(['Space', 'K'])
    rerender({ alternate: 'J' })
    expect(registered()).toEqual(['Space', 'J'])
  })

  it('registers alternates through useHotkeys and app hotkeys', () => {
    const callback = vi.fn()
    const { result } = renderHook(
      () => {
        useHotkeys([
          { hotkey: appHotkeys['media.toggle'], callback },
          {
            hotkey: { default: 'Mod+K', alternates: ['/'] },
            callback: () => {},
          },
        ])
        return useAppHotkeyList()
      },
      { wrapper: wrapperFor('windows') },
    )
    expect(registered()).toEqual(['Space', 'K', 'Mod+K', '/'])
    expect(
      result.current.find((item) => item.appHotkey.id === 'media.toggle')!
        .status,
    ).toBe('active')
    press('k')
    expect(callback).toHaveBeenCalledTimes(1)
  })

  it('shows a hint only while the hotkey its label shows is registered', () => {
    const hotkey = { default: 'Control+K', alternates: ['Alt+J'] } as const
    const options = { platform: 'windows' } as const
    const manager = HotkeyManager.getInstance()
    // Only the alternate is registered.
    manager.register('Alt+J', () => {}, options)
    const { result } = renderHook(() =>
      useHotkeyHint(hotkey, { ...options, delay: 0 }),
    )
    act(() => {
      document.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Control', ctrlKey: true }),
      )
    })
    expect(result.current).toBe(false)
    let handle: ReturnType<typeof manager.register>
    act(() => {
      handle = manager.register('Control+K', () => {}, options)
    })
    expect(result.current).toBe(true)
    // It goes away again with the registration, while Control is still held.
    act(() => handle.unregister())
    expect(result.current).toBe(false)
    act(() => {
      document.dispatchEvent(new KeyboardEvent('keyup', { key: 'Control' }))
    })
  })

  it('labels the primary', () => {
    const { result } = renderHook(() => useFormatForDisplay(), {
      wrapper: wrapperFor('windows'),
    })
    expect(result.current(redo)).toBe('Ctrl+Y')
    expect(result.current({ default: 'Mod+K', alternates: ['/'] })).toBe(
      'Ctrl+K',
    )
  })

  it('types the callback and the options by every hotkey', () => {
    renderHook(() => {
      useHotkey(
        { default: 'Space', alternates: ['K', 'MediaPlayPause'] },
        (_event, context) => {
          expectTypeOf(context).toEqualTypeOf<HotkeyChordCallbackContext>()
        },
        { requireReset: true },
      )
      useHotkey(
        { default: ['G', 'G'], alternates: [['G', 'T']] },
        (_event, context) => {
          expectTypeOf(context).toEqualTypeOf<HotkeySequenceCallbackContext>()
        },
        { timeout: 500 },
      )
      useHotkey(
        {
          default: 'Mod+K',
          alternates: ['/', { key: 'F', mod: true }, ['G', 'S']],
        },
        (_event, context) => {
          expectTypeOf(context).toEqualTypeOf<HotkeyCallbackContext>()
        },
        { timeout: 500, requireReset: true },
      )
      useHotkey(redo, (_event, context) => {
        expectTypeOf(context).toEqualTypeOf<HotkeyChordCallbackContext>()
      })
      useHotkey(
        { default: 'Space', alternates: ['K'] },
        () => {},
        // @ts-expect-error timeout applies only to sequences
        { timeout: 500 },
      )
      useHotkey(appHotkeys['media.toggle'], () => {}, { requireReset: true })
      // @ts-expect-error timeout applies only to sequences
      useHotkey(appHotkeys['media.toggle'], () => {}, { timeout: 1 })
    })
  })

  it('compiles in a wrapper whose hotkey is a type parameter', () => {
    function useWrapped<const T extends RegisterableHotkey>(
      hotkey: T,
      callback: HotkeyCallback,
    ) {
      useHotkey(hotkey, callback, { enabled: true })
    }
    function useUserHotkey<T extends Hotkey>(
      hotkey: T | undefined,
      callback: HotkeyCallback,
    ) {
      useHotkey(hotkey, callback)
      // @ts-expect-error a wrapper takes only the options every kind shares
      useHotkey(hotkey, callback, { timeout: 500 })
    }
    // A hotkey built around a type parameter.
    function useWithEntry<T extends HotkeyChord>(hotkey: T) {
      useHotkey({ default: hotkey, mac: 'Mod+K' }, () => {})
      useHotkey({ default: 'X', alternates: [hotkey] }, () => {})
      useHotkey(['G', hotkey], () => {})
      useHotkey(
        // @ts-expect-error macos is not a platform
        { default: hotkey, macos: 'Mod+K' },
        () => {},
      )
    }
    function useWrappedApp<T extends AppHotkey>(hotkey: T) {
      useHotkey(hotkey, (_event, context) => {
        const wide: HotkeyCallbackContext = context
        return wide
      })
    }
    // A hotkey that is generic without being a bare type parameter.
    const shortcuts = {
      save: 'Mod+S',
      open: 'Mod+O',
      top: ['G', 'G'],
    } as const
    function useShortcut<TName extends keyof typeof shortcuts>(name: TName) {
      useHotkey(shortcuts[name], () => {})
      return useHotkeyHint(shortcuts[name], { delay: 0 })
    }
    function useAppShortcut<TId extends keyof typeof appHotkeys>(id: TId) {
      useHotkey(appHotkeys[id], () => {})
    }
    function useModKey<TKey extends 'S' | 'Z'>(key: TKey) {
      useHotkey(`Mod+${key}`, () => {})
    }
    function useFromProps<T extends Hotkey>(props: Readonly<{ hotkey: T }>) {
      useHotkey(props.hotkey, () => {})
    }
    expect(useShortcut).toBeTypeOf('function')
    expect(useAppShortcut).toBeTypeOf('function')
    expect(useModKey).toBeTypeOf('function')
    expect(useFromProps).toBeTypeOf('function')
    expect(useWrapped).toBeTypeOf('function')
    expect(useUserHotkey).toBeTypeOf('function')
    expect(useWithEntry).toBeTypeOf('function')
    expect(useWrappedApp).toBeTypeOf('function')
  })

  it('rejects an unknown key on a hotkey held in a variable', () => {
    const check = () => {
      const bad = { default: 'Mod+Y', macos: 'Mod+J' } as const
      // @ts-expect-error macos is not a platform
      useHotkey(bad, () => {})
      // The error stays on the hotkey when an option is passed too.
      useHotkey(
        // @ts-expect-error macos is not a platform
        bad,
        () => {},
        { requireReset: true },
      )
      const badAlternate = {
        default: 'X',
        alternates: [{ default: 'K', macos: 'J' }],
      } as const
      // @ts-expect-error macos is not a platform
      useHotkey(badAlternate, () => {})
      const good = { default: 'Mod+Y', mac: 'Mod+Shift+Z' } as const
      useHotkey(good, () => {}, { requireReset: true })
      // The hint hook checks the same way.
      // @ts-expect-error macos is not a platform
      useHotkeyHint(bad)
      // @ts-expect-error macos is not a platform
      useHotkeyHint({ default: 'Mod+Y', macos: 'Mod+J' })
      useHotkeyHint(good)
    }
    expect(check).toBeTypeOf('function')
  })

  it('rejects an invalid hotkey object', () => {
    const check = () => {
      // @ts-expect-error `default` is required
      useHotkey({ alternates: ['K'] }, () => {})
      // @ts-expect-error `default` is required
      useHotkey({}, () => {})
      // @ts-expect-error `alternates` must be an array
      useHotkey({ default: 'X', alternates: 'K' }, () => {})
      // @ts-expect-error not a hotkey
      useHotkey({ default: 'X', alternates: ['Mdo+K'] }, () => {})
      useHotkey(
        // @ts-expect-error an alternate can't have its own alternates
        { default: 'X', alternates: [{ default: 'K', alternates: ['J'] }] },
        () => {},
      )
      useHotkey(
        // @ts-expect-error an alternate per platform needs a default
        { default: 'X', alternates: [{ mac: 'K' }] },
        () => {},
      )
      useHotkey(
        {
          default: 'X',
          // @ts-expect-error macos is not a platform
          alternates: [{ default: 'K', macos: 'J' }],
        },
        () => {},
      )
      // @ts-expect-error a chord object can't have alternates
      useHotkey({ key: 'S', alternates: ['K'] }, () => {})
      useHotkeys([
        // @ts-expect-error `default` is required
        { hotkey: { alternates: ['K'] }, callback: () => {} },
        // @ts-expect-error not a hotkey
        { hotkey: { default: 'X', alternates: ['Mdo+K'] }, callback: () => {} },
        {
          hotkey: { default: 'Space', alternates: ['K', ['G', 'P']] },
          callback: () => {},
          // Mixed chords and sequences take both kinds' options.
          options: { timeout: 500, requireReset: true },
        },
      ])
    }
    expect(check).toBeTypeOf('function')
  })
})
