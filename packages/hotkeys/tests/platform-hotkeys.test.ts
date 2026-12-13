import { keydown, keyup } from '@tanstack/hotkeys-test-utils'
import { afterEach, describe, expect, expectTypeOf, it, vi } from 'vitest'
import {
  AppHotkeysStore,
  HotkeyManager,
  defineAppHotkeys,
  formatForAria,
  formatForDisplay,
  isCustomHotkey,
  matchesHeldModifiers,
  resolvePlatformHotkey,
  toHotkeyRegistrationView,
} from '../src'
import {
  createHotkeyBindings,
  isHotkeyHintVisible,
  namesPhysicalKey,
  prepareHotkeyDefinitions,
} from '../src/adapter'
import { holding } from './holding'
import type {
  AppHotkey,
  AppHotkeyBinding,
  Hotkey,
  HotkeyCallbackContextFor,
  HotkeyChord,
  HotkeyChordCallbackContext,
  HotkeyChordOptions,
  HotkeyOptionsFor,
  HotkeySequence,
  HotkeySequenceCallbackContext,
  HotkeySequenceOptions,
  PlatformHotkeys,
  RegisterableHotkey,
} from '../src'
import type { AdapterHotkeyDefinition } from '../src/adapter'

type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false

function press(key: string, init: KeyboardEventInit = {}) {
  keydown({ key, ...init, target: document })
  keyup({ key, ...init, target: document })
}

const redo = { default: 'Mod+Y', mac: 'Mod+Shift+Z' } as const

afterEach(() => {
  HotkeyManager.resetInstance()
  vi.restoreAllMocks()
})

describe('resolvePlatformHotkey', () => {
  it('returns the entry for the platform, then the default', () => {
    expect(resolvePlatformHotkey(redo, 'mac')).toBe('Mod+Shift+Z')
    expect(resolvePlatformHotkey(redo, 'windows')).toBe('Mod+Y')
    expect(resolvePlatformHotkey(redo, 'linux')).toBe('Mod+Y')
  })

  it('returns null for a platform set to null, and for a missing entry', () => {
    const preferences = { default: null, mac: 'Mod+,' } as const
    expect(resolvePlatformHotkey(preferences, 'mac')).toBe('Mod+,')
    expect(resolvePlatformHotkey(preferences, 'windows')).toBeNull()
    expect(
      resolvePlatformHotkey({ default: 'Mod+Y', linux: null }, 'linux'),
    ).toBeNull()
    expect(
      resolvePlatformHotkey({ mac: 'Mod+,' } as never, 'windows'),
    ).toBeNull()
  })

  it('passes a chord, a sequence, a chord object, and no hotkey through', () => {
    const sequence = ['G', 'G'] as const
    const raw = { key: 'S', mod: true } as const
    expect(resolvePlatformHotkey('Mod+S', 'mac')).toBe('Mod+S')
    expect(resolvePlatformHotkey(sequence, 'mac')).toBe(sequence)
    expect(resolvePlatformHotkey(raw, 'mac')).toBe(raw)
    expect(resolvePlatformHotkey(null, 'mac')).toBeNull()
    expect(resolvePlatformHotkey(undefined, 'mac')).toBeNull()
  })

  it('reads the detected platform by default', () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Macintosh')
    expect(resolvePlatformHotkey(redo)).toBe('Mod+Shift+Z')
  })
})

