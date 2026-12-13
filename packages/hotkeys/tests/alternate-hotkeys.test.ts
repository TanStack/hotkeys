import { keydown, keyup } from '@tanstack/hotkeys-test-utils'
import { afterEach, describe, expect, expectTypeOf, it, vi } from 'vitest'
import {
  AppHotkeysStore,
  HotkeyManager,
  defineAppHotkeys,
  formatForAria,
  formatForDisplay,
  isCustomHotkey,
  isPlatformHotkeys,
  matchesHeldModifiers,
  resolveHotkeyAlternates,
  resolveHotkeys,
  resolvePlatformHotkey,
  toHotkeyRegistrationView,
} from '../src'
import {
  announceLiveHotkeys,
  createFormatter,
  createHotkeyBindings,
  getHotkeyRegistrationViews,
  isHotkeyHintVisible,
  prepareHotkeyDefinitions,
} from '../src/adapter'
import { holding } from './holding'
import type {
  Hotkey,
  HotkeyCallbackContext,
  HotkeyChord,
  HotkeyChordCallbackContext,
  HotkeyHintState,
  HotkeyPlatform,
  HotkeySequenceCallbackContext,
  PlatformHotkeys,
  RegisterableHotkey,
  RegisterableHotkeyChord,
} from '../src'

function press(key: string, init: KeyboardEventInit = {}) {
  keydown({ key, ...init, target: document })
  keyup({ key, ...init, target: document })
}

function registered(manager: HotkeyManager) {
  return [...manager.registrations.state.values()].map(
    (registration) => registration.hotkey,
  )
}

const redo = {
  default: 'Mod+Y',
  mac: 'Mod+Shift+Z',
  alternates: [{ default: 'Mod+Shift+Z', mac: null }],
} as const

afterEach(() => {
  HotkeyManager.resetInstance()
  vi.restoreAllMocks()
})

describe('resolveHotkeyAlternates', () => {
  it('returns the alternates for the platform', () => {
    expect(resolveHotkeyAlternates(redo, 'windows')).toEqual(['Mod+Shift+Z'])
    expect(resolveHotkeyAlternates(redo, 'mac')).toEqual([])
    expect(
      resolveHotkeyAlternates(
        { default: 'Mod+K', alternates: ['/', ['G', 'S']] },
        'mac',
      ),
    ).toEqual(['/', ['G', 'S']])
  })

  it('leaves out an alternate equal to the primary or to an earlier one', () => {
    expect(
      resolveHotkeyAlternates(
        {
          default: 'Mod+Y',
          mac: 'Mod+Shift+Z',
          alternates: ['Mod+Shift+Z', 'Mod+J', { key: 'J', mod: true }],
        },
        'mac',
      ),
    ).toEqual(['Mod+J'])
  })

  it('returns none for a hotkey without alternates', () => {
    expect(resolveHotkeyAlternates('Mod+S', 'mac')).toEqual([])
    expect(resolveHotkeyAlternates(['G', 'G'], 'mac')).toEqual([])
    expect(resolveHotkeyAlternates({ default: 'Mod+Y' }, 'mac')).toEqual([])
    expect(resolveHotkeyAlternates(null, 'mac')).toEqual([])
  })

  it('keeps the primary out of the alternates', () => {
    expect(resolvePlatformHotkey(redo, 'windows')).toBe('Mod+Y')
    expect(resolvePlatformHotkey(redo, 'mac')).toBe('Mod+Shift+Z')
  })

  it('pairs with a label where the platform has only alternates', () => {
    const help = { default: null, alternates: ['F1', 'F2'] } as const
    // The label is the first alternate, so the list starts after it.
    expect(formatForDisplay(help, { platform: 'mac' })).toBe('F1')
    expect(resolveHotkeyAlternates(help, 'mac')).toEqual(['F2'])
    expect(resolveHotkeys(help, 'mac')).toEqual(['F1', 'F2'])
  })

  it('resolves every hotkey for the platform with resolveHotkeys', () => {
    expect(resolveHotkeys(redo, 'windows')).toEqual(['Mod+Y', 'Mod+Shift+Z'])
    expect(resolveHotkeys(redo, 'mac')).toEqual(['Mod+Shift+Z'])
    expect(resolveHotkeys('Mod+S', 'mac')).toEqual(['Mod+S'])
    expect(resolveHotkeys(null, 'mac')).toEqual([])
    expect(resolveHotkeys({ default: null, mac: 'Mod+,' }, 'linux')).toEqual([])
  })
})

