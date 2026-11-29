import { keydown, keyup } from '@tanstack/hotkeys-test-utils'
import { afterEach, describe, expect, expectTypeOf, it, vi } from 'vitest'
import { prepareHotkeyDefinitions } from '../src/adapter'
import { defineAppHotkeys } from '../src/app-hotkeys'
import { HotkeyManager, toHotkeyRegistrationView } from '../src/hotkey-manager'
import type {
  HotkeyChordCallbackContext,
  HotkeySequenceCallbackContext,
} from '../src/hotkey.types'

afterEach(() => {
  HotkeyManager.resetInstance()
})

describe('trigger', () => {
  it('runs the callback with the registration context and a synthetic event', () => {
    const manager = HotkeyManager.getInstance()
    const callback = vi.fn()
    const handle = manager.register('Mod+K', callback, { platform: 'windows' })

    expect(handle.trigger()).toBe(true)

    expect(callback).toHaveBeenCalledOnce()
    const [event, context] = callback.mock.calls[0]!
    expect(event).toBeInstanceOf(KeyboardEvent)
    expect(event).toMatchObject({ key: 'K', ctrlKey: true, type: 'keydown' })
    const registration = manager.registrations.state.get(handle.id)!
    expect(context).toEqual({
      kind: 'chord',
      hotkey: 'Mod+K',
      parsedChord: registration.kind === 'chord' && registration.parsedChord,
    })
  })

  it('passes the event it is given', () => {
    const manager = HotkeyManager.getInstance()
    const callback = vi.fn()
    const handle = manager.register('Mod+K', callback)
    const event = new KeyboardEvent('keydown', { key: 'Enter' })

    handle.trigger(event)

    expect(callback.mock.calls[0]![0]).toBe(event)
  })

  it('counts the call and notifies subscribers', () => {
    const manager = HotkeyManager.getInstance()
    const handle = manager.register(['G', 'G'], vi.fn())
    const listener = vi.fn()
    manager.registrations.subscribe(listener)

    handle.trigger()

    const registration = manager.registrations.state.get(handle.id)!
    expect(registration.triggerCount).toBe(1)
    expect(registration.hasFired).toBe(true)
    expect(listener).toHaveBeenCalled()
  })

  it('names the last step of a sequence and its physical code', () => {
    const manager = HotkeyManager.getInstance()
    const callback = vi.fn()
    manager.register(['[KeyG]', 'Alt+[KeyS]'], callback).trigger()

    const [event, context] = callback.mock.calls[0]!
    expect(event).toMatchObject({ code: 'KeyS', key: '', altKey: true })
    expect(context.kind).toBe('sequence')
  })

  it('does nothing while disabled', () => {
    const manager = HotkeyManager.getInstance()
    const callback = vi.fn()
    const handle = manager.register('Mod+K', callback, { enabled: false })

    expect(handle.trigger()).toBe(false)
    expect(callback).not.toHaveBeenCalled()
    expect(manager.registrations.state.get(handle.id)!.triggerCount).toBe(0)
  })

  it('runs while its scope is suspended', () => {
    const manager = HotkeyManager.getInstance()
    const callback = vi.fn()
    const handle = manager.register('Mod+K', callback)
    manager.activateScope('palette', { exclusive: true })

    expect(handle.trigger()).toBe(true)
    expect(callback).toHaveBeenCalledOnce()
  })

  it('runs from a registration view', () => {
    const manager = HotkeyManager.getInstance()
    const callback = vi.fn()
    const handle = manager.register('Mod+K', callback)
    const view = toHotkeyRegistrationView(
      manager.registrations.state.get(handle.id)!,
    )

    expect(view.trigger()).toBe(true)
    expect(callback).toHaveBeenCalledOnce()
  })

  it('runs the latest callback', () => {
    const manager = HotkeyManager.getInstance()
    const first = vi.fn()
    const second = vi.fn()
    const handle = manager.register('Mod+K', first)
    handle.callback = second

    handle.trigger()

    expect(first).not.toHaveBeenCalled()
    expect(second).toHaveBeenCalledOnce()
  })

  it('returns false once unregistered', () => {
    const manager = HotkeyManager.getInstance()
    const callback = vi.fn()
    const handle = manager.register('Mod+K', callback)
    handle.unregister()

    expect(handle.trigger()).toBe(false)
    expect(manager.trigger(handle.id)).toBe(false)
    expect(callback).not.toHaveBeenCalled()
  })

  it('types the callback context by kind', () => {
    const manager = HotkeyManager.getInstance()
    manager.register('Mod+K', (_event, context) => {
      expectTypeOf(context).toEqualTypeOf<HotkeyChordCallbackContext>()
    })
    manager.register(['G', 'H'], (_event, context) => {
      expectTypeOf(context).toEqualTypeOf<HotkeySequenceCallbackContext>()
    })
  })
})