describe('HotkeyManager with a hotkey per platform', () => {
  it('registers the entry for the registration platform', () => {
    const manager = HotkeyManager.getInstance()
    const callback = vi.fn()
    manager.register(redo, callback, { platform: 'mac' })
    expect(
      [...manager.registrations.state.values()].map(
        (registration) => toHotkeyRegistrationView(registration).hotkey,
      ),
    ).toEqual(['Mod+Shift+Z'])

    press('y', { metaKey: true })
    expect(callback).not.toHaveBeenCalled()
    press('z', { metaKey: true, shiftKey: true })
    expect(callback).toHaveBeenCalledTimes(1)
    expect(callback.mock.calls[0]![1]).toMatchObject({
      kind: 'chord',
      hotkey: 'Mod+Shift+Z',
    })
  })

  it('registers the default on a platform without an entry', () => {
    const manager = HotkeyManager.getInstance()
    const callback = vi.fn()
    manager.register(redo, callback, { platform: 'windows' })
    press('y', { ctrlKey: true })
    expect(callback).toHaveBeenCalledTimes(1)
  })

  it('uses the manager platform when the options set none', () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Macintosh')
    const manager = HotkeyManager.getInstance()
    const callback = vi.fn()
    manager.register(redo, callback)
    press('z', { metaKey: true, shiftKey: true })
    expect(callback).toHaveBeenCalledTimes(1)
  })

  it('registers a sequence entry as a sequence', () => {
    const manager = HotkeyManager.getInstance()
    const callback = vi.fn()
    manager.register({ default: 'Mod+K', mac: ['G', 'K'] }, callback, {
      platform: 'mac',
    })
    press('g')
    press('k')
    expect(callback.mock.calls[0]![1]).toMatchObject({ kind: 'sequence' })
  })

  it('registers nothing on a platform set to null', () => {
    const manager = HotkeyManager.getInstance()
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const handle = manager.register({ default: null, mac: 'Mod+,' }, () => {}, {
      platform: 'windows',
    })
    expect(handle.isActive).toBe(false)
    expect(manager.getRegistrationCount()).toBe(0)
    expect(warn).not.toHaveBeenCalled()
  })

  it('finds a registration by the object it was registered with', () => {
    const manager = HotkeyManager.getInstance()
    manager.register(redo, () => {}, { platform: 'mac' })
    expect(manager.isRegistered(redo)).toBe(true)
    expect(manager.hasActiveRegistration(redo)).toBe(true)
    expect(manager.isRegistered('Mod+Shift+Z')).toBe(true)
    expect(manager.isRegistered({ default: 'Mod+J', mac: 'Mod+L' })).toBe(false)
    expect(manager.hasActiveRegistration({ default: 'Mod+J', mac: null })).toBe(
      false,
    )
  })
})

describe('adapter bindings with a hotkey per platform', () => {
  it('registers again when the platform changes', () => {
    const bindings = createHotkeyBindings()
    const callback = vi.fn()
    const views = () =>
      [...HotkeyManager.getInstance().registrations.state.values()].map(
        (registration) => registration.hotkey,
      )
    const definitions = (platform: 'mac' | 'windows') =>
      prepareHotkeyDefinitions([{ hotkey: redo, callback }], {
        defaults: { platform },
      })

    bindings.update(definitions('mac'))
    expect(views()).toEqual(['Mod+Shift+Z'])
    bindings.update(definitions('windows'))
    expect(views()).toEqual(['Mod+Y'])
    bindings.destroy()
  })

  it('shows a hint for the entry of the platform', () => {
    HotkeyManager.getInstance().register(redo, () => {}, { platform: 'mac' })
    const options = { platform: 'mac' } as const
    expect(isHotkeyHintVisible(redo, holding('Meta', 'Shift'), options)).toBe(
      true,
    )
    expect(
      isHotkeyHintVisible(
        { default: null, mac: null },
        holding('Meta'),
        options,
      ),
    ).toBe(false)
  })
})

describe('formatting a hotkey per platform', () => {
  it('formats the entry for the platform', () => {
    expect(formatForDisplay(redo, { platform: 'windows' })).toBe('Ctrl+Y')
    expect(formatForDisplay(redo, { platform: 'mac' })).toBe('⇧ ⌘ Z')
    expect(formatForDisplay(redo, { platform: 'mac', parts: true })).toEqual([
      '⇧',
      '⌘',
      'Z',
    ])
    expect(formatForAria(redo, { platform: 'windows' })).toBe('Control+Y')
    expect(formatForAria(redo, { platform: 'mac' })).toBe('Shift+Meta+Z')
  })

  it('formats an unbound platform as nothing', () => {
    const preferences = { default: null, mac: 'Mod+,' } as const
    expect(formatForDisplay(preferences, { platform: 'windows' })).toBe('')
    expect(
      formatForDisplay(preferences, { platform: 'windows', parts: true }),
    ).toEqual([])
    expect(formatForAria(preferences, { platform: 'windows' })).toBeUndefined()
  })

  it('reveals a hint from the entry for the platform', () => {
    expect(matchesHeldModifiers(redo, ['Shift'], { platform: 'mac' })).toBe(
      true,
    )
    expect(matchesHeldModifiers(redo, ['Shift'], { platform: 'windows' })).toBe(
      false,
    )
    expect(
      matchesHeldModifiers({ default: null, mac: 'Mod+,' }, ['Control'], {
        platform: 'windows',
      }),
    ).toBe(false)
  })

  it('names a physical key when any entry does', () => {
    expect(namesPhysicalKey({ default: 'Mod+Y', mac: 'Mod+[KeyZ]' })).toBe(true)
    expect(namesPhysicalKey(redo)).toBe(false)
    expect(namesPhysicalKey({ default: null, mac: null })).toBe(false)
  })
})