describe('HotkeyManager with alternates', () => {
  it('fires the callback for the primary and for each alternate', () => {
    const manager = HotkeyManager.getInstance()
    const callback = vi.fn()
    manager.register(
      { default: 'Space', alternates: ['K', 'MediaPlayPause'] },
      callback,
    )
    expect(registered(manager)).toEqual(['Space', 'K', 'MediaPlayPause'])

    press(' ')
    press('k')
    press('MediaPlayPause')
    expect(callback.mock.calls.map((call) => call[1].hotkey)).toEqual([
      'Space',
      'K',
      'MediaPlayPause',
    ])
  })

  it('resolves an alternate per platform like the primary', () => {
    const on = (platform: HotkeyPlatform) => {
      HotkeyManager.resetInstance()
      const manager = HotkeyManager.getInstance()
      manager.register(redo, () => {}, { platform })
      return registered(manager)
    }
    expect(on('windows')).toEqual(['Mod+Y', 'Mod+Shift+Z'])
    expect(on('linux')).toEqual(['Mod+Y', 'Mod+Shift+Z'])
    expect(on('mac')).toEqual(['Mod+Shift+Z'])
  })

  it('registers a duplicate once', () => {
    const manager = HotkeyManager.getInstance()
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    manager.register(
      { default: 'Mod+Y', mac: 'Mod+Shift+Z', alternates: ['Mod+Shift+Z'] },
      () => {},
      { platform: 'mac' },
    )
    expect(registered(manager)).toEqual(['Mod+Shift+Z'])
    expect(warn).not.toHaveBeenCalled()
  })

  it('registers the alternates of a platform without a primary', () => {
    const manager = HotkeyManager.getInstance()
    manager.register(
      { default: null, mac: 'Mod+,', alternates: ['F12'] },
      () => {},
      { platform: 'windows' },
    )
    expect(registered(manager)).toEqual(['F12'])
    // The first hotkey that registers is not marked as an alternate, so a
    // list without alternates still has a row for the action.
    expect(
      [...manager.registrations.state.values()].map(
        (registration) => registration.alternateOf,
      ),
    ).toEqual([undefined])
  })

  it('represents the group by a hotkey that registered', () => {
    const manager = HotkeyManager.getInstance()
    const callback = vi.fn()
    const handle = manager.register(
      { default: [], alternates: ['K', 'J'] },
      callback,
    )
    const [first] = [...manager.registrations.state.values()]
    expect(handle.isActive).toBe(true)
    expect(handle.id).toBe(first!.id)
    expect(handle.trigger()).toBe(true)
    expect(callback).toHaveBeenCalledTimes(1)
    expect(first!.alternateOf).toBeUndefined()
  })

  it('registers a chord and a sequence from one call', () => {
    vi.useFakeTimers()
    const manager = HotkeyManager.getInstance()
    const callback = vi.fn()
    manager.register({ default: 'Mod+K', alternates: [['G', 'S']] }, callback, {
      platform: 'mac',
      timeout: 500,
      requireReset: true,
    })
    const [chord, sequence] = [...manager.registrations.state.values()]
    expect(chord).toMatchObject({ kind: 'chord', hotkey: 'Mod+K' })
    expect(chord!.options).toMatchObject({ requireReset: true })
    expect(chord!.options).not.toHaveProperty('timeout')
    expect(sequence).toMatchObject({ kind: 'sequence', hotkey: ['G', 'S'] })
    expect(sequence!.options).toMatchObject({ timeout: 500 })
    expect(sequence!.options).not.toHaveProperty('requireReset')

    press('g')
    press('s')
    expect(callback).toHaveBeenCalledTimes(1)
    expect(callback.mock.calls[0]![1]).toMatchObject({
      kind: 'sequence',
      hotkey: ['G', 'S'],
    })
    vi.useRealTimers()
  })

  it('updates and removes every registration through one handle', () => {
    const manager = HotkeyManager.getInstance()
    const first = vi.fn()
    const second = vi.fn()
    const handle = manager.register(
      { default: 'Space', alternates: ['K'] },
      first,
    )
    expect(handle.isActive).toBe(true)

    handle.callback = second
    press('k')
    expect(first).not.toHaveBeenCalled()
    expect(second).toHaveBeenCalledTimes(1)

    handle.setOptions({ enabled: false })
    press(' ')
    press('k')
    expect(second).toHaveBeenCalledTimes(1)

    handle.setOptions({ enabled: true })
    expect(handle.trigger()).toBe(true)
    expect(second).toHaveBeenCalledTimes(2)

    handle.unregister()
    expect(manager.registrations.state.size).toBe(0)
    expect(handle.isActive).toBe(false)
  })

  it('names the object and the alternates in registration views', () => {
    const manager = HotkeyManager.getInstance()
    const hotkey = { default: 'Space', alternates: ['K'] } as const
    manager.register(hotkey, () => {})
    const views = [...manager.registrations.state.values()].map(
      toHotkeyRegistrationView,
    )
    expect(views.map((view) => view.platformHotkeys)).toEqual([hotkey, hotkey])
    expect(views.map((view) => view.alternateOf)).toEqual([
      undefined,
      views[0]!.id,
    ])
  })

  it('groups the registrations of one call, also when calls share an object', () => {
    const manager = HotkeyManager.getInstance()
    const shared = { default: 'Space', alternates: ['K'] } as const
    manager.register(shared, () => {})
    manager.register(shared, () => {}, { conflictBehavior: 'allow' })
    manager.register('Mod+S', () => {})
    const groups = new Map<string, Array<unknown>>()
    for (const registration of manager.registrations.state.values()) {
      const key = registration.alternateOf ?? registration.id
      groups.set(key, [...(groups.get(key) ?? []), registration.hotkey])
    }
    expect([...groups.values()]).toEqual([
      ['Space', 'K'],
      ['Space', 'K'],
      ['Mod+S'],
    ])
  })

  it('removes the registrations made before a conflict error', () => {
    const manager = HotkeyManager.getInstance()
    manager.register('K', () => {})
    expect(() =>
      manager.register({ default: 'Space', alternates: ['K'] }, () => {}, {
        conflictBehavior: 'error',
      }),
    ).toThrow()
    expect(registered(manager)).toEqual(['K'])
  })

  it('finds a registration by its primary, an alternate, or the object', () => {
    const manager = HotkeyManager.getInstance()
    const hotkey = { default: 'Space', alternates: ['K'] } as const
    manager.register(hotkey, () => {})
    expect(manager.isRegistered('Space')).toBe(true)
    expect(manager.isRegistered('K')).toBe(true)
    expect(manager.isRegistered(hotkey)).toBe(true)
    expect(manager.isRegistered({ default: 'J', alternates: ['K'] })).toBe(true)
    expect(manager.isRegistered('J')).toBe(false)
    expect(manager.hasActiveRegistration(hotkey)).toBe(true)
  })

  it('registers alternates written without a default, which the types reject', () => {
    const manager = HotkeyManager.getInstance()
    manager.register({ alternates: ['K'] } as never, () => {})
    expect(registered(manager)).toEqual(['K'])
  })

  it('keeps a hotkey object on the platform it registered for', () => {
    const manager = HotkeyManager.getInstance()
    const hotkey = { default: 'K', mac: 'J' } as const
    const handle = manager.register(hotkey, () => {}, { platform: 'windows' })
    handle.setOptions({ platform: 'mac', enabled: false })
    const [registration] = [...manager.registrations.state.values()]
    expect(registration).toMatchObject({ hotkey: 'K' })
    expect(registration!.options).toMatchObject({
      platform: 'windows',
      enabled: false,
    })
    expect(manager.isRegistered(hotkey)).toBe(true)
  })

  it('ignores an empty list of alternates', () => {
    const manager = HotkeyManager.getInstance()
    manager.register({ default: 'Space', alternates: [] }, () => {})
    expect(registered(manager)).toEqual(['Space'])
  })
})