describe('enabled getter', () => {
  it('reads the getter on each key press', () => {
    const manager = HotkeyManager.getInstance()
    const callback = vi.fn()
    let open = false
    manager.register('Escape', callback, { enabled: () => open })

    keydown({ key: 'Escape', target: document })
    expect(callback).not.toHaveBeenCalled()

    open = true
    keydown({ key: 'Escape', target: document })
    expect(callback).toHaveBeenCalledOnce()
  })

  it('reads the getter when triggered and in views', () => {
    const manager = HotkeyManager.getInstance()
    const callback = vi.fn()
    let open = false
    const handle = manager.register('Mod+K', callback, { enabled: () => open })
    const view = () =>
      toHotkeyRegistrationView(manager.registrations.state.get(handle.id)!)

    expect(view().status).toBe('disabled')
    expect(handle.trigger()).toBe(false)

    open = true
    expect(view().status).toBe('active')
    expect(handle.trigger()).toBe(true)
  })

  it('keeps the newest getter without notifying while its result is the same', () => {
    const manager = HotkeyManager.getInstance()
    const handle = manager.register('Mod+K', vi.fn(), { enabled: () => true })
    const listener = vi.fn()
    manager.registrations.subscribe(listener)

    handle.setOptions({ enabled: () => true })

    expect(listener).not.toHaveBeenCalled()
  })

  it('notifies when a new getter changes the result', () => {
    const manager = HotkeyManager.getInstance()
    const handle = manager.register('Mod+K', vi.fn(), { enabled: () => false })
    const listener = vi.fn()
    manager.registrations.subscribe(listener)

    handle.setOptions({ enabled: () => true })

    expect(listener).toHaveBeenCalled()
    expect(handle.trigger()).toBe(true)
  })

  it('does not fire on the key press that turned the getter true', () => {
    const manager = HotkeyManager.getInstance()
    const confirm = vi.fn()
    let open = false
    manager.register(
      'Enter',
      () => {
        open = true
      },
      { target: document.body, stopPropagation: false },
    )
    manager.register('Enter', confirm, {
      enabled: () => open,
      conflictBehavior: 'allow',
    })

    keydown({ key: 'Enter', target: document.body })
    expect(open).toBe(true)
    expect(confirm).not.toHaveBeenCalled()

    keydown({ key: 'Enter', target: document.body })
    expect(confirm).toHaveBeenCalledOnce()
  })

  it('fires a keyup chord whose getter its own keydown turned true, to end a mode', () => {
    const manager = HotkeyManager.getInstance()
    const end = vi.fn()
    let held = false
    manager.register('Space', end, { eventType: 'keyup', enabled: () => held })
    manager.register('Space', () => {
      held = true
    })

    keydown({ key: ' ', code: 'Space', target: document })
    keyup({ key: ' ', code: 'Space', target: document })
    expect(end).toHaveBeenCalledOnce()
  })

  it('treats a throwing getter as disabled and keeps other hotkeys working', () => {
    const manager = HotkeyManager.getInstance()
    const rethrown: Array<() => void> = []
    const microtask = vi
      .spyOn(globalThis, 'queueMicrotask')
      .mockImplementation((task) => rethrown.push(task))
    const error = new Error('broken getter')
    const other = vi.fn()
    try {
      const broken = manager.register('Mod+J', vi.fn(), {
        enabled: () => {
          throw error
        },
      })
      manager.register('Enter', other)

      keydown({ key: 'Enter', target: document })
      expect(other).toHaveBeenCalledOnce()
      expect(broken.trigger()).toBe(false)
      expect(
        toHotkeyRegistrationView(manager.registrations.state.get(broken.id)!)
          .status,
      ).toBe('disabled')
    } finally {
      microtask.mockRestore()
    }
    expect(rethrown.length).toBeGreaterThan(0)
    expect(rethrown[0]).toThrow(error)
  })
})