describe('app hotkeys with a hotkey per platform', () => {
  const appHotkeys = defineAppHotkeys({
    'edit.redo': {
      hotkey: { default: 'Mod+Y', mac: 'Mod+Shift+Z' },
      options: { requireReset: true },
    },
    'app.preferences': { hotkey: { default: null, mac: ['Mod+,'] } },
    'nav.back': {
      hotkey: { default: ['G', 'B'], linux: ['G', 'P'] },
      options: { timeout: 500 },
    },
    'doc.save': { hotkey: 'Mod+S' },
  })

  it('keeps the object as the hotkey and the default', () => {
    expect(appHotkeys['edit.redo'].hotkey).toEqual({
      default: 'Mod+Y',
      mac: 'Mod+Shift+Z',
    })
    expect(appHotkeys['edit.redo'].defaultHotkey).toBe(
      appHotkeys['edit.redo'].hotkey,
    )
    // A one-step sequence is its chord, as for a plain hotkey.
    expect(appHotkeys['app.preferences'].hotkey).toEqual({
      default: null,
      mac: 'Mod+,',
    })
  })

  it('registers the entry for the platform through an adapter', () => {
    const store = new AppHotkeysStore(appHotkeys, { platform: 'mac' })
    const bindings = createHotkeyBindings()
    bindings.update(
      prepareHotkeyDefinitions(
        [
          { hotkey: appHotkeys['edit.redo'], callback: () => {} },
          { hotkey: appHotkeys['app.preferences'], callback: () => {} },
        ],
        { appHotkeysStore: store, defaults: { platform: 'windows' } },
      ),
    )
    const registrations = [
      ...HotkeyManager.getInstance().registrations.state.values(),
    ]
    expect(registrations.map((registration) => registration.hotkey)).toEqual([
      'Mod+Y',
    ])
    expect(registrations[0]!.options).toMatchObject({
      appHotkeyId: 'edit.redo',
      requireReset: true,
    })
    bindings.destroy()
  })

  it('reports a platform set to null as unbound', () => {
    const status = (platform: 'mac' | 'windows') =>
      new AppHotkeysStore(appHotkeys, { platform })
        .getList([])
        .find((item) => item.appHotkey.id === 'app.preferences')!.status
    expect(status('windows')).toBe('unbound')
    expect(status('mac')).toBe('inactive')
  })

  it('replaces the whole object with a custom hotkey', () => {
    const onCustomHotkeysChange = vi.fn()
    const store = new AppHotkeysStore(appHotkeys, {
      platform: 'mac',
      onCustomHotkeysChange,
    })
    expect(isCustomHotkey(store.get('edit.redo')!, 'mac')).toBe(false)

    expect(store.setCustomHotkey('edit.redo', 'Mod+Shift+Y')).toEqual([])
    expect(store.get('edit.redo')!.hotkey).toBe('Mod+Shift+Y')
    expect(isCustomHotkey(store.get('edit.redo')!, 'mac')).toBe(true)
    expect(onCustomHotkeysChange).toHaveBeenLastCalledWith({
      'edit.redo': 'Mod+Shift+Y',
    })

    store.resetCustomHotkey('edit.redo')
    expect(store.get('edit.redo')!.hotkey).toBe(appHotkeys['edit.redo'].hotkey)
  })

  it('drops a custom hotkey equal to the default for the platform', () => {
    const store = new AppHotkeysStore(appHotkeys, { platform: 'mac' })
    store.setCustomHotkey('edit.redo', 'Mod+Shift+Z')
    expect(store.customHotkeys).toEqual({})
    // Equal to the default of another platform is still a customization.
    store.setCustomHotkey('edit.redo', 'Mod+Y')
    expect(store.customHotkeys).toEqual({ 'edit.redo': 'Mod+Y' })
  })

  it('finds conflicts with the entry for the platform', () => {
    const conflicts = (platform: 'mac' | 'windows', hotkey: Hotkey) =>
      new AppHotkeysStore(appHotkeys, { platform })
        .findConflicts('doc.save', hotkey)
        .map((appHotkey) => appHotkey.id)
    expect(conflicts('mac', 'Mod+Shift+Z')).toEqual(['edit.redo'])
    expect(conflicts('windows', 'Mod+Shift+Z')).toEqual([])
    expect(conflicts('windows', 'Mod+Y')).toEqual(['edit.redo'])
    expect(conflicts('windows', 'Mod+,')).toEqual([])
  })

  it('ignores a saved object, as before', () => {
    const store = new AppHotkeysStore(appHotkeys, {
      platform: 'mac',
      customHotkeys: { 'edit.redo': { mac: 'Mod+J' } } as never,
    })
    expect(store.customHotkeys).toEqual({})
  })

  it('types the default by the kind of its entries', () => {
    // Assignable both ways. `toEqualTypeOf` compares these objects of chord
    // unions member by member, which takes minutes.
    const redoType: Same<
      (typeof appHotkeys)['edit.redo'],
      AppHotkey<'edit.redo', PlatformHotkeys<HotkeyChord>>
    > = true
    const backType: Same<
      (typeof appHotkeys)['nav.back'],
      AppHotkey<'nav.back', PlatformHotkeys<HotkeySequence>>
    > = true
    const saveType: Same<
      (typeof appHotkeys)['doc.save'],
      AppHotkey<'doc.save', HotkeyChord>
    > = true
    const effectiveType: Same<
      (typeof appHotkeys)['edit.redo']['hotkey'],
      AppHotkeyBinding
    > = true
    // @ts-expect-error a sequence per platform is not a chord per platform
    const wrongKind: Same<
      (typeof appHotkeys)['nav.back'],
      AppHotkey<'nav.back', PlatformHotkeys<HotkeyChord>>
    > = true
    expect([redoType, backType, saveType, effectiveType, wrongKind]).toEqual(
      Array(5).fill(true),
    )

    defineAppHotkeys({
      a: {
        hotkey: { default: 'Mod+Y', mac: 'Mod+J' },
        // @ts-expect-error timeout applies only to sequences
        options: { timeout: 1 },
      },
      b: {
        hotkey: { default: ['G', 'B'], mac: ['G', 'P'] },
        // @ts-expect-error requireReset applies only to chords
        options: { requireReset: true },
      },
      // Mixed kinds accept both
      c: {
        hotkey: { default: 'Mod+K', mac: ['G', 'K'] },
        options: { timeout: 1, requireReset: true },
      },
      // @ts-expect-error not a hotkey
      d: { hotkey: { default: 'Mdo+Y', mac: 'Mod+J' } },
      // @ts-expect-error there is no default
      e: { hotkey: { mac: 'Mod+J', windows: 'Mod+Y', linux: 'Mod+Y' } },
      // @ts-expect-error not a platform
      f: { hotkey: { default: 'Mod+Y', macos: 'Mod+J' } },
    })
  })
})

