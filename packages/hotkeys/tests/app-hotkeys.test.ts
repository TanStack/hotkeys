import { afterEach, describe, expect, expectTypeOf, it, vi } from 'vitest'
import {
  AppHotkeysStore,
  HotkeyManager,
  defineAppHotkeys,
  getAppHotkeyRegistrationOptions,
  isAppHotkey,
  isCustomHotkey,
  parseHotkey,
  provideAppHotkeys,
  publishAppHotkeysStore,
  resolveAppHotkey,
  toHotkeyRegistrationView,
} from '../src'
import {
  announceLiveHotkeys,
  createFormatter,
  getHotkeyRegistrationViews,
  namesPhysicalKey,
} from '../src/adapter'
import { formatForAria as coreFormatForAria } from '../src/format'
import type {
  AppHotkey,
  CustomHotkeys,
  HotkeyChord,
  HotkeySequence,
} from '../src'

const appHotkeys = defineAppHotkeys({
  'doc.save': {
    hotkey: 'Mod+S',
    meta: { name: 'Save', group: 'Document' },
    options: { requireReset: true },
  },
  'doc.find': { hotkey: 'Mod+F', scope: 'editor' },
  'palette.open': { hotkey: null, meta: { name: 'Command palette' } },
  'nav.home': {
    hotkey: ['G', 'H'],
    meta: { name: 'Go home' },
    options: { timeout: 500 },
  },
  'nav.single': { hotkey: ['Escape'] },
})

afterEach(() => {
  HotkeyManager.resetInstance()
  vi.restoreAllMocks()
})

