import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  HotkeyManager,
  HotkeyRecorder,
  KeyStateTracker,
  formatForDisplay,
  getHotkeyManager,
  getKeyStateTracker,
} from '../src'

afterEach(() => {
  HotkeyManager.resetInstance()
  KeyStateTracker.resetInstance()
})

const press = (key: string, code: string) =>
  document.body.dispatchEvent(
    new KeyboardEvent('keydown', {
      key,
      code,
      bubbles: true,
      cancelable: true,
    }),
  )

describe('display parts', () => {
  // The last part of a chord is its key, even when it names a modifier.
  it.each([
    ['Shift+Option', 'mac', '⇧ ⌥'],
    ['Shift+ctrl', 'mac', '⇧ ⌃'],
    ['Shift+mod', 'windows', 'Shift+Ctrl'],
    ['Shift+Ctrl', 'linux', 'Shift+Ctrl'],
    ['Shift+Control', 'linux', 'Ctrl+Shift'],
  ] as const)('formats %s on %s', (hotkey, platform, display) => {
    expect(formatForDisplay(hotkey as never, { platform })).toBe(display)
  })

  it('formats chord objects whose key holds a plus sign', () => {
    const key = (value: string) => ({ key: value, ctrl: true }) as never
    expect(formatForDisplay(key('+'), { platform: 'windows' })).toBe('Ctrl++')
    expect(formatForDisplay(key('a+b'), { platform: 'mac' })).toBe('⌃ a b')
  })

  it.each([
    ['mac', ['M+S', 'M+S', 'C+S']],
    ['windows', ['C+S', 'M+S', 'C+S']],
  ] as const)(
    'labels Mod as the modifier it resolves to on %s',
    (platform, labels) => {
      const keyLabels = { Mod: 'Main', Meta: 'M', Control: 'C' }
      const options = { platform, useSymbols: false, keyLabels }
      expect([
        formatForDisplay('Mod+S', options),
        formatForDisplay('Meta+S', options),
        formatForDisplay('Control+S', options),
      ]).toEqual(labels)
    },
  )
})

it('calls the onClear a subscriber set while recording stopped', () => {
  const first = vi.fn()
  const second = vi.fn()
  const recorder = new HotkeyRecorder({ onRecord: vi.fn(), onClear: first })
  recorder.start()
  const { unsubscribe } = recorder.store.subscribe((state) => {
    if (!state.isRecording) recorder.setOptions({ onClear: second })
  })
  press('Backspace', 'Backspace')
  unsubscribe()
  recorder.destroy()
  expect(first).not.toHaveBeenCalled()
  expect(second).toHaveBeenCalledOnce()
})

it('tracks a key named __proto__ like any other', () => {
  const { store } = getKeyStateTracker()
  press('__proto__', 'KeyA')
  press('__proto__', 'KeyA')
  expect(store.state.heldKeys).toEqual(['__proto__'])
  expect(Object.entries(store.state.heldCodes)).toEqual([['__proto__', 'KeyA']])
})

it('keeps scope checks in step with the published scopes after destroy', () => {
  const manager = getHotkeyManager()
  const release = manager.activateScope('dialog', { exclusive: true })
  manager.destroy()
  expect(manager.isScopeActive('dialog')).toBe(
    manager.scopes.state.active.includes('dialog'),
  )
  release()
  expect(manager.isScopeActive('dialog')).toBe(false)
  expect(manager.scopes.state).toMatchObject({ active: [], exclusive: null })
})

it('keeps the handle property order and names the alternate that fired', () => {
  const callback = vi.fn()
  const handle = getHotkeyManager().register(
    { default: 'K', alternates: ['J'] },
    callback,
  )
  expect(Object.keys(handle)).toEqual([
    'id',
    'unregister',
    'callback',
    'setOptions',
    'trigger',
    'isActive',
  ])
  press('j', 'KeyJ')
  expect(callback.mock.calls[0]![1]).toMatchObject({
    kind: 'chord',
    hotkey: 'J',
  })
})
