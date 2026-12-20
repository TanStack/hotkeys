import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  HotkeyManager,
  KeyStateTracker,
  getHotkeyManager,
  getKeyStateTracker,
  matchesKeyboardEvent,
} from '../src'

afterEach(() => {
  HotkeyManager.resetInstance()
  KeyStateTracker.resetInstance()
  document.body.replaceChildren()
  vi.restoreAllMocks()
})

const press = (key: string, target: EventTarget = document.body) =>
  target.dispatchEvent(
    new KeyboardEvent('keydown', {
      key,
      code: `Key${key.toUpperCase()}`,
      bubbles: true,
      cancelable: true,
    }),
  )

describe('a manager kept after resetInstance', () => {
  it('can be destroyed again without touching the current manager', () => {
    const old = getHotkeyManager()
    HotkeyManager.resetInstance()
    const callback = vi.fn()
    const handle = getHotkeyManager().register('K', callback)
    const release = getHotkeyManager().activateScope('dialog')

    old.destroy()

    expect(handle.isActive).toBe(true)
    expect(getHotkeyManager().isScopeActive('dialog')).toBe(true)
    press('k')
    expect(callback).toHaveBeenCalledOnce()
    release()
  })

  it('keeps its registrations and scopes apart from the current manager', () => {
    const old = getHotkeyManager()
    HotkeyManager.resetInstance()
    const current = getHotkeyManager()

    const handle = old.register('J', vi.fn())
    old.activateScope('dialog')

    expect(old.getRegistrationCount()).toBe(1)
    expect(old.registrations.state.has(handle.id)).toBe(true)
    expect(current.getRegistrationCount()).toBe(0)
    expect(current.isRegistered('J')).toBe(false)
    expect(old.isScopeActive('dialog')).toBe(true)
    expect(current.isScopeActive('dialog')).toBe(false)
    old.destroy()
  })

  it('leaves the character key setting of the current manager alone', () => {
    const old = getHotkeyManager()
    HotkeyManager.resetInstance()
    const current = getHotkeyManager()
    old.setSuspendCharacterKeys(true)
    expect(current.characterKeySetting.store.state).toBe(false)
    expect(current.scopes.state.characterKeysSuspended).toBe(false)
  })
})

it('destroys an old key tracker without stopping the current one', () => {
  const old = getKeyStateTracker()
  KeyStateTracker.resetInstance()
  const current = getKeyStateTracker()
  old.destroy()
  press('a')
  expect(current.getHeldKeys()).toEqual(['A'])
  expect(old.getHeldKeys()).toEqual([])
})

it('works again after destroy on the same manager', () => {
  const manager = getHotkeyManager()
  manager.register('K', vi.fn())
  manager.destroy()
  const callback = vi.fn()
  manager.register('K', callback)
  press('k')
  expect(callback).toHaveBeenCalledOnce()
})

it('removes every listener it added to each window', () => {
  const frame = document.body.appendChild(document.createElement('iframe'))
  const targets: Array<Window | Document | HTMLElement> = [
    window,
    document,
    document.body,
    frame.contentWindow as Window,
    frame.contentDocument!,
  ]
  const live = new Set<string>()
  targets.forEach((target, index) => {
    const name = (type: string, listener: unknown, options: unknown) => {
      const capture =
        typeof options === 'object' && options
          ? !!(options as AddEventListenerOptions).capture
          : !!options
      return `${index} ${type} ${capture} ${ids.get(listener) ?? ids.set(listener, ids.size).size}`
    }
    const ids = new Map<unknown, number>()
    const add = target.addEventListener.bind(target)
    const remove = target.removeEventListener.bind(target)
    vi.spyOn(target, 'addEventListener').mockImplementation(((
      type: string,
      listener: EventListener,
      options: unknown,
    ) => {
      if (type.startsWith('key')) {
        if (!ids.has(listener)) ids.set(listener, ids.size)
        live.add(name(type, listener, options))
      }
      add(type, listener, options as boolean)
    }) as never)
    vi.spyOn(target, 'removeEventListener').mockImplementation(((
      type: string,
      listener: EventListener,
      options: unknown,
    ) => {
      live.delete(name(type, listener, options))
      remove(type, listener, options as boolean)
    }) as never)
  })
  const manager = getHotkeyManager()
  for (const target of targets) {
    manager.register('K', vi.fn(), { target: target as never })
    manager.register('J', vi.fn(), { target: target as never, capture: true })
  }
  expect(live.size).toBeGreaterThan(targets.length)
  manager.destroy()
  expect([...live]).toEqual([])
})

it('matches events without getModifierState', () => {
  const event = {
    type: 'keydown',
    key: 's',
    code: 'KeyS',
    ctrlKey: true,
    shiftKey: false,
    altKey: false,
    metaKey: false,
  } as KeyboardEvent
  for (const platform of ['mac', 'windows', 'linux'] as const) {
    expect(matchesKeyboardEvent(event, 'Control+S', platform)).toBe(true)
  }
})

it('reads callback changes made by a subscriber before it fires', () => {
  const manager = getHotkeyManager()
  const first = vi.fn()
  const second = vi.fn()
  const handle = manager.register('K', first)
  const { unsubscribe } = manager.registrations.subscribe(() => {
    handle.callback = second
  })
  press('k')
  unsubscribe()
  expect(first.mock.calls.length + second.mock.calls.length).toBe(1)
  expect(second).toHaveBeenCalledOnce()
})
