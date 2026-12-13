import { keydown, keyup } from '@tanstack/hotkeys-test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  DEFAULT_HOTKEY_HINT_DELAY,
  HotkeyManager,
  KeyStateTracker,
  getHotkeyHintStore,
  getHotkeyManager,
  setHotkeyHintMode,
} from '../src'
import { getVisibleHotkeyHints, isHotkeyHintVisible } from '../src/adapter'
import type {
  HotkeyHintMode,
  HotkeyHintOptions,
  RegisterableHotkey,
} from '../src'

const options = { platform: 'windows' as const }
const cleanups: Array<() => void> = []

const down = (key: string, init: KeyboardEventInit = {}) =>
  keydown({ key, ...init, target: document })
const up = (key: string, init: KeyboardEventInit = {}) =>
  keyup({ key, ...init, target: document })
function press(key: string, init: KeyboardEventInit = {}) {
  down(key, init)
  up(key, init)
}

/** Subscribes a hint, as an adapter does, and returns a reader for it. */
function hint(hotkey: RegisterableHotkey, hintOptions: HotkeyHintOptions = {}) {
  const store = getHotkeyHintStore(hintOptions.delay)
  const { unsubscribe } = store.subscribe(() => {})
  cleanups.push(unsubscribe)
  return () =>
    isHotkeyHintVisible(hotkey, store.state, { ...options, ...hintOptions })
}

function register(
  hotkey: RegisterableHotkey,
  extra: { timeout?: number; enabled?: boolean; target?: HTMLElement } = {},
) {
  return getHotkeyManager().register(hotkey, () => {}, { ...options, ...extra })
}

function element() {
  const node = document.createElement('div')
  node.tabIndex = 0
  document.body.append(node)
  cleanups.push(() => node.remove())
  return node
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup()
  setHotkeyHintMode('matching')
  HotkeyManager.resetInstance()
  KeyStateTracker.resetInstance()
  vi.useRealTimers()
})

describe('held modifiers', () => {
  it('shows the hint after the delay, until the modifier is released', () => {
    register('Mod+S')
    const visible = hint('Mod+S')
    down('Control')
    vi.advanceTimersByTime(DEFAULT_HOTKEY_HINT_DELAY - 1)
    expect(visible()).toBe(false)
    vi.advanceTimersByTime(1)
    expect(visible()).toBe(true)
    up('Control')
    expect(visible()).toBe(false)
  })

  it('shows at once with a delay of 0, with and without subscribers', () => {
    register('Mod+S')
    const visible = hint('Mod+S', { delay: 0 })
    const unsubscribed = () =>
      isHotkeyHintVisible('Mod+S', getHotkeyHintStore(-1).state, options)
    down('Control')
    expect(visible()).toBe(true)
    expect(unsubscribed()).toBe(true)
    up('Control')
    expect(visible()).toBe(false)
    expect(unsubscribed()).toBe(false)
  })

  it('follows modifier changes at once after the first hint', () => {
    register('Mod+S')
    register('Mod+Shift+P')
    register('Mod+Alt+T')
    const save = hint('Mod+S')
    const palette = hint('Mod+Shift+P')
    down('Control')
    vi.advanceTimersByTime(250)
    expect([save(), palette()]).toEqual([true, true])
    down('Shift', { ctrlKey: true })
    expect([save(), palette()]).toEqual([false, true])
    up('Shift', { ctrlKey: true })
    expect([save(), palette()]).toEqual([true, true])
  })

  it('counts the delay from the first modifier', () => {
    register('Mod+Shift+P')
    const visible = hint('Mod+Shift+P')
    down('Control')
    vi.advanceTimersByTime(200)
    down('Shift', { ctrlKey: true })
    vi.advanceTimersByTime(50)
    expect(visible()).toBe(true)
  })

  it('stays hidden for a shortcut pressed during the delay, until every modifier is released', () => {
    register('Mod+S')
    const visible = hint('Mod+S')
    down('Control')
    press('c', { ctrlKey: true })
    vi.advanceTimersByTime(1000)
    expect(visible()).toBe(false)
    press('v', { ctrlKey: true })
    vi.advanceTimersByTime(1000)
    expect(visible()).toBe(false)
    up('Control')
    down('Control')
    vi.advanceTimersByTime(250)
    expect(visible()).toBe(true)
  })

  it('publishes nothing for a quick shortcut', () => {
    register('Mod+S')
    const listener = vi.fn()
    cleanups.push(getHotkeyHintStore().subscribe(listener).unsubscribe)
    down('Control')
    press('s', { ctrlKey: true })
    up('Control')
    vi.advanceTimersByTime(1000)
    expect(listener).not.toHaveBeenCalled()
  })

  it('keeps a hint that shows when the user presses its key', () => {
    register('Mod+S')
    const visible = hint('Mod+S')
    down('Control')
    vi.advanceTimersByTime(250)
    press('s', { ctrlKey: true })
    expect(visible()).toBe(true)
  })

  it('hides when the window loses focus, and drops a pending delay', () => {
    register('Mod+S')
    const visible = hint('Mod+S')
    down('Control')
    vi.advanceTimersByTime(250)
    window.dispatchEvent(new Event('blur'))
    expect(visible()).toBe(false)
    up('Control')
    down('Control')
    vi.advanceTimersByTime(100)
    window.dispatchEvent(new Event('blur'))
    vi.advanceTimersByTime(1000)
    expect(visible()).toBe(false)
  })
})