describe('defineAppHotkeys', () => {
  it('brands each entry and records its id and default hotkey', () => {
    expect(appHotkeys['doc.save']).toMatchObject({
      '~appHotkey': true,
      id: 'doc.save',
      hotkey: 'Mod+S',
      defaultHotkey: 'Mod+S',
      meta: { name: 'Save', group: 'Document' },
      options: { requireReset: true },
    })
    expect(appHotkeys['nav.home'].hotkey).toEqual(['G', 'H'])
    expect(appHotkeys['palette.open'].hotkey).toBeNull()
  })

  it('stores a one-step sequence as its chord', () => {
    expect(appHotkeys['nav.single'].hotkey).toBe('Escape')
  })

  it('types entries by id and rejects options for the other kind', () => {
    expectTypeOf(appHotkeys['doc.save']).toEqualTypeOf<
      AppHotkey<'doc.save', HotkeyChord>
    >()
    expectTypeOf(appHotkeys['nav.home']).toEqualTypeOf<
      AppHotkey<'nav.home', HotkeySequence>
    >()
    expectTypeOf(appHotkeys['nav.single']).toEqualTypeOf<
      AppHotkey<'nav.single', HotkeyChord>
    >()
    expectTypeOf(appHotkeys['palette.open']).toEqualTypeOf<
      AppHotkey<'palette.open', null>
    >()
    defineAppHotkeys({
      // @ts-expect-error timeout applies only to sequences
      a: { hotkey: 'Mod+S', options: { timeout: 500 } },
    })
    defineAppHotkeys({
      // @ts-expect-error requireReset applies only to chords
      b: { hotkey: ['G', 'H'], options: { requireReset: true } },
    })
    defineAppHotkeys({
      // @ts-expect-error not a hotkey
      c: { hotkey: 'Mod+NotAKey' },
    })
    defineAppHotkeys({
      // @ts-expect-error not an option
      d: { hotkey: 'Mod+S', options: { notAnOption: true } },
    })
    defineAppHotkeys({
      // @ts-expect-error not an option
      e: { hotkey: ['G', 'H'], options: { notAnOption: true } },
    })
    defineAppHotkeys({
      // An unbound entry accepts the options of either kind.
      f: { hotkey: null, options: { timeout: 500, requireReset: true } },
      g: { hotkey: 'Mod+S', options: { requireReset: true } },
      h: { hotkey: ['G', 'H'], options: { timeout: 500 } },
    })
  })

  it('accepts the app hotkeys of another call, keeping their types', () => {
    const profileHotkeys = defineAppHotkeys({
      'profile.edit': { hotkey: 'Mod+E', meta: { name: 'Edit profile' } },
    })
    const combined = defineAppHotkeys({
      ...appHotkeys,
      ...profileHotkeys,
      'help.open': { hotkey: '?' },
      renamed: appHotkeys['nav.home'],
    })

    expect(combined['nav.home']).toMatchObject({
      '~appHotkey': true,
      id: 'nav.home',
      hotkey: ['G', 'H'],
      defaultHotkey: ['G', 'H'],
      meta: { name: 'Go home' },
      options: { timeout: 500 },
    })
    expect(combined['profile.edit'].meta).toEqual({ name: 'Edit profile' })
    expect(combined.renamed.id).toBe('renamed')

    expectTypeOf(combined['doc.save']).toEqualTypeOf<
      AppHotkey<'doc.save', HotkeyChord>
    >()
    expectTypeOf(combined['nav.home']).toEqualTypeOf<
      AppHotkey<'nav.home', HotkeySequence>
    >()
    expectTypeOf(combined['palette.open']).toEqualTypeOf<
      AppHotkey<'palette.open', null>
    >()
    expectTypeOf(combined['profile.edit']).toEqualTypeOf<
      AppHotkey<'profile.edit', HotkeyChord>
    >()
    expectTypeOf(combined['help.open']).toEqualTypeOf<
      AppHotkey<'help.open', HotkeyChord>
    >()
    expectTypeOf(combined.renamed).toEqualTypeOf<
      AppHotkey<'renamed', HotkeySequence>
    >()
    defineAppHotkeys({
      ...appHotkeys,
      // @ts-expect-error timeout applies only to sequences
      a: { hotkey: 'Mod+S', options: { timeout: 500 } },
    })
  })

  it('types conditional and nullable hotkeys like the declared values', () => {
    const flag = Math.random() > 0.5
    const original = defineAppHotkeys({ x: { hotkey: 'G' } })
    const result = defineAppHotkeys({
      mixed: { hotkey: flag ? (['G'] as const) : (['G', 'G'] as const) },
      nullable: { ...original.x, hotkey: flag ? ('G' as const) : null },
    })
    expectTypeOf(result.mixed).toEqualTypeOf<
      AppHotkey<'mixed', HotkeyChord | HotkeySequence>
    >()
    expectTypeOf(result.nullable).toEqualTypeOf<
      AppHotkey<'nullable', HotkeyChord | null>
    >()
    defineAppHotkeys({
      // @ts-expect-error not a hotkey
      y: { hotkey: {} as {} | null },
    })
    const unchecked = 'Mod+S' as string | ReadonlyArray<string> | null
    defineAppHotkeys({
      // @ts-expect-error may not be a hotkey
      w: { hotkey: unchecked },
    })
    const maybeSequence = ['G', 'S'] as HotkeySequence | null
    const replaced = defineAppHotkeys({
      v: {
        ...original.x,
        hotkey: maybeSequence,
        options: { timeout: 500 },
      },
    })
    expectTypeOf(replaced.v).toEqualTypeOf<
      AppHotkey<'v', HotkeySequence | null>
    >()
    defineAppHotkeys({
      // @ts-expect-error not a hotkey
      z: { hotkey: 1 },
    })
    const maybe = Math.random() > 0.5 ? null : undefined
    defineAppHotkeys({
      conditional: {
        hotkey: flag ? ['G', 'H'] : ['G', 'J'],
        options: { timeout: 500 },
      },
      fallback: { hotkey: maybe ?? ['G', 'H'], options: { timeout: 500 } },
    })
    defineAppHotkeys({
      conditional: {
        hotkey: flag ? ['G', 'H'] : ['G', 'J'],
        // @ts-expect-error requireReset applies only to chords
        options: { requireReset: true },
      },
    })
    defineAppHotkeys({
      fallback: {
        hotkey: maybe ?? ['G', 'H'],
        // @ts-expect-error requireReset applies only to chords
        options: { requireReset: true },
      },
    })
  })

  it('checks a spread-in app hotkey whose hotkey or options change', () => {
    const changed = defineAppHotkeys({
      sequence: { ...appHotkeys['doc.save'], hotkey: ['G', 'S'] },
      chord: { ...appHotkeys['doc.save'], options: { requireReset: false } },
      unbound: { ...appHotkeys['nav.home'], hotkey: null },
    })
    expectTypeOf(changed.unbound).toEqualTypeOf<AppHotkey<'unbound', null>>()
    expect(changed.sequence.defaultHotkey).toEqual(['G', 'S'])
    expectTypeOf(changed.sequence).toEqualTypeOf<
      AppHotkey<'sequence', HotkeySequence>
    >()
    expectTypeOf(changed.chord).toEqualTypeOf<AppHotkey<'chord', HotkeyChord>>()
    defineAppHotkeys({
      // @ts-expect-error timeout applies only to sequences
      a: { ...appHotkeys['doc.save'], options: { timeout: 500 } },
    })
    defineAppHotkeys({
      b: {
        ...appHotkeys['doc.save'],
        hotkey: ['G', 'H'],
        // @ts-expect-error requireReset applies only to chords
        options: { requireReset: true },
      },
    })
  })

  it('isAppHotkey distinguishes app hotkeys from hotkeys', () => {
    expect(isAppHotkey(appHotkeys['doc.save'])).toBe(true)
    expect(isAppHotkey('Mod+S')).toBe(false)
    expect(isAppHotkey({ key: 'S', mod: true })).toBe(false)
    expect(isAppHotkey(['G', 'H'])).toBe(false)
  })
})

