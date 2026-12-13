import { describe, expect, it, vi } from 'vitest'
import { createSetting } from '../src/_setting'

type Mode = 'off' | 'on' | 'extra'

describe('createSetting', () => {
  it('sets a value or updates it from the current one', () => {
    const setting = createSetting<Mode>('off')
    setting.set('on')
    expect(setting.store.state).toBe('on')
    setting.set((value) => (value === 'on' ? 'extra' : 'off'))
    expect(setting.store.state).toBe('extra')
  })

  it('uses the last write, from a setter or a provider', () => {
    const setting = createSetting<Mode>('off')
    const provider = {}
    setting.hold(provider, 'on')
    expect(setting.store.state).toBe('on')
    setting.set('extra')
    expect(setting.store.state).toBe('extra')
    setting.hold(provider, 'off')
    expect(setting.store.state).toBe('off')
  })

  it('returns to the write before when a provider withdraws its own', () => {
    const setting = createSetting<Mode>('off')
    const root = {}
    const dialog = {}
    setting.hold(root, 'on')
    setting.hold(dialog, 'extra')
    setting.hold(dialog, undefined)
    expect(setting.store.state).toBe('on')
    setting.hold(root, undefined)
    expect(setting.store.state).toBe('off')
  })

  it('keeps a later write when an earlier provider withdraws', () => {
    const setting = createSetting<Mode>('off')
    const provider = {}
    setting.hold(provider, 'on')
    setting.set('extra')
    setting.hold(provider, undefined)
    expect(setting.store.state).toBe('extra')
  })

  it('treats false as a value, not as a missing one', () => {
    const setting = createSetting<boolean>(false)
    setting.set(true)
    setting.hold({}, false)
    expect(setting.store.state).toBe(false)
  })

  it('calls onSet listeners for a setter that changes the value, only', () => {
    const setting = createSetting<Mode>('off')
    const listener = vi.fn()
    const unsubscribe = setting.onSet(listener)
    setting.hold({}, 'on')
    expect(listener).not.toHaveBeenCalled()
    setting.set('on')
    expect(listener).not.toHaveBeenCalled()
    setting.set('extra')
    expect(listener.mock.calls).toEqual([['extra']])
    unsubscribe()
    setting.set('off')
    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('keeps calling a listener that another provider passed too', () => {
    const setting = createSetting<Mode>('off')
    const listener = vi.fn()
    const unsubscribe = setting.onSet(listener)
    setting.onSet(listener)
    unsubscribe()
    unsubscribe()
    setting.set('on')
    expect(listener).toHaveBeenCalledTimes(1)
  })
})