describe('formatting a hotkey with alternates', () => {
  const search = { default: 'Mod+K', alternates: ['/', ['G', 'S']] } as const

  it('formats the first hotkey by default', () => {
    expect(formatForDisplay(search, { platform: 'windows' })).toBe('Ctrl+K')
    expect(formatForDisplay(redo, { platform: 'windows' })).toBe('Ctrl+Y')
  })

  it('formats every hotkey with an alternates separator', () => {
    expect(
      formatForDisplay(search, {
        platform: 'windows',
        alternatesSeparator: ' or ',
        sequenceSeparator: ' then ',
      }),
    ).toBe('Ctrl+K or / or G then S')
    expect(
      formatForDisplay(redo, {
        platform: 'windows',
        alternatesSeparator: ', ',
      }),
    ).toBe('Ctrl+Y, Ctrl+Shift+Z')
    // The alternate has no hotkey on macOS.
    expect(
      formatForDisplay(redo, { platform: 'mac', alternatesSeparator: ', ' }),
    ).toBe('⇧ ⌘ Z')
  })

  it('formats the first hotkey with a null alternates separator', () => {
    expect(
      formatForDisplay(search, {
        platform: 'windows',
        alternatesSeparator: null,
      }),
    ).toBe('Ctrl+K')
  })

  it('ignores the separator for a hotkey without alternates', () => {
    const options = {
      platform: 'windows',
      alternatesSeparator: ' or ',
    } as const
    expect(formatForDisplay('Mod+K', options)).toBe('Ctrl+K')
    expect(formatForDisplay(['G', 'S'], options)).toBe('G S')
    expect(formatForDisplay({ default: 'Mod+K' }, options)).toBe('Ctrl+K')
    expect(formatForDisplay({ default: null, mac: 'Mod+,' }, options)).toBe('')
  })

  it('formats the first alternate where the platform has no first hotkey', () => {
    const help = {
      default: null,
      mac: 'Mod+/',
      alternates: ['F1', 'F2'],
    } as const
    expect(formatForDisplay(help, { platform: 'mac' })).toBe('⌘ /')
    expect(formatForDisplay(help, { platform: 'windows' })).toBe('F1')
    expect(
      formatForDisplay(help, {
        platform: 'windows',
        alternatesSeparator: ' / ',
      }),
    ).toBe('F1 / F2')
  })

  it('skips an empty chord object', () => {
    const hotkey = { default: { key: '' }, alternates: ['Alt+K'] } as const
    expect(resolveHotkeys(hotkey, 'windows')).toEqual(['Alt+K'])
    expect(formatForDisplay(hotkey, { platform: 'windows' })).toBe('Alt+K')
    // @ts-expect-error an empty key is not a key
    expect(matchesHeldModifiers(hotkey, ['Alt'], { platform: 'windows' })).toBe(
      true,
    )
  })

  it('shows a hint only while the hotkey its label shows can fire', () => {
    const manager = HotkeyManager.getInstance()
    const hotkey = { default: 'Shift+K', alternates: ['Mod+K'] } as const
    const options = { platform: 'windows' } as const
    manager.register(hotkey, () => {}, options)
    expect(isHotkeyHintVisible(hotkey, holding('Shift'), options)).toBe(true)
    manager.setSuspendCharacterKeys(true)
    expect(isHotkeyHintVisible(hotkey, holding('Shift'), options)).toBe(false)
    manager.setSuspendCharacterKeys(false)
    // Only an alternate of it is registered.
    HotkeyManager.resetInstance()
    HotkeyManager.getInstance().register('/', () => {}, options)
    expect(
      isHotkeyHintVisible(
        { default: 'Mod+K', alternates: ['/'] },
        holding('Control'),
        options,
      ),
    ).toBe(false)
  })

  it('shows an app hotkey hint only while its own shown hotkey can fire', () => {
    const declared = defineAppHotkeys({
      search: { hotkey: { default: 'Shift+K', alternates: ['Mod+K'] } },
    })
    const options = { platform: 'windows' } as const
    const store = new AppHotkeysStore(declared, options)
    const manager = HotkeyManager.getInstance()
    const bindings = createHotkeyBindings()
    bindings.update(
      prepareHotkeyDefinitions(
        [{ hotkey: declared.search, callback: () => {} }],
        { appHotkeysStore: store, defaults: options },
      ),
    )
    // Another registration of the same chord, on a focused element.
    const input = document.createElement('input')
    document.body.append(input)
    input.focus()
    manager.register('Shift+K', () => {}, {
      ...options,
      target: input,
      ignoreInputs: false,
      conflictBehavior: 'allow',
    })
    expect(
      isHotkeyHintVisible(declared.search, holding('Shift'), options, store),
    ).toBe(true)
    manager.setSuspendCharacterKeys(true)
    // The app's `Shift+K` is suspended. The other one doesn't count for it.
    expect(
      isHotkeyHintVisible(declared.search, holding('Shift'), options, store),
    ).toBe(false)
    manager.setSuspendCharacterKeys(false)
    bindings.destroy()
    input.remove()
  })

  it('reads the hinted hotkey on the hint platform, not the registration one', () => {
    const manager = HotkeyManager.getInstance()
    const hotkey = {
      default: 'F1',
      mac: 'Mod+K',
      alternates: ['Control+K'],
    } as const
    // Registered for Windows: F1 and Control+K. Nothing fires on Meta+K.
    manager.register(hotkey, () => {}, { platform: 'windows' })
    expect(
      isHotkeyHintVisible(hotkey, holding('Meta'), { platform: 'mac' }),
    ).toBe(false)
    const active: HotkeyHintState = { ...holding(), mode: 'active' }
    expect(isHotkeyHintVisible(hotkey, active, { platform: 'mac' })).toBe(false)
    expect(isHotkeyHintVisible(hotkey, active, { platform: 'windows' })).toBe(
      true,
    )
  })

  it('skips an empty sequence', () => {
    const options = {
      platform: 'windows',
      alternatesSeparator: ' or ',
    } as const
    expect(
      formatForDisplay({ default: [], alternates: ['Mod+K'] }, options),
    ).toBe('Ctrl+K')
    expect(
      formatForDisplay({ default: 'Mod+K', alternates: [[]] }, options),
    ).toBe('Ctrl+K')
    expect(
      resolveHotkeyAlternates({ default: 'Mod+K', alternates: [[]] }, 'mac'),
    ).toEqual([])
  })

  it('reveals a hint for the hotkey its label shows', () => {
    const help = { default: null, mac: 'Mod+/', alternates: ['Alt+H'] } as const
    expect(matchesHeldModifiers(help, ['Meta'], { platform: 'mac' })).toBe(true)
    expect(matchesHeldModifiers(help, ['Alt'], { platform: 'windows' })).toBe(
      true,
    )
    expect(matchesHeldModifiers(help, ['Meta'], { platform: 'windows' })).toBe(
      false,
    )
  })

  it('returns the parts of the first hotkey', () => {
    expect(
      formatForDisplay(
        { default: 'Mod+K', alternates: ['/'] },
        { platform: 'windows', parts: true, alternatesSeparator: ' or ' },
      ),
    ).toEqual(['Ctrl', 'K'])
  })

  it('isolates each hotkey and each separator', () => {
    expect(
      formatForDisplay(
        { default: 'Mod+K', alternates: ['/'] },
        { platform: 'windows', alternatesSeparator: ' or ', isolate: true },
      ),
    ).toBe('\u2066\u2066Ctrl+K\u2069\u2066 or \u2069\u2066/\u2069\u2069')
  })

  it('lists every chord for aria-keyshortcuts', () => {
    expect(formatForAria(redo, { platform: 'windows' })).toBe(
      'Control+Y Control+Shift+Z',
    )
    expect(formatForAria(redo, { platform: 'mac' })).toBe('Shift+Meta+Z')
    // A sequence has no ARIA form, so it is left out.
    expect(formatForAria(search, { platform: 'windows' })).toBe('Control+K /')
    expect(
      formatForAria(
        { default: ['G', 'S'], alternates: ['Mod+K'] },
        { platform: 'windows' },
      ),
    ).toBe('Control+K')
    expect(
      formatForAria({ default: ['G', 'S'], alternates: [['G', 'P']] }),
    ).toBeUndefined()
    expect(formatForAria('Mod+K', { platform: 'windows' })).toBe('Control+K')
    expect(formatForAria(null)).toBeUndefined()
  })
})