describe('AppHotkeysStore', () => {
  it('applies saved custom hotkeys and keeps unchanged entries', () => {
    const store = new AppHotkeysStore(appHotkeys, {
      customHotkeys: { 'doc.save': ['Mod+K', 'S'], 'doc.find': null },
    })
    expect(store.appHotkeys['doc.save']).toMatchObject({
      hotkey: ['Mod+K', 'S'],
      defaultHotkey: 'Mod+S',
    })
    expect(store.appHotkeys['doc.find'].hotkey).toBeNull()
    expect(store.appHotkeys['nav.home']).toBe(appHotkeys['nav.home'])
  })

  it('silently ignores unknown ids and invalid saved hotkeys', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const store = new AppHotkeysStore(appHotkeys, {
      customHotkeys: {
        removed: 'Mod+R',
        'doc.save': 'Hyper+S',
        'nav.home': [],
        'doc.find': ['Mod+G'],
      } as unknown as CustomHotkeys<typeof appHotkeys>,
    })
    expect(warn).not.toHaveBeenCalled()
    expect(store.customHotkeys).toEqual({ 'doc.find': 'Mod+G' })
  })

  it('sets, unbinds, and resets custom hotkeys, saving only differences', () => {
    const onCustomHotkeysChange = vi.fn()
    const store = new AppHotkeysStore(appHotkeys, {
      onCustomHotkeysChange,
      platform: 'mac',
    })

    expect(store.setCustomHotkey('doc.save', 'Mod+Shift+S')).toEqual([])
    const save = store.appHotkeys['doc.save']
    expect(store.setCustomHotkey('palette.open', ['Mod+P'])).toEqual([])
    expect(store.setCustomHotkey('doc.find', null)).toEqual([])
    expect(store.appHotkeys['doc.save']).toBe(save)
    expect(onCustomHotkeysChange).toHaveBeenLastCalledWith({
      'doc.save': 'Mod+Shift+S',
      'palette.open': 'Mod+P',
      'doc.find': null,
    })

    // Setting the default again removes the customization.
    store.setCustomHotkey('doc.save', 'Meta+S')
    expect(store.customHotkeys).not.toHaveProperty('doc.save')

    store.resetCustomHotkey('palette.open')
    expect(store.appHotkeys['palette.open'].hotkey).toBeNull()

    store.resetCustomHotkeys()
    expect(onCustomHotkeysChange).toHaveBeenLastCalledWith({})
    expect(store.appHotkeys['doc.find'].hotkey).toBe('Mod+F')
  })

  it('rejects conflicting custom hotkeys without changing anything', () => {
    const onCustomHotkeysChange = vi.fn()
    const store = new AppHotkeysStore(appHotkeys, { onCustomHotkeysChange })
    const conflicts = store.setCustomHotkey('palette.open', 'Mod+S')
    expect(conflicts.map((c) => c.id)).toEqual(['doc.save'])
    expect(onCustomHotkeysChange).not.toHaveBeenCalled()
    expect(store.appHotkeys['palette.open'].hotkey).toBeNull()
  })

  // Loading drops values that aren't hotkeys, so a saved '' would bring the
  // default back after a reload.
  it.each([[''], ['Foo+Bar'], [['G', '']]])(
    'refuses to save %j and warns in development',
    (value) => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
      const onCustomHotkeysChange = vi.fn()
      const store = new AppHotkeysStore(appHotkeys, { onCustomHotkeysChange })
      store.setCustomHotkey('doc.save', 'Mod+K')
      onCustomHotkeysChange.mockClear()
      expect(store.setCustomHotkey('doc.save', value as never)).toEqual([])
      expect(onCustomHotkeysChange).not.toHaveBeenCalled()
      expect(store.appHotkeys['doc.save'].hotkey).toBe('Mod+K')
      expect(warn).toHaveBeenCalledWith(
        expect.stringContaining("setCustomHotkey('doc.save') ignored"),
      )
    },
  )

  it('warns in development about an unknown id', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const onCustomHotkeysChange = vi.fn()
    const store = new AppHotkeysStore(appHotkeys, { onCustomHotkeysChange })
    expect(store.setCustomHotkey('doc.typo' as never, 'Mod+K')).toEqual([])
    expect(onCustomHotkeysChange).not.toHaveBeenCalled()
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining("unknown app hotkey id: 'doc.typo'"),
    )
  })

  it('treats scopes and sequence prefixes when finding conflicts', () => {
    const store = new AppHotkeysStore(
      defineAppHotkeys({
        top: { hotkey: ['G', 'G'] },
        grid: { hotkey: 'G', scope: 'grid' },
        modalClose: { hotkey: 'Escape', scope: 'modal' },
        editorClose: { hotkey: 'Mod+W', scope: 'editor' },
      }),
    )
    expect(store.findConflicts('grid', 'G').map((c) => c.id)).toEqual(['top'])
    expect(store.findConflicts('editorClose', 'Escape')).toEqual([])
    expect(store.findConflicts('top', ['G']).map((c) => c.id)).toEqual(['grid'])
  })

  it('keeps custom hotkeys for remaining ids when declarations change', () => {
    const store = new AppHotkeysStore(appHotkeys, {
      customHotkeys: { 'doc.save': 'Mod+Shift+S', 'doc.find': 'Mod+G' },
    })
    const next = defineAppHotkeys({ 'doc.save': { hotkey: 'Mod+S' } })
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    store.setAppHotkeys(next as never)
    expect(store.customHotkeys).toEqual({ 'doc.save': 'Mod+Shift+S' })
  })

  it('lists every app hotkey with live status', () => {
    const store = new AppHotkeysStore(appHotkeys, {
      customHotkeys: { 'nav.home': ['G', 'G'] },
      platform: 'mac',
    })
    const manager = HotkeyManager.getInstance()
    manager.register('Mod+S', () => {}, { appHotkeyId: 'doc.save' })
    manager.register('Mod+S', () => {}, {
      appHotkeyId: 'doc.save',
      conflictBehavior: 'allow',
      target: document.body,
    })
    manager.register('Mod+F', () => {}, {
      appHotkeyId: 'doc.find',
      enabled: false,
    })
    manager.register('Mod+P', () => {}, { appHotkeyId: 'palette.open' })

    const list = store.getList(
      [...manager.registrations.state.values()].map(toHotkeyRegistrationView),
    )
    expect(
      list.map((item) => [item.appHotkey.id, item.status, item.isCustom]),
    ).toEqual([
      ['doc.save', 'active', false],
      ['doc.find', 'disabled', false],
      ['palette.open', 'unbound', false],
      ['nav.home', 'inactive', true],
      ['nav.single', 'inactive', false],
    ])
    expect(list[0]!.registrations).toHaveLength(2)
  })
})

