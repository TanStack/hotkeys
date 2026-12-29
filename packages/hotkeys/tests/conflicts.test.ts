import { keydown, keyup } from '@tanstack/hotkeys-test-utils'
import { afterEach, expect, it, vi } from 'vitest'
import { managerRef } from '../src/_manager-ref'
import { findHotkeyConflicts } from '../src/conflicts'
import { HotkeyManager } from '../src/hotkey-manager'
import { HotkeyRecorder } from '../src/hotkey-recorder'

afterEach(() => {
  HotkeyManager.resetInstance()
  document.body.replaceChildren()
})

it('checks conflicts without creating a manager', () => {
  HotkeyManager.resetInstance()
  expect(findHotkeyConflicts('Mod+S')).toEqual([])
  // Recorders reach the registry through this ref, not by importing the manager.
  expect(managerRef.current).toBeNull()
})
it('resolves aliases, disabled state and exclusions', () => {
  const manager = HotkeyManager.getInstance()
  const handle = manager.register('Control+S', vi.fn(), { platform: 'windows' })
  expect(manager.isRegistered('Mod+S')).toBe(true)
  expect(findHotkeyConflicts('Mod+S', { platform: 'windows' })).toHaveLength(1)
  expect(
    findHotkeyConflicts('Mod+S', {
      platform: 'windows',
      excludeIds: [handle.id],
    }),
  ).toEqual([])
  handle.setOptions({ enabled: false })
  expect(findHotkeyConflicts('Mod+S', { platform: 'windows' })).toEqual([])
  expect(
    findHotkeyConflicts('Mod+S', {
      platform: 'windows',
      includeDisabled: true,
    }),
  ).toHaveLength(1)
})
it('finds conflicts for a bracketed key that is not a code', () => {
  // '[1]' parses as the key '[1]'; parsing that result again would throw.
  const manager = HotkeyManager.getInstance()
  manager.register('Control+[1]' as never, vi.fn(), { platform: 'windows' })
  expect(
    findHotkeyConflicts('Control+[1]' as never, { platform: 'windows' }),
  ).toHaveLength(1)
})
it('allows disjoint targets and finds overlapping targets', () => {
  const a = document.createElement('div'),
    b = document.createElement('div'),
    child = document.createElement('div')
  a.append(child)
  document.body.append(a, b)
  HotkeyManager.getInstance().register('Alt+[KeyS]', vi.fn(), { target: a })
  expect(findHotkeyConflicts('Alt+[KeyS]', { target: b })).toEqual([])
  expect(findHotkeyConflicts('Alt+[KeyS]', { target: child })).toHaveLength(1)
  expect(findHotkeyConflicts('Alt+[KeyS]')).toHaveLength(1)
  expect(
    findHotkeyConflicts('Alt+[KeyS]', { target: b, scope: 'all' }),
  ).toHaveLength(1)
  expect(findHotkeyConflicts('Alt+[KeyS]', { eventType: 'keyup' })).toEqual([])
})
it('finds sequence prefix conflicts in both directions', () => {
  HotkeyManager.getInstance().register(['[KeyG]', '[KeyG]'], vi.fn())
  expect(findHotkeyConflicts('[KeyG]')).toHaveLength(1)
  expect(findHotkeyConflicts(['[KeyG]', '[KeyG]', '[KeyD]'])).toHaveLength(1)
  expect(findHotkeyConflicts(['[KeyG]', '[KeyD]'])).toEqual([])
  HotkeyManager.getInstance().register('[KeyX]', vi.fn())
  expect(findHotkeyConflicts(['[KeyX]', '[KeyD]'])).toHaveLength(1)
})
it('finds nothing for an empty sequence', () => {
  HotkeyManager.getInstance().register('K', () => {})
  expect(findHotkeyConflicts([] as never)).toEqual([])
})
it('throws for an invalid candidate while nothing is registered', () => {
  expect(() => findHotkeyConflicts({ key: '[KeyS]' } as never)).toThrow(
    'code field',
  )
})
it('treats a window as overlapping its own document only', () => {
  const frame = document.body.appendChild(document.createElement('iframe'))
  HotkeyManager.getInstance().register('K', () => {}, { target: window })
  expect(findHotkeyConflicts('K', { target: document })).toHaveLength(1)
  expect(findHotkeyConflicts('K', { target: window })).toHaveLength(1)
  expect(findHotkeyConflicts('K', { target: frame.contentDocument! })).toEqual(
    [],
  )
})
it('applies a custom exclusion to the registration view', () => {
  const handle = HotkeyManager.getInstance().register('K', () => {})
  const exclude = vi.fn(({ id }: { id: string }) => id === handle.id)
  expect(findHotkeyConflicts('K', { exclude })).toEqual([])
  expect(exclude).toHaveBeenCalledOnce()
})
it('excludes alternate registrations when excluding their primary handle id', () => {
  const manager = HotkeyManager.getInstance()
  const handle = manager.register(
    {
      default: 'Mod+Y',
      alternates: [
        'Mod+Shift+Z',
        ['G', 'R'],
        { default: 'F4', windows: 'Control+Shift+Y' },
      ],
    },
    vi.fn(),
    { platform: 'windows' },
  )
  expect(
    findHotkeyConflicts('Mod+Shift+Z', { platform: 'windows' }),
  ).toHaveLength(1)
  expect(
    findHotkeyConflicts('Mod+Shift+Z', {
      platform: 'windows',
      excludeIds: [handle.id],
    }),
  ).toEqual([])
  expect(
    findHotkeyConflicts(['G', 'R'], {
      platform: 'windows',
      excludeIds: [handle.id],
    }),
  ).toEqual([])
  expect(
    findHotkeyConflicts('G', {
      platform: 'windows',
      excludeIds: [handle.id],
    }),
  ).toEqual([])
  expect(
    findHotkeyConflicts('Control+Shift+Y', {
      platform: 'windows',
      excludeIds: [handle.id],
    }),
  ).toEqual([])
})
it('excludes only an alternate by its own id and keeps unrelated conflicts', () => {
  const manager = HotkeyManager.getInstance()
  const handle = manager.register(
    { default: 'Mod+Y', alternates: ['Mod+Shift+Z'] },
    vi.fn(),
    { platform: 'windows' },
  )
  const alternate = [...manager.registrations.state.values()].find(
    (registration) => registration.alternateOf === handle.id,
  )!
  expect(
    findHotkeyConflicts('Mod+Shift+Z', {
      platform: 'windows',
      excludeIds: [alternate.id],
    }),
  ).toEqual([])
  expect(
    findHotkeyConflicts('Mod+Y', {
      platform: 'windows',
      excludeIds: [alternate.id],
    }),
  ).toHaveLength(1)

  const unrelated = manager.register('Mod+Shift+Z', vi.fn(), {
    platform: 'windows',
    conflictBehavior: 'allow',
  })
  const otherPrimary = manager.register(
    { default: 'Mod+R', alternates: ['Mod+Shift+Z'] },
    vi.fn(),
    { platform: 'windows', conflictBehavior: 'allow' },
  )
  const otherAlternate = Array.from(manager.registrations.state.values()).find(
    (registration) => registration.alternateOf === otherPrimary.id,
  )!
  const conflicts = findHotkeyConflicts('Mod+Shift+Z', {
    platform: 'windows',
    excludeIds: [handle.id],
  })
  expect(conflicts.map((conflict) => conflict.registration.id)).toEqual([
    unrelated.id,
    otherAlternate.id,
  ])
})
it('lets HotkeyRecorder accept an alternate when detectConflicts excludes the handle id', () => {
  const manager = HotkeyManager.getInstance()
  const handle = manager.register(
    { default: 'Mod+Y', alternates: ['Mod+Shift+Z'] },
    vi.fn(),
    { platform: 'windows' },
  )
  const onRecord = vi.fn()
  const onReject = vi.fn()
  const recorder = new HotkeyRecorder({
    platform: 'windows',
    detectConflicts: { excludeIds: [handle.id] },
    onRecord,
    onReject,
  })
  try {
    recorder.start()
    keydown({
      key: 'Z',
      code: 'KeyZ',
      ctrlKey: true,
      shiftKey: true,
      target: document,
    })
    keyup({
      key: 'Z',
      code: 'KeyZ',
      ctrlKey: true,
      shiftKey: true,
      target: document,
    })
    expect(onReject).not.toHaveBeenCalled()
    expect(onRecord).toHaveBeenCalledWith('Mod+Shift+Z', expect.anything())
  } finally {
    recorder.destroy()
  }
})