describe('started sequences', () => {
  it('shows without a modifier, from the delay to the timeout', () => {
    register(['G', 'I'])
    const visible = hint(['G', 'I'])
    press('g')
    vi.advanceTimersByTime(249)
    expect(visible()).toBe(false)
    vi.advanceTimersByTime(1)
    expect(visible()).toBe(true)
    // The second step still counts when the timeout has just passed.
    vi.advanceTimersByTime(750)
    expect(visible()).toBe(true)
    vi.advanceTimersByTime(1)
    expect(visible()).toBe(false)
  })

  it('uses the timeout of the sequence, and none when it is Infinity', () => {
    register(['G', 'I'], { timeout: 3000 })
    register(['X', 'I'], { timeout: Infinity })
    register(['Z', 'I'], { timeout: 200 })
    const long = hint(['G', 'I'])
    const endless = hint(['X', 'I'])
    const short = hint(['Z', 'I'])
    press('g')
    vi.advanceTimersByTime(3000)
    expect(long()).toBe(true)
    vi.advanceTimersByTime(1)
    expect(long()).toBe(false)
    press('z')
    vi.advanceTimersByTime(250)
    expect(short()).toBe(false)
    press('x')
    vi.advanceTimersByTime(60_000)
    expect(endless()).toBe(true)
    press('i')
    expect(endless()).toBe(false)
  })

  it('hides when the sequence completes or a wrong key resets it', () => {
    register(['G', 'I'])
    const visible = hint(['G', 'I'])
    press('g')
    vi.advanceTimersByTime(250)
    expect(visible()).toBe(true)
    press('i')
    expect(visible()).toBe(false)
    press('g')
    vi.advanceTimersByTime(250)
    press('x')
    expect(visible()).toBe(false)
  })

  it('shows every sequence that shares the first key, and narrows them', () => {
    register(['G', 'I', 'A'])
    register(['G', 'S'])
    const inbox = hint(['G', 'I', 'A'])
    const settings = hint(['G', 'S'])
    press('g')
    vi.advanceTimersByTime(250)
    expect([inbox(), settings()]).toEqual([true, true])
    // The hint stays between steps. The delay runs once per attempt.
    press('i')
    expect([inbox(), settings()]).toEqual([true, false])
    vi.advanceTimersByTime(1000)
    expect(inbox()).toBe(true)
    vi.advanceTimersByTime(1)
    expect(inbox()).toBe(false)
  })

  it('counts the delay from the first step when a second step is quick', () => {
    register(['G', 'I', 'A'])
    const visible = hint(['G', 'I', 'A'])
    press('g')
    vi.advanceTimersByTime(200)
    press('i')
    vi.advanceTimersByTime(50)
    expect(visible()).toBe(true)
  })

  it('skips the delay when the first step is pressed while hints show', () => {
    register(['Mod+K', 'Mod+C'])
    const visible = hint(['Mod+K', 'Mod+C'])
    down('Control')
    vi.advanceTimersByTime(250)
    expect(visible()).toBe(true)
    press('k', { ctrlKey: true })
    up('Control')
    expect(visible()).toBe(true)
    vi.advanceTimersByTime(1001)
    expect(visible()).toBe(false)
  })

  it('ignores `exact`, which is about held modifiers', () => {
    register(['G', 'I'])
    const visible = hint(['G', 'I'], { exact: true })
    press('g')
    vi.advanceTimersByTime(250)
    expect(visible()).toBe(true)
  })

  it('waits for a new attempt after the one before ended', () => {
    register(['G', 'I'])
    const visible = hint(['G', 'I'])
    press('g')
    vi.advanceTimersByTime(250)
    press('i')
    press('g')
    expect(visible()).toBe(false)
    vi.advanceTimersByTime(250)
    expect(visible()).toBe(true)
  })

  it('waits again when a key starts another sequence instead', () => {
    register(['G', 'I'])
    register(['X', 'I'])
    const inbox = hint(['G', 'I'])
    const archive = hint(['X', 'I'])
    press('g')
    vi.advanceTimersByTime(300)
    expect(inbox()).toBe(true)
    press('x')
    expect([inbox(), archive()]).toEqual([false, false])
    vi.advanceTimersByTime(249)
    expect(archive()).toBe(false)
    vi.advanceTimersByTime(1)
    expect(archive()).toBe(true)
  })

  it('waits again when the first key starts the sequence over', () => {
    register(['G', 'I'], { timeout: 1000 })
    const visible = hint(['G', 'I'])
    press('g')
    vi.advanceTimersByTime(200)
    press('g')
    vi.advanceTimersByTime(200)
    expect(visible()).toBe(false)
    vi.advanceTimersByTime(50)
    expect(visible()).toBe(true)
    press('g')
    expect(visible()).toBe(false)
  })
})