describe('adapter helpers', () => {
  it('tells whether a label names a physical key', () => {
    expect(namesPhysicalKey('Mod+[KeyQ]')).toBe(true)
    expect(namesPhysicalKey({ code: 'KeyQ', mod: true })).toBe(true)
    expect(namesPhysicalKey(['G', '[KeyH]'])).toBe(true)
    expect(namesPhysicalKey('Mod+Q')).toBe(false)
    expect(namesPhysicalKey({ key: 'Q' })).toBe(false)
    expect(namesPhysicalKey(['G', 'H'])).toBe(false)
    // The `[` and `]` characters name keys of their own
    expect(namesPhysicalKey('Mod+[')).toBe(false)
    expect(namesPhysicalKey('Mod+]')).toBe(false)
  })

  it('binds a formatter to the platform and layout it is given', () => {
    let layoutReads = 0
    const formatForAria = createFormatter(
      coreFormatForAria,
      () => 'mac',
      () => {
        layoutReads++
        return new Map([['KeyQ', 'a']])
      },
    )
    expect(formatForAria('Mod+K')).toBe('Meta+K')
    expect(formatForAria(null)).toBe(undefined)
    // Only a physical key reads the layout.
    expect(layoutReads).toBe(0)
    expect(formatForAria('Mod+[KeyQ]')).toBe('Meta+A')
    expect(layoutReads).toBe(1)
    // Options passed to the call win.
    expect(formatForAria('Mod+K', { platform: 'windows' })).toBe('Control+K')
    expect(
      formatForAria('[KeyQ]', { layoutMap: new Map([['KeyQ', 'q']]) }),
    ).toBe('Q')
  })

  it('announces only hotkeys that can fire', () => {
    const manager = HotkeyManager.getInstance()
    const formatForAria = announceLiveHotkeys(
      createFormatter(
        coreFormatForAria,
        () => 'mac',
        () => null,
      ),
      () => getHotkeyRegistrationViews(manager.registrations.state),
    )
    // Nothing has registered it.
    expect(formatForAria('Mod+K')).toBe(undefined)
    const handle = manager.register('Mod+K', () => {}, { platform: 'mac' })
    expect(formatForAria('Mod+K')).toBe('Meta+K')
    expect(formatForAria({ key: 'K', mod: true })).toBe('Meta+K')
    handle.setOptions({ enabled: false })
    expect(formatForAria('Mod+K')).toBe(undefined)
    handle.setOptions({ enabled: true })
    const close = manager.activateScope('dialog', { exclusive: true })
    expect(formatForAria('Mod+K')).toBe(undefined)
    close()
    manager.register('K', () => {}, { platform: 'mac' })
    expect(formatForAria('K')).toBe('K')
    manager.setSuspendCharacterKeys(true)
    expect(formatForAria('K')).toBe(undefined)
    expect(formatForAria('Mod+K')).toBe('Meta+K')
    manager.setSuspendCharacterKeys(false)
    // A hotkey on an element counts whether or not it has focus.
    const element = document.createElement('div')
    document.body.append(element)
    manager.register('Mod+J', () => {}, { platform: 'mac', target: element })
    expect(formatForAria('Mod+J')).toBe('Meta+J')
    element.remove()
  })

  it('matches a hotkey on the platform each side resolves it on', () => {
    const manager = HotkeyManager.getInstance()
    const formatForAria = announceLiveHotkeys(
      createFormatter(
        coreFormatForAria,
        () => 'windows',
        () => null,
      ),
      () => getHotkeyRegistrationViews(manager.registrations.state),
    )
    // A Windows Mod+S listens for Control, so Meta+S on macOS isn't live.
    manager.register('Mod+S', () => {}, { platform: 'windows' })
    expect(formatForAria('Mod+S')).toBe('Control+S')
    expect(formatForAria('Mod+S', { platform: 'mac' })).toBe(undefined)
    // A parsed chord keeps the modifiers it was parsed with.
    manager.register('Control+K', () => {}, { platform: 'mac' })
    expect(formatForAria(parseHotkey('Control+K', 'windows'))).toBe('Control+K')
  })

  it('resolves an app hotkey from the store by id', () => {
    const store = new AppHotkeysStore(appHotkeys, {
      customHotkeys: { 'doc.save': 'Mod+Shift+S' },
    })
    expect(resolveAppHotkey(appHotkeys['doc.save'], store).hotkey).toBe(
      'Mod+Shift+S',
    )
    expect(resolveAppHotkey(appHotkeys['doc.save'], null)).toBe(
      appHotkeys['doc.save'],
    )
  })

  it('builds registration options from declarations', () => {
    expect(getAppHotkeyRegistrationOptions(appHotkeys['doc.save'])).toEqual({
      requireReset: true,
      meta: { name: 'Save', group: 'Document' },
      appHotkeyId: 'doc.save',
    })
  })

  it('reports custom hotkeys using platform aliases', () => {
    const custom = { ...appHotkeys['doc.save'], hotkey: 'Meta+S' as const }
    expect(isCustomHotkey(custom, 'mac')).toBe(false)
    expect(isCustomHotkey(custom, 'windows')).toBe(true)
  })
})

