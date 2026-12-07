import { describe, expect, expectTypeOf, it } from 'vitest'
import {
  AppHotkeysStore,
  defineAppHotkeys,
  findAppHotkeyConflicts,
} from '../src'
import type { AppHotkeyConflict, AppHotkeyConflictInput } from '../src'

describe('findAppHotkeyConflicts', () => {
  it('returns no conflicts when every hotkey is distinct', () => {
    const appHotkeys = defineAppHotkeys({
      'doc.save': { hotkey: 'Mod+S' },
      'doc.find': { hotkey: 'Mod+F' },
      'nav.home': { hotkey: ['G', 'H'] },
      'doc.print': { hotkey: null },
    })
    expect(findAppHotkeyConflicts(appHotkeys)).toEqual([])
  })

  it('reports a clash only on the platform where it happens', () => {
    const appHotkeys = defineAppHotkeys({
      'edit.redo': { hotkey: { default: 'Mod+Y', mac: 'Mod+Shift+Z' } },
      'view.zoom': { hotkey: { default: 'F2', mac: 'Mod+Shift+Z' } },
    })
    expect(findAppHotkeyConflicts(appHotkeys)).toEqual([
      {
        platform: 'mac',
        ids: ['edit.redo', 'view.zoom'],
        hotkeys: ['Mod+Shift+Z', 'Mod+Shift+Z'],
      },
    ])
  })

  it('reports each clashing pair once per platform', () => {
    const appHotkeys = defineAppHotkeys({
      a: { hotkey: 'Mod+K' },
      b: { hotkey: 'Mod+K' },
    })
    expect(
      findAppHotkeyConflicts(appHotkeys).map((conflict) => conflict.platform),
    ).toEqual(['mac', 'windows', 'linux'])
  })

  it('checks a platform listed twice once', () => {
    const appHotkeys = defineAppHotkeys({
      a: { hotkey: 'Mod+K' },
      b: { hotkey: 'Mod+K' },
    })
    expect(
      findAppHotkeyConflicts(appHotkeys, { platforms: ['mac', 'mac'] }),
    ).toHaveLength(1)
  })

  it('finds Mod and the modifier it stands for on each platform', () => {
    const appHotkeys = defineAppHotkeys({
      'doc.save': { hotkey: 'Mod+S' },
      'doc.store': { hotkey: 'Control+S' },
    })
    // `Mod` is Control on Windows and Linux, and Command on Mac.
    expect(findAppHotkeyConflicts(appHotkeys)).toEqual([
      {
        platform: 'windows',
        ids: ['doc.save', 'doc.store'],
        hotkeys: ['Mod+S', 'Mod+S'],
      },
      {
        platform: 'linux',
        ids: ['doc.save', 'doc.store'],
        hotkeys: ['Mod+S', 'Mod+S'],
      },
    ])
  })

  it('treats a sequence that starts with another hotkey as a conflict', () => {
    const appHotkeys = defineAppHotkeys({
      'grid.top': { hotkey: 'G' },
      'nav.tables': { hotkey: ['G', 'T'] },
    })
    expect(findAppHotkeyConflicts(appHotkeys, { platforms: ['mac'] })).toEqual([
      {
        platform: 'mac',
        ids: ['grid.top', 'nav.tables'],
        hotkeys: ['G', ['G', 'T']],
      },
    ])
  })

  it('lets hotkeys in different scopes share keys, but not with global', () => {
    const appHotkeys = defineAppHotkeys({
      'editor.close': { hotkey: 'Escape', scope: 'editor' },
      'grid.clear': { hotkey: 'Escape', scope: 'grid' },
      'app.help': { hotkey: 'F1' },
      'editor.help': { hotkey: 'F1', scope: 'editor' },
    })
    expect(
      findAppHotkeyConflicts(appHotkeys, { platforms: ['linux'] }),
    ).toEqual([
      {
        platform: 'linux',
        ids: ['app.help', 'editor.help'],
        hotkeys: ['F1', 'F1'],
      },
    ])
  })

  it('checks alternates', () => {
    const appHotkeys = defineAppHotkeys({
      'edit.redo': {
        hotkey: { default: 'Mod+Y', alternates: ['Mod+Shift+Z'] },
      },
      'view.zoom': { hotkey: 'Mod+Shift+Z' },
    })
    expect(
      findAppHotkeyConflicts(appHotkeys, { platforms: ['windows'] }),
    ).toEqual([
      {
        platform: 'windows',
        ids: ['edit.redo', 'view.zoom'],
        hotkeys: ['Mod+Shift+Z', 'Mod+Shift+Z'],
      },
    ])
  })

  it('skips hotkeys without a key, which never register', () => {
    // Untyped data, such as hotkeys loaded from a file.
    const shortcuts = {
      unknownModifier: { hotkey: 'Foo+S' },
      otherUnknownModifier: { hotkey: 'Bar+K' },
      modifierOnly: { hotkey: 'Control+Shift' },
      sameModifierOnly: { hotkey: 'Control+Shift' },
      blankStep: { hotkey: ['G', ' '] },
      sameBlankStep: { hotkey: ['G', ' '] },
    } as unknown as Record<string, AppHotkeyConflictInput>
    expect(findAppHotkeyConflicts(shortcuts)).toEqual([])
  })

  it('checks the hotkeys users customized', () => {
    const store = new AppHotkeysStore(
      defineAppHotkeys({
        'doc.save': { hotkey: 'Mod+S' },
        'doc.find': { hotkey: 'Mod+F' },
      }),
      { customHotkeys: { 'doc.find': 'Mod+S' } },
    )
    // `setCustomHotkey` refuses this, but saved custom hotkeys load as is.
    expect(
      findAppHotkeyConflicts(store.appHotkeys, { platforms: ['mac'] }),
    ).toEqual([
      {
        platform: 'mac',
        ids: ['doc.save', 'doc.find'],
        hotkeys: ['Mod+S', 'Mod+S'],
      },
    ])
  })

  it('accepts a plain record of hotkeys', () => {
    const shortcuts = {
      open: { hotkey: 'Mod+O' },
      openRecent: { hotkey: 'Meta+O' },
      unbound: { hotkey: null },
    } as const
    const conflicts = findAppHotkeyConflicts(shortcuts, { platforms: ['mac'] })
    expect(conflicts).toEqual([
      {
        platform: 'mac',
        ids: ['open', 'openRecent'],
        hotkeys: ['Mod+O', 'Mod+O'],
      },
    ])
    expectTypeOf(conflicts).toEqualTypeOf<
      Array<AppHotkeyConflict<'open' | 'openRecent' | 'unbound'>>
    >()
  })
})