describe('the live aria-keyshortcuts formatter with alternates', () => {
  it('announces each hotkey that can fire', () => {
    const manager = HotkeyManager.getInstance()
    const format = announceLiveHotkeys(
      createFormatter(
        formatForAria,
        () => 'windows',
        () => null,
      ),
      () => getHotkeyRegistrationViews(manager.registrations.state),
    )
    expect(format(redo)).toBeUndefined()

    const handle = manager.register(redo, () => {}, { platform: 'windows' })
    expect(format(redo)).toBe('Control+Y Control+Shift+Z')
    handle.setOptions({ enabled: false })
    expect(format(redo)).toBeUndefined()
    handle.unregister()

    // Only one of its hotkeys is registered.
    manager.register('Mod+Shift+Z', () => {}, { platform: 'windows' })
    expect(format(redo)).toBe('Control+Shift+Z')
  })
})

describe('app hotkeys with alternates', () => {
  const appHotkeys = defineAppHotkeys({
    'edit.redo': {
      hotkey: {
        default: 'Mod+Y',
        mac: 'Mod+Shift+Z',
        alternates: [{ default: ['Mod+Shift+Z'], mac: null }],
      },
      options: { requireReset: true },
    },
    'media.toggle': { hotkey: { default: 'Space', alternates: ['K', ['M']] } },
    'search.open': {
      hotkey: { default: 'Mod+K', alternates: [['G', 'S']] },
      options: { timeout: 500, requireReset: true },
    },
    'help.open': { hotkey: { default: null, alternates: ['F1'] } },
    'doc.save': { hotkey: 'Mod+S' },
  })

  it('keeps the object and collapses one-step sequences', () => {
    expect(appHotkeys['edit.redo'].hotkey).toEqual(redo)
    expect(appHotkeys['media.toggle'].hotkey).toEqual({
      default: 'Space',
      alternates: ['K', 'M'],
    })
    expect(appHotkeys['search.open'].defaultHotkey).toEqual({
      default: 'Mod+K',
      alternates: [['G', 'S']],
    })
  })

  it('registers the primary and the alternates through an adapter', () => {
    const store = new AppHotkeysStore(appHotkeys, { platform: 'windows' })
    const bindings = createHotkeyBindings()
    bindings.update(
      prepareHotkeyDefinitions(
        [{ hotkey: appHotkeys['edit.redo'], callback: () => {} }],
        { appHotkeysStore: store, defaults: { platform: 'windows' } },
      ),
    )
    const registrations = [
      ...HotkeyManager.getInstance().registrations.state.values(),
    ]
    expect(registrations.map((registration) => registration.hotkey)).toEqual([
      'Mod+Y',
      'Mod+Shift+Z',
    ])
    expect(
      registrations.map((registration) => registration.options.appHotkeyId),
    ).toEqual(['edit.redo', 'edit.redo'])
    bindings.destroy()
    expect(HotkeyManager.getInstance().registrations.state.size).toBe(0)
  })

  it('accepts alternates set to undefined', () => {
    const declared = defineAppHotkeys({
      a: { hotkey: { default: 'K', alternates: undefined } },
    })
    expect(resolvePlatformHotkey(declared.a.hotkey, 'mac')).toBe('K')
    expect(resolveHotkeyAlternates(declared.a.hotkey, 'mac')).toEqual([])
  })

  it('is bound while the platform has a primary or an alternate', () => {
    const status = (id: string) =>
      new AppHotkeysStore(appHotkeys, { platform: 'mac' })
        .getList([])
        .find((item) => item.appHotkey.id === id)!.status
    expect(status('help.open')).toBe('inactive')
    expect(status('edit.redo')).toBe('inactive')
  })

  it('finds conflicts with an alternate', () => {
    const conflicts = (platform: HotkeyPlatform, hotkey: Hotkey) =>
      new AppHotkeysStore(appHotkeys, { platform })
        .findConflicts('doc.save', hotkey)
        .map((appHotkey) => appHotkey.id)
    expect(conflicts('windows', 'Mod+Shift+Z')).toEqual(['edit.redo'])
    expect(conflicts('windows', 'K')).toEqual(['media.toggle'])
    expect(conflicts('windows', 'G')).toEqual(['search.open'])
    expect(conflicts('windows', 'F1')).toEqual(['help.open'])
    expect(conflicts('windows', 'Mod+J')).toEqual([])
  })

  it('replaces the primary and the alternates with a custom hotkey', () => {
    const store = new AppHotkeysStore(appHotkeys, { platform: 'windows' })
    store.setCustomHotkey('media.toggle', 'P')
    expect(store.get('media.toggle')!.hotkey).toBe('P')

    const bindings = createHotkeyBindings()
    bindings.update(
      prepareHotkeyDefinitions(
        [{ hotkey: appHotkeys['media.toggle'], callback: () => {} }],
        { appHotkeysStore: store },
      ),
    )
    expect(registered(HotkeyManager.getInstance())).toEqual(['P'])
    bindings.destroy()
  })

  it('keeps a custom hotkey equal to the primary, which drops the alternates', () => {
    const store = new AppHotkeysStore(appHotkeys, { platform: 'windows' })
    store.setCustomHotkey('media.toggle', 'Space')
    expect(store.customHotkeys).toEqual({ 'media.toggle': 'Space' })
    expect(isCustomHotkey(store.get('media.toggle')!, 'windows')).toBe(true)
    // Without alternates on this platform, the primary alone is the default.
    const mac = new AppHotkeysStore(appHotkeys, { platform: 'mac' })
    mac.setCustomHotkey('edit.redo', 'Mod+Shift+Z')
    expect(mac.customHotkeys).toEqual({})
  })
})