describe('AppHotkeysStore.setOptions customHotkeys', () => {
  it('applies saved data that arrives after the store is created', () => {
    const onChange = vi.fn()
    const store = new AppHotkeysStore(appHotkeys, {
      onCustomHotkeysChange: onChange,
    })
    store.setOptions({ customHotkeys: { 'doc.save': 'Mod+Shift+S' } })
    expect(store.appHotkeys['doc.save'].hotkey).toBe('Mod+Shift+S')
    expect(store.customHotkeys).toEqual({ 'doc.save': 'Mod+Shift+S' })
    expect(onChange).not.toHaveBeenCalled()
  })

  it('keeps user changes when the same saved data is passed again', () => {
    const store = new AppHotkeysStore(appHotkeys, {
      customHotkeys: { 'doc.save': 'Mod+Shift+S' },
    })
    store.setCustomHotkey('doc.find', 'Mod+G')
    store.setOptions({ customHotkeys: { 'doc.save': 'Mod+Shift+S' } })
    store.setOptions({})
    expect(store.customHotkeys).toEqual({
      'doc.save': 'Mod+Shift+S',
      'doc.find': 'Mod+G',
    })
  })

  it('keeps user changes for {} when nothing was passed', () => {
    const store = new AppHotkeysStore(appHotkeys)
    store.setCustomHotkey('doc.find', 'Mod+G')
    store.setOptions({ customHotkeys: {} })
    expect(store.customHotkeys).toEqual({ 'doc.find': 'Mod+G' })
  })

  it('clears user changes when saved data changes from {} to null', () => {
    const store = new AppHotkeysStore(appHotkeys, { customHotkeys: {} })
    store.setCustomHotkey('doc.find', 'Mod+G')
    store.setOptions({ customHotkeys: null })
    expect(store.customHotkeys).toEqual({})
    store.setCustomHotkey('doc.find', 'Mod+G')
    store.setOptions({ customHotkeys: null })
    expect(store.customHotkeys).toEqual({ 'doc.find': 'Mod+G' })
  })

  it('leaves custom hotkeys unchanged for undefined, such as during a refetch', () => {
    const store = new AppHotkeysStore(appHotkeys, {
      customHotkeys: { 'doc.save': 'Mod+Shift+S' },
    })
    store.setCustomHotkey('doc.find', 'Mod+G')
    store.setOptions({ customHotkeys: undefined })
    store.setOptions({ customHotkeys: { 'doc.save': 'Mod+Shift+S' } })
    expect(store.customHotkeys).toEqual({
      'doc.save': 'Mod+Shift+S',
      'doc.find': 'Mod+G',
    })
  })

  it("replaces custom hotkeys with another user's data", () => {
    const store = new AppHotkeysStore(appHotkeys, {
      customHotkeys: { 'doc.save': 'Mod+Shift+S' },
    })
    store.setOptions({ customHotkeys: { 'nav.home': ['G', 'G'] } })
    expect(store.customHotkeys).toEqual({ 'nav.home': ['G', 'G'] })
    expect(store.appHotkeys['doc.save'].hotkey).toBe('Mod+S')
    store.setOptions({ customHotkeys: null })
    expect(store.customHotkeys).toEqual({})
  })

  it('sees saved data changed in place', () => {
    const saved: CustomHotkeys<typeof appHotkeys> = {}
    const store = new AppHotkeysStore(appHotkeys, { customHotkeys: saved })
    saved['doc.save'] = 'Mod+Shift+S'
    store.setOptions({ customHotkeys: saved })
    expect(store.customHotkeys).toEqual({ 'doc.save': 'Mod+Shift+S' })
  })

  it('drops invalid entries and does not notify when nothing changes', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const store = new AppHotkeysStore(appHotkeys)
    const listener = vi.fn()
    store.store.subscribe(listener)
    store.setOptions({
      customHotkeys: { 'doc.save': 42 } as unknown as CustomHotkeys<
        typeof appHotkeys
      >,
    })
    expect(store.customHotkeys).toEqual({})
    expect(listener).not.toHaveBeenCalled()
  })
})