describe('hint modes', () => {
  function visibleIn(mode: HotkeyHintMode) {
    setHotkeyHintMode(mode)
    const { state } = getHotkeyHintStore()
    return (hotkey: RegisterableHotkey) =>
      isHotkeyHintVisible(hotkey, state, options)
  }

  it('never shows a hint when off', () => {
    register('Mod+S')
    const visible = hint('Mod+S')
    setHotkeyHintMode('off')
    down('Control')
    vi.advanceTimersByTime(1000)
    expect(visible()).toBe(false)
  })

  it('hides hints that show when turned off', () => {
    register('Mod+S')
    const visible = hint('Mod+S')
    down('Control')
    vi.advanceTimersByTime(250)
    setHotkeyHintMode('off')
    expect(visible()).toBe(false)
  })

  it('always shows hotkeys that can fire when active', () => {
    register('Escape')
    register('Mod+S', { enabled: false })
    register('J', { target: element() })
    const manager = getHotkeyManager()
    const visible = visibleIn('active')
    expect(visible('Escape')).toBe(true)
    expect(visible('Mod+S')).toBe(false)
    expect(visible('J')).toBe(false)
    expect(visible('Mod+P')).toBe(false)
    const close = manager.activateScope('dialog', { exclusive: true })
    expect(visible('Escape')).toBe(false)
    close()
  })

  it('always shows every registered hotkey in all', () => {
    register('Mod+S', { enabled: false })
    register('J', { target: element() })
    register('K')
    const manager = getHotkeyManager()
    manager.setSuspendCharacterKeys(true)
    const close = manager.activateScope('dialog', { exclusive: true })
    const visible = visibleIn('all')
    expect(visible('Mod+S')).toBe(true)
    expect(visible('J')).toBe(true)
    expect(visible('K')).toBe(true)
    expect(visible('Mod+P')).toBe(false)
    close()
  })

  it('treats an unknown mode, such as a bad saved value, as matching', () => {
    register('Mod+S')
    const visible = hint('Mod+S')
    setHotkeyHintMode('sometimes' as HotkeyHintMode)
    expect(visible()).toBe(false)
    down('Control')
    vi.advanceTimersByTime(250)
    expect(visible()).toBe(true)
  })

  it('publishes focus changes that can change a hint', () => {
    const list = element()
    register('J', { target: list })
    const visible = hint('J')
    setHotkeyHintMode('active')
    const listener = vi.fn()
    cleanups.push(getHotkeyHintStore().subscribe(listener).unsubscribe)
    list.focus()
    expect(listener).toHaveBeenCalledTimes(1)
    expect(visible()).toBe(true)
    list.blur()
    expect(listener).toHaveBeenCalledTimes(2)
    expect(visible()).toBe(false)
    setHotkeyHintMode('matching')
    listener.mockClear()
    list.focus()
    expect(listener).not.toHaveBeenCalled()
  })
})