describe('trigger details', () => {
  it('synthesizes a keyup for a keyup hotkey', () => {
    const manager = HotkeyManager.getInstance()
    const callback = vi.fn()
    manager.register('K', callback, { eventType: 'keyup' }).trigger()
    expect(callback.mock.calls[0]![0].type).toBe('keyup')
  })

  it('names the physical code of a chord without inventing a key', () => {
    const manager = HotkeyManager.getInstance()
    const callback = vi.fn()
    manager.register('Alt+[KeyS]', callback).trigger()

    const [event, context] = callback.mock.calls[0]!
    expect(event).toMatchObject({ code: 'KeyS', key: '' })
    expect(context.parsedChord).not.toHaveProperty('key')
  })

  it('ends a sequence in progress', () => {
    const manager = HotkeyManager.getInstance()
    const callback = vi.fn()
    const handle = manager.register(['G', 'G'], callback)
    const view = () =>
      toHotkeyRegistrationView(manager.registrations.state.get(handle.id)!)

    keydown({ key: 'g', target: document })
    expect(view()).toMatchObject({ matchedStepCount: 1 })

    handle.trigger()
    expect(view()).toMatchObject({ matchedStepCount: 0 })

    keydown({ key: 'g', target: document })
    expect(callback).toHaveBeenCalledOnce()
  })
})

describe('call-site meta on app hotkeys', () => {
  const appHotkeys = defineAppHotkeys({
    'list.search': {
      hotkey: 'Shift+F',
      meta: { name: 'Focus search', group: 'Lists' },
    },
  })

  it('merges over the declared meta', () => {
    const [definition] = prepareHotkeyDefinitions([
      {
        hotkey: appHotkeys['list.search'],
        callback: () => {},
        options: { meta: { name: 'Search tables' } },
      },
    ])
    expect(definition?.options?.meta).toEqual({
      name: 'Search tables',
      group: 'Lists',
    })
  })

  it('merges common meta under per-hotkey meta', () => {
    const [definition] = prepareHotkeyDefinitions(
      [
        {
          hotkey: appHotkeys['list.search'],
          callback: () => {},
          options: { meta: { name: 'Search tables' } },
        },
      ],
      { commonOptions: { meta: { description: 'On this page' } } },
    )
    expect(definition?.options?.meta).toEqual({
      name: 'Search tables',
      group: 'Lists',
      description: 'On this page',
    })
  })

  it('merges common and per-hotkey meta without declared meta', () => {
    const plain = defineAppHotkeys({ 'list.find': { hotkey: 'Mod+F' } })
    const [definition] = prepareHotkeyDefinitions(
      [
        {
          hotkey: plain['list.find'],
          callback: () => {},
          options: { meta: { name: 'Find here' } },
        },
      ],
      { commonOptions: { meta: { description: 'On this page' } } },
    )
    expect(definition?.options?.meta).toEqual({
      name: 'Find here',
      description: 'On this page',
    })
  })

  it('keeps the declared meta without call-site meta', () => {
    const [definition] = prepareHotkeyDefinitions([
      { hotkey: appHotkeys['list.search'], callback: () => {} },
    ])
    expect(definition?.options?.meta).toBe(appHotkeys['list.search'].meta)
  })
})