describe('AppHotkeysStore.setOptions platform', () => {
  const isSaveCustom = (store: AppHotkeysStore<typeof appHotkeys>) =>
    store.getList([]).find((item) => item.appHotkey.id === 'doc.save')!.isCustom

  it('compares hotkeys on the new platform and notifies subscribers', () => {
    const store = new AppHotkeysStore(appHotkeys, {
      customHotkeys: { 'doc.save': 'Meta+S' },
      platform: 'mac',
    })
    const listener = vi.fn()
    const subscription = store.store.subscribe(listener)
    expect(isSaveCustom(store)).toBe(false)

    store.setOptions({ platform: 'windows' })

    expect(isSaveCustom(store)).toBe(true)
    expect(listener).toHaveBeenCalledTimes(1)
    subscription.unsubscribe()
  })

  it('notifies once, with the new hotkeys, when both change', () => {
    const store = new AppHotkeysStore(appHotkeys, { platform: 'mac' })
    const seen: Array<unknown> = []
    const subscription = store.store.subscribe(() =>
      seen.push(store.appHotkeys['doc.save'].hotkey),
    )

    store.setOptions({
      platform: 'windows',
      customHotkeys: { 'doc.save': 'Mod+Shift+S' },
    })

    expect(seen).toEqual(['Mod+Shift+S'])
    subscription.unsubscribe()
  })

  it('keeps saved hotkeys that only match on the current platform', () => {
    const store = new AppHotkeysStore(appHotkeys, {
      customHotkeys: { 'doc.save': 'Mod+G' },
      platform: 'mac',
    })

    // Equal to Mod+G on macOS, but not after a switch to Windows
    store.setOptions({ customHotkeys: { 'doc.save': 'Meta+G' } })
    store.setOptions({ platform: 'windows' })

    expect(store.appHotkeys['doc.save'].hotkey).toBe('Meta+G')
  })

  it('does not notify when the platform is unchanged or not passed', () => {
    const store = new AppHotkeysStore(appHotkeys, { platform: 'mac' })
    const listener = vi.fn()
    const subscription = store.store.subscribe(listener)

    store.setOptions({ platform: 'mac' })
    store.setOptions({ onCustomHotkeysChange: () => {} })

    expect(listener).not.toHaveBeenCalled()
    subscription.unsubscribe()
  })
})

describe('published app hotkeys', () => {
  afterEach(() => {
    HotkeyManager.resetInstance()
  })

  it('publishes a store and removes it on dispose', () => {
    const { store, dispose } = provideAppHotkeys(appHotkeys)
    expect(HotkeyManager.getInstance().appHotkeys.state).toBe(store)
    dispose()
    expect(HotkeyManager.getInstance().appHotkeys.state).toBeNull()
  })

  it('keeps a newer store when an older one is disposed', () => {
    const { dispose } = provideAppHotkeys(appHotkeys)
    const newer = new AppHotkeysStore(appHotkeys)
    const disposeNewer = publishAppHotkeysStore(newer)
    dispose()
    expect(HotkeyManager.getInstance().appHotkeys.state).toBe(newer)
    disposeNewer()
    expect(HotkeyManager.getInstance().appHotkeys.state).toBeNull()
  })
})