describe('subscriptions', () => {
  it('shares one store and one timer between hints with the same delay', () => {
    register('Mod+S')
    for (let count = 0; count < 50; count++) hint('Mod+S')
    const timers = vi.getTimerCount()
    down('Control')
    expect(vi.getTimerCount()).toBe(timers + 1)
    expect(getHotkeyHintStore()).toBe(
      getHotkeyHintStore(DEFAULT_HOTKEY_HINT_DELAY),
    )
  })

  it('clears its timer when the last subscriber leaves', () => {
    register('Mod+S')
    const timers = vi.getTimerCount()
    const { unsubscribe } = getHotkeyHintStore().subscribe(() => {})
    down('Control')
    unsubscribe()
    // A second call does nothing.
    unsubscribe()
    expect(vi.getTimerCount()).toBe(timers)
  })

  it('starts the delay for a modifier already held when a hint mounts', () => {
    register('Mod+S')
    // Something else reads held keys, so the tracker sees the press.
    cleanups.push(
      KeyStateTracker.getInstance().store.subscribe(() => {}).unsubscribe,
    )
    down('Control')
    const visible = hint('Mod+S')
    expect(visible()).toBe(false)
    vi.advanceTimersByTime(250)
    expect(visible()).toBe(true)
  })
})

describe('getVisibleHotkeyHints', () => {
  const list = (hintOptions?: { exact?: boolean }) =>
    getVisibleHotkeyHints(getHotkeyHintStore().state, hintOptions)
  const names = (hintOptions?: { exact?: boolean }) =>
    list(hintOptions).map((view) => view.hotkey)

  it('lists the hotkeys whose hints show', () => {
    register('Mod+S')
    register('Mod+Shift+P')
    register('Escape')
    hint('Mod+S')
    down('Control')
    expect(names()).toEqual([])
    vi.advanceTimersByTime(250)
    expect(names()).toEqual(['Mod+S', 'Mod+Shift+P'])
    expect(names({ exact: true })).toEqual(['Mod+S'])
  })

  it('lists the next keys of started sequences', () => {
    register(['G', 'I', 'A'])
    register(['G', 'S'])
    register('Mod+S')
    hint('Mod+S')
    press('g')
    vi.advanceTimersByTime(250)
    expect(names()).toEqual([
      ['G', 'I', 'A'],
      ['G', 'S'],
    ])
    press('i')
    const [inbox] = list()
    expect(inbox).toMatchObject({ kind: 'sequence', matchedStepCount: 2 })
  })

  it('lists each action once, without its alternates', () => {
    register({ default: 'Mod+K', alternates: ['Mod+P'] })
    setHotkeyHintMode('all')
    expect(names()).toEqual(['Mod+K'])
  })

  it('lists what each mode shows', () => {
    register('Mod+S', { enabled: false })
    register('J', { target: element() })
    register('Escape')
    setHotkeyHintMode('active')
    expect(names()).toEqual(['Escape'])
    setHotkeyHintMode('all')
    expect(names()).toEqual(['Mod+S', 'J', 'Escape'])
    setHotkeyHintMode('off')
    expect(names()).toEqual([])
  })

  it('resolves Mod on the platform of each registration', () => {
    getHotkeyManager().register('Mod+S', () => {}, { platform: 'mac' })
    register('Mod+P')
    hint('Mod+S')
    down('Meta')
    vi.advanceTimersByTime(250)
    expect(names()).toEqual(['Mod+S'])
  })

  it('returns the same empty array while nothing shows', () => {
    register('Mod+S')
    const empty = list()
    press('x')
    expect(list()).toBe(empty)
    setHotkeyHintMode('off')
    expect(list()).toBe(empty)
  })
})