describe('types of a hotkey per platform', () => {
  it('is a registerable hotkey', () => {
    expectTypeOf(redo).toExtend<RegisterableHotkey>()
    expectTypeOf<{
      default: 'Mod+J'
      windows: null
      linux: ['G', 'G']
    }>().toExtend<RegisterableHotkey>()
    expectTypeOf<{
      mac: 'Mod+J'
      windows: 'Mod+Y'
      linux: 'Mod+Y'
    }>().not.toExtend<RegisterableHotkey>()
    expectTypeOf<{ default: 'Mdo+Y' }>().not.toExtend<RegisterableHotkey>()
  })

  it('rejects an object that mixes a chord object and platforms', () => {
    expectTypeOf<{
      key: 'S'
      mod: true
      mac: 'Mod+S'
    }>().not.toExtend<RegisterableHotkey>()
    expectTypeOf<{
      default: 'Mod+Y'
      mac: 'Mod+J'
      mod: true
      key: 'S'
    }>().not.toExtend<RegisterableHotkey>()
    expectTypeOf<{
      default: 'Mod+Y'
      code: 'KeyS'
    }>().not.toExtend<RegisterableHotkey>()
    expectTypeOf<{ key: 'S'; mod: true }>().toExtend<RegisterableHotkey>()

    const manager = HotkeyManager.getInstance()
    // @ts-expect-error a chord object can't name a platform
    manager.register({ key: 'S', mod: true, mac: 'Mod+S' }, () => {})
    // @ts-expect-error a platform object can't name a key
    manager.register({ default: 'Mod+Y', key: 'S' }, () => {})
  })

  it('types the callback and the options by the kind of the entries', () => {
    expectTypeOf<
      HotkeyCallbackContextFor<typeof redo>
    >().toEqualTypeOf<HotkeyChordCallbackContext>()
    expectTypeOf<
      HotkeyCallbackContextFor<{ default: ['G', 'B']; mac: null }>
    >().toEqualTypeOf<HotkeySequenceCallbackContext>()
    expectTypeOf<
      HotkeyCallbackContextFor<{ default: 'Mod+K'; mac: ['G', 'K'] }>
    >().toEqualTypeOf<
      HotkeyChordCallbackContext | HotkeySequenceCallbackContext
    >()
    expectTypeOf<
      HotkeyOptionsFor<typeof redo>
    >().toEqualTypeOf<HotkeyChordOptions>()
    expectTypeOf<
      HotkeyOptionsFor<{ default: ['G', 'B']; mac: null }>
    >().toEqualTypeOf<HotkeySequenceOptions>()

    const manager = HotkeyManager.getInstance()
    manager.register(
      { default: 'Mod+Y', mac: 'Mod+Shift+Z' },
      (_event, context) => {
        expectTypeOf(context).toEqualTypeOf<HotkeyChordCallbackContext>()
      },
      { requireReset: true },
    )
    manager.register(
      { default: 'Mod+Y', mac: 'Mod+Shift+Z' },
      () => {},
      // @ts-expect-error timeout applies only to sequences
      { timeout: 500 },
    )
  })

  it('takes kind-specific options in an adapter definition', () => {
    const definitions: Array<AdapterHotkeyDefinition<HTMLElement>> = [
      { hotkey: redo, callback: () => {}, options: { requireReset: true } },
      {
        hotkey: { default: ['G', 'B'], mac: ['G', 'P'] },
        callback: () => {},
        options: { timeout: 500 },
      },
    ]
    expect(definitions).toHaveLength(2)
  })
})