describe('types of a hotkey with alternates', () => {
  it('is a registerable hotkey', () => {
    expectTypeOf(redo).toExtend<RegisterableHotkey>()
    expectTypeOf<{
      default: 'Mod+K'
      alternates: ['/', { key: 'F'; mod: true }, ['G', 'S']]
    }>().toExtend<RegisterableHotkey>()
    expectTypeOf<{
      default: null
      alternates: []
    }>().toExtend<RegisterableHotkey>()
    expectTypeOf<{ alternates: ['K'] }>().not.toExtend<RegisterableHotkey>()
    expectTypeOf<{
      default: 'X'
      alternates: 'K'
    }>().not.toExtend<RegisterableHotkey>()
    expectTypeOf<{
      default: 'X'
      alternates: ['Mdo+K']
    }>().not.toExtend<RegisterableHotkey>()
    expectTypeOf<{
      default: 'X'
      alternates: [{ default: 'K'; alternates: ['J'] }]
    }>().not.toExtend<RegisterableHotkey>()
    expectTypeOf<{
      key: 'S'
      alternates: ['K']
    }>().not.toExtend<RegisterableHotkey>()
  })

  it('keeps the literal types of an inline hotkey when resolving it', () => {
    expectTypeOf(
      resolveHotkeyAlternates(
        { default: 'Space', alternates: ['K', ['G', 'S']] },
        'mac',
      ),
      // The entries of the whole object, the first hotkey included.
    ).toEqualTypeOf<Array<'Space' | 'K' | readonly ['G', 'S']>>()
    expectTypeOf(
      resolvePlatformHotkey({ default: 'Mod+Y', mac: 'Mod+Shift+Z' }, 'mac'),
    ).toEqualTypeOf<'Mod+Y' | 'Mod+Shift+Z' | null>()
    // A label for each, with no cast.
    expect(
      resolveHotkeyAlternates(
        { default: 'Space', alternates: ['K', ['G', 'S']] },
        'mac',
      ).map((alternate) => formatForDisplay(alternate)),
    ).toEqual(['K', 'G S'])
  })

  it('types the callback and the options by every binding', () => {
    const check = () => {
      const manager = HotkeyManager.getInstance()
      manager.register(
        { default: 'Space', alternates: ['K', { key: 'J' }] },
        (_event, context) => {
          expectTypeOf(context).toEqualTypeOf<HotkeyChordCallbackContext>()
        },
        { requireReset: true },
      )
      manager.register(
        { default: ['G', 'G'], alternates: [['G', 'T']] },
        (_event, context) => {
          expectTypeOf(context).toEqualTypeOf<HotkeySequenceCallbackContext>()
        },
        { timeout: 500 },
      )
      manager.register(
        { default: 'Mod+K', alternates: [['G', 'S']] },
        (_event, context) => {
          expectTypeOf(context).toEqualTypeOf<HotkeyCallbackContext>()
        },
        { timeout: 500, requireReset: true },
      )
      manager.register(
        {
          default: 'Mod+Y',
          alternates: [{ default: ['G', 'R'], mac: null }],
        },
        (_event, context) => {
          expectTypeOf(context).toEqualTypeOf<HotkeyCallbackContext>()
        },
        { timeout: 500 },
      )
      manager.register(
        { default: 'Space', alternates: ['K'] },
        () => {},
        // @ts-expect-error timeout applies only to sequences
        { timeout: 500 },
      )
    }
    expect(check).toBeTypeOf('function')
  })

  it('types the platform entry and the guard exactly', () => {
    expectTypeOf(
      resolvePlatformHotkey(
        { default: 'Mod+Y', alternates: [['G', 'P']] },
        'windows',
      ),
    ).toEqualTypeOf<'Mod+Y' | null>()
    const narrow = (hotkey: RegisterableHotkey) => {
      if (isPlatformHotkeys(hotkey)) {
        expectTypeOf(hotkey).toExtend<PlatformHotkeys>()
        return
      }
      // A chord object stays in this branch.
      expectTypeOf<{ key: 'S' }>().toExtend<typeof hotkey>()
    }
    expect(narrow).toBeTypeOf('function')
  })

  it('reads optional alternates for the callback context', () => {
    const check = () => {
      const binding: {
        default: 'K'
        alternates?: readonly [readonly ['G', 'P']]
      } = { default: 'K', alternates: [['G', 'P']] }
      HotkeyManager.getInstance().register(binding, (_event, context) => {
        expectTypeOf(context).toEqualTypeOf<HotkeyCallbackContext>()
      })
      const typed: PlatformHotkeys = { default: 'K' }
      HotkeyManager.getInstance().register(typed, (_event, context) => {
        expectTypeOf(context).toEqualTypeOf<HotkeyCallbackContext>()
      })
    }
    expect(check).toBeTypeOf('function')
  })

  it('registers from a wrapper whose hotkey is a type parameter', () => {
    function wrap<const T extends RegisterableHotkey>(hotkey: T) {
      return HotkeyManager.getInstance().register(hotkey, () => {}, {
        enabled: true,
      })
    }
    function wrapHotkey<T extends Hotkey>(hotkey: T) {
      return HotkeyManager.getInstance().register(hotkey, () => {})
    }
    // A hotkey built around a type parameter.
    function wrapEntry<T extends HotkeyChord>(hotkey: T) {
      const manager = HotkeyManager.getInstance()
      manager.register({ default: hotkey, mac: 'Mod+K' }, () => {})
      manager.register({ default: 'X', alternates: [hotkey] }, () => {})
      manager.register(
        // @ts-expect-error macos is not a platform
        { default: hotkey, macos: 'Mod+K' },
        () => {},
      )
      // @ts-expect-error a wrapper takes only the options every kind shares
      manager.register(hotkey, () => {}, { requireReset: true })
    }
    expect(wrap).toBeTypeOf('function')
    expect(wrapHotkey).toBeTypeOf('function')
    expect(wrapEntry).toBeTypeOf('function')
  })

  it('rejects a misspelled modifier in a step of a sequence', () => {
    const check = () => {
      const manager = HotkeyManager.getInstance()
      manager.register(
        [
          'G',
          // @ts-expect-error shfit is not a modifier
          { key: 'H', shfit: true },
        ],
        () => {},
      )
      manager.register(
        {
          default: [
            'G',
            // @ts-expect-error shfit is not a modifier
            { key: 'H', shfit: true },
          ],
        },
        () => {},
      )
      manager.register(
        {
          default: 'X',
          alternates: [
            [
              'G',
              // @ts-expect-error shfit is not a modifier
              { key: 'H', shfit: true },
            ],
          ],
        },
        () => {},
      )
      manager.register(
        ['G', { key: 'H', shift: true }],
        (_event, context) => {
          expectTypeOf(context).toEqualTypeOf<HotkeySequenceCallbackContext>()
        },
        { timeout: 500 },
      )
      const steps: Array<RegisterableHotkeyChord> = ['G', { key: 'H' }]
      manager.register(steps, () => {})
      const typed: Hotkey = ['G', 'H']
      manager.register(typed, () => {})
    }
    expect(check).toBeTypeOf('function')
  })

  it('rejects an unknown key on a hotkey held in a variable', () => {
    const check = () => {
      const manager = HotkeyManager.getInstance()
      const bad = { default: 'Mod+Y', macos: 'Mod+J' } as const
      // @ts-expect-error macos is not a platform
      manager.register(bad, () => {})
      // @ts-expect-error macos is not a platform
      manager.register(bad, () => {}, { requireReset: true })
      const badAlternate = {
        default: 'X',
        alternates: [{ default: 'K', macos: 'J' }],
      } as const
      // @ts-expect-error macos is not a platform
      manager.register(badAlternate, () => {})
      const badChord = { key: 'S', shfit: true } as const
      // @ts-expect-error shfit is not a modifier
      manager.register(badChord, () => {})
      const good = { default: 'Mod+Y', mac: 'Mod+Shift+Z' } as const
      manager.register(good, () => {}, { requireReset: true })
    }
    expect(check).toBeTypeOf('function')
  })

  it('checks an optional list of alternates in defineAppHotkeys', () => {
    const check = () => {
      const invalid: {
        default: 'K'
        alternates?: readonly ['Mdo+K']
      } = { default: 'K', alternates: ['Mdo+K'] }
      defineAppHotkeys({
        // @ts-expect-error not a hotkey
        action: { hotkey: invalid },
      })
      const valid: {
        default: 'K'
        alternates?: readonly ['Mod+K']
      } = { default: 'K' }
      defineAppHotkeys({ action: { hotkey: valid } })
    }
    expect(check).toBeTypeOf('function')
  })

  it('checks every member of a union of hotkey objects in defineAppHotkeys', () => {
    const check = (
      badAlternate:
        | { default: 'K'; alternates: readonly ['Mdo+K'] }
        | { default: 'K'; mac: 'J' },
      badEntry: { default: 'K'; mac: 'Mdo+K' } | { default: 'K'; windows: 'J' },
      good: { default: 'K'; mac: 'Mod+K' } | { default: 'K'; windows: 'J' },
    ) => {
      defineAppHotkeys({
        // @ts-expect-error not a hotkey
        a: { hotkey: badAlternate },
        // @ts-expect-error not a hotkey
        b: { hotkey: badEntry },
        c: { hotkey: good },
      })
    }
    expect(check).toBeTypeOf('function')
  })

  it('rejects an unknown key in an alternate held in a variable', () => {
    const check = () => {
      const alternate = { default: 'K', macos: 'J' } as const
      defineAppHotkeys({
        // @ts-expect-error macos is not a platform
        action: { hotkey: { default: 'X', alternates: [alternate] } },
      })
      const shared = { default: 'K', mac: 'J' } as const
      defineAppHotkeys({
        action: { hotkey: { default: 'X', alternates: [shared] } },
      })
    }
    expect(check).toBeTypeOf('function')
  })

  it('rejects an invalid hotkey object', () => {
    const check = () => {
      const manager = HotkeyManager.getInstance()
      // @ts-expect-error there is no default
      manager.register({ alternates: ['K'] }, () => {})
      // @ts-expect-error alternates is a list
      manager.register({ default: 'X', alternates: 'K' }, () => {})
      // @ts-expect-error not a hotkey
      manager.register({ default: 'X', alternates: ['Mdo+K'] }, () => {})
      manager.register(
        // @ts-expect-error an alternate has no alternates
        { default: 'X', alternates: [{ default: 'K', alternates: ['J'] }] },
        () => {},
      )
      manager.register(
        // @ts-expect-error an alternate per platform needs a default
        { default: 'X', alternates: [{ mac: 'K' }] },
        () => {},
      )
      manager.register(
        // @ts-expect-error macos is not a platform
        { default: 'X', alternates: [{ default: 'K', macos: 'J' }] },
        () => {},
      )
      // @ts-expect-error a chord object has no alternates
      manager.register({ key: 'S', alternates: ['K'] }, () => {})
      manager.register(
        // @ts-expect-error shfit is not a modifier
        { default: { key: 'S', shfit: true } },
        () => {},
      )
      manager.register(
        {
          default: 'Mod+S',
          // @ts-expect-error shfit is not a modifier
          mac: { key: 'Z', shfit: true },
        },
        () => {},
      )
      manager.register(
        {
          default: 'X',
          // @ts-expect-error shfit is not a modifier
          alternates: [{ default: { key: 'K', shfit: true } }],
        },
        () => {},
      )
      manager.register(
        { default: 'X', alternates: [{ default: { key: 'K', shift: true } }] },
        () => {},
      )
      manager.register(
        {
          default: { key: 'S', shift: true },
          mac: { code: 'KeyZ', mod: true },
        },
        (_event, context) => {
          expectTypeOf(context).toEqualTypeOf<HotkeyChordCallbackContext>()
        },
      )
      defineAppHotkeys({
        // @ts-expect-error not a hotkey
        a: { hotkey: { default: 'X', alternates: ['Mdo+K'] } },
        // @ts-expect-error an alternate per platform needs a default
        b: { hotkey: { default: 'X', alternates: [{ mac: 'K' }] } },
        c: {
          hotkey: {
            default: 'X',
            // @ts-expect-error an alternate has no alternates
            alternates: [{ default: 'K', alternates: ['J'] }],
          },
        },
        d: {
          hotkey: {
            default: 'X',
            // @ts-expect-error macos is not a platform
            alternates: [{ default: 'K', macos: 'J' }],
          },
        },
        e: {
          hotkey: { default: 'Space', alternates: ['K'] },
          // @ts-expect-error timeout applies only to sequences
          options: { timeout: 1 },
        },
        f: {
          hotkey: { default: 'Space', alternates: [['G', 'S']] },
          options: { timeout: 1, requireReset: true },
        },
      })
    }
    expect(check).toBeTypeOf('function')
  })
})