describe('what devtools read', () => {
  it('keeps the hotkey per platform on the registration view', () => {
    const manager = HotkeyManager.getInstance()
    manager.register(redo, () => {}, { platform: 'mac' })
    manager.register('Mod+S', () => {}, { platform: 'mac' })
    expect(
      [...manager.registrations.state.values()].map(
        (registration) =>
          toHotkeyRegistrationView(registration).platformHotkeys,
      ),
    ).toEqual([redo, undefined])
  })

  it('exposes the platform of an app hotkeys store', () => {
    const store = new AppHotkeysStore(defineAppHotkeys({}), {
      platform: 'windows',
    })
    expect(store.platform).toBe('windows')
    store.setOptions({ platform: 'mac' })
    expect(store.platform).toBe('mac')
  })
})

describe('keys a hotkey per platform cannot have', () => {
  it('rejects chord fields and unknown keys', () => {
    const check = (manager: HotkeyManager) => {
      // @ts-expect-error macos is not a platform
      manager.register({ default: 'Mod+Y', macos: 'Mod+J' }, () => {})
      // @ts-expect-error there is no default
      manager.register({ mac: 'Mod+G', windows: 'F3', linux: 'F3' }, () => {})
      // @ts-expect-error a platform object can't name a modifier
      manager.register({ default: 'Mod+Y', shift: true }, () => {})
      defineAppHotkeys({
        // @ts-expect-error a platform object can't name a key
        save: { hotkey: { default: 'Mod+S', key: 'S' } },
      })
    }
    expect(check).toBeTypeOf('function')
  })
})

describe('types found in review', () => {
  it('returns parts for a hotkey per platform', () => {
    const options = { platform: 'windows', parts: true } as const
    const chord = formatForDisplay(redo, options)
    expectTypeOf(chord).toEqualTypeOf<Array<string>>()
    expect(chord).toEqual(['Ctrl', 'Y'])
    const sequence = formatForDisplay({ default: ['G', 'B'] }, options)
    expectTypeOf(sequence).toEqualTypeOf<Array<Array<string>>>()
    expect(sequence).toEqual([['G'], ['B']])
  })

  it('rejects an unknown key on a hotkey held in a variable', () => {
    const binding = { default: 'Mod+Y', macos: 'Mod+Shift+Z' } as const
    const check = () =>
      defineAppHotkeys({
        // @ts-expect-error macos is not a platform
        redo: { hotkey: binding },
      })
    expect(check).toBeTypeOf('function')
    expect(defineAppHotkeys({ redo: { hotkey: redo } }).redo.hotkey).toEqual(
      redo,
    )
    const either = {} as
      | { default: 'Mod+Y'; macos: 'Mod+Shift+Z' }
      | { default: 'Mod+Y'; windows: 'Mod+Shift+Y' }
    const checkUnion = () =>
      defineAppHotkeys({
        // @ts-expect-error macos is not a platform
        redo: { hotkey: either },
      })
    expect(checkUnion).toBeTypeOf('function')
    const typed: PlatformHotkeys<Hotkey> = { default: 'Mod+Y' }
    expect(defineAppHotkeys({ redo: { hotkey: typed } }).redo.hotkey).toEqual(
      typed,
    )
  })
})
