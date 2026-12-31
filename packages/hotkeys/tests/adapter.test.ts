import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { keydown, keyup } from '@tanstack/hotkeys-test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  createFormatForDisplay,
  createHotkeyBindings,
  mergeHotkeysProviderDefaults,
} from '../src/adapter'
import { HotkeyManager, getHotkeyManager } from '../src/hotkey-manager'
import type {
  FormatDisplayDefaults,
  HotkeysDefaultOptions,
} from '../src/adapter'

function press(
  key: string,
  target: EventTarget = document,
  options: KeyboardEventInit = {},
) {
  keydown({ key, ...options, target })
  keyup({ key, ...options, target })
}

afterEach(() => {
  HotkeyManager.resetInstance()
  HotkeyManager.resetInstance()
  document.body.replaceChildren()
})

describe('adapter bindings', () => {
  it('retains handles for callback and enabled updates, restores omitted defaults', () => {
    const bindings = createHotkeyBindings()
    const first = vi.fn()
    const latest = vi.fn()
    bindings.update([
      { hotkey: 'A', callback: first, options: { enabled: false } },
    ])
    const id = [...getHotkeyManager().registrations.state.keys()][0]
    press('a')
    expect(first).not.toHaveBeenCalled()
    bindings.update([{ hotkey: 'A', callback: latest }])
    expect([...getHotkeyManager().registrations.state.keys()]).toEqual([id])
    press('a')
    expect(latest).toHaveBeenCalledOnce()
    expect(first).not.toHaveBeenCalled()
    bindings.destroy()
    press('a')
    expect(latest).toHaveBeenCalledOnce()
  })

  it('moves targets, respects null targets, and removes stale dynamic entries', () => {
    const bindings = createHotkeyBindings()
    const callback = vi.fn()
    const a = document.createElement('div')
    const b = document.createElement('div')
    document.body.append(a, b)
    bindings.update(
      [
        { hotkey: 'A', callback },
        { hotkey: 'B', callback },
      ],
      { target: a },
    )
    bindings.update([{ hotkey: 'B', callback }], { target: b })
    press('b', a)
    press('a', b)
    expect(callback).not.toHaveBeenCalled()
    press('b', b)
    expect(callback).toHaveBeenCalledOnce()
    bindings.update([{ hotkey: 'B', callback }], { target: null })
    expect(getHotkeyManager().registrations.state.size).toBe(0)
  })

  it('resolves raw Mod shortcuts and platform changes, including input defaults', () => {
    const bindings = createHotkeyBindings()
    const callback = vi.fn()
    const input = document.createElement('input')
    document.body.append(input)
    bindings.update([{ hotkey: { key: 'S', mod: true }, callback }], {
      platform: 'windows',
    })
    press('s', input, { ctrlKey: true })
    expect(callback).toHaveBeenCalledOnce()
    bindings.update([{ hotkey: { key: 'S', mod: true }, callback }], {
      platform: 'mac',
    })
    press('s', input, { ctrlKey: true })
    expect(callback).toHaveBeenCalledOnce()
    press('s', input, { metaKey: true })
    expect(callback).toHaveBeenCalledTimes(2)
  })

  it('keeps sequence progress through callback updates and cleans up timers', () => {
    const bindings = createHotkeyBindings()
    const first = vi.fn()
    const latest = vi.fn()
    bindings.update([
      { hotkey: ['G', 'G'], callback: first },
      { hotkey: [], callback: first },
    ])
    const id = [...getHotkeyManager().registrations.state.keys()][0]
    press('g')
    bindings.update([{ hotkey: ['G', 'G'], callback: latest }])
    press('g')
    expect(latest).toHaveBeenCalledOnce()
    expect(first).not.toHaveBeenCalled()
    expect([...getHotkeyManager().registrations.state.keys()]).toEqual([id])
    bindings.destroy()
    bindings.destroy()
    expect(getHotkeyManager().registrations.state.size).toBe(0)
  })

  it('registers a hotkey skipped during server rendering once there is a document', () => {
    const bindings = createHotkeyBindings()
    const callback = vi.fn()
    vi.stubGlobal('document', undefined)
    bindings.update([{ hotkey: 'A', callback }])
    vi.unstubAllGlobals()
    expect(getHotkeyManager().registrations.state.size).toBe(0)
    bindings.update([{ hotkey: 'A', callback }])
    press('a')
    expect(callback).toHaveBeenCalledOnce()
    bindings.destroy()
  })

  it('registers hotkeys as written, like HotkeyManager.register', () => {
    const bindings = createHotkeyBindings()
    const callback = vi.fn()
    bindings.update([
      { hotkey: 'Control+[1]' as never, callback },
      { hotkey: ['g', 'g'] as never, callback },
    ])
    expect(
      [...getHotkeyManager().registrations.state.values()].map(
        (registration) => registration.hotkey,
      ),
    ).toEqual(['Control+[1]', ['g', 'g']])
    bindings.destroy()
  })
})

describe('adapter bindings with an invalid hotkey', () => {
  afterEach(() => vi.restoreAllMocks())

  it('warn once in development, however often the adapter updates', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const bindings = createHotkeyBindings()
    const definitions = [
      { hotkey: 'Ctl+K' as never, callback: vi.fn() },
      { hotkey: ['G', 'Shift'] as never, callback: vi.fn() },
      // A dangling modifier has no key, not the plus key
      { hotkey: 'Mod+' as never, callback: vi.fn() },
      { hotkey: 'Mod+S' as const, callback: vi.fn() },
    ]
    bindings.update(definitions)
    bindings.update(definitions)
    expect(warn.mock.calls).toEqual([
      ['[hotkeys] Invalid hotkey "Ctl+K" was not registered'],
      ['[hotkeys] Invalid hotkey ["G","Shift"] was not registered'],
      ['[hotkeys] Invalid hotkey "Mod+" was not registered'],
    ])
    expect(getHotkeyManager().registrations.state.size).toBe(1)
    bindings.destroy()
  })

  it('warn once when the hotkey moves, changes target, or remounts', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const a = document.createElement('div')
    const b = document.createElement('div')
    const invalid = { hotkey: 'Ctl+K' as never, callback: vi.fn() }
    const valid = { hotkey: 'Mod+S' as const, callback: vi.fn() }
    const bindings = createHotkeyBindings()
    bindings.update([invalid], { target: a })
    bindings.update([invalid], { target: b })
    bindings.update([valid, invalid])
    bindings.update([])
    bindings.update([invalid])
    // Lit reuses its bindings when an element reconnects
    bindings.destroy()
    bindings.update([invalid])
    expect(warn.mock.calls).toEqual([
      ['[hotkeys] Invalid hotkey "Ctl+K" was not registered'],
    ])
    bindings.destroy()
  })

  it('stay silent for no hotkey and for a target that is not ready', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const bindings = createHotkeyBindings()
    bindings.update([
      { hotkey: '' as never, callback: vi.fn() },
      { hotkey: null, callback: vi.fn() },
      { hotkey: undefined, callback: vi.fn() },
      { hotkey: [] as never, callback: vi.fn() },
      {
        hotkey: 'Ctl+K' as never,
        callback: vi.fn(),
        options: { target: null },
      },
    ])
    expect(warn).not.toHaveBeenCalled()
    bindings.destroy()
  })
})

describe('createAppHotkeysStore', () => {
  it('creates a store for app hotkeys from defineAppHotkeys', async () => {
    const { createAppHotkeysStore } = await import('../src/adapter')
    const { AppHotkeysStore, defineAppHotkeys } =
      await import('../src/app-hotkeys')
    const appHotkeys = defineAppHotkeys({ 'doc.save': { hotkey: 'Mod+S' } })
    const onCustomHotkeysChange = vi.fn()
    const store = createAppHotkeysStore(appHotkeys, {
      customHotkeys: { 'doc.save': 'Mod+Shift+S' },
      onCustomHotkeysChange,
    })
    expect(store).toBeInstanceOf(AppHotkeysStore)
    expect(store.get('doc.save')?.hotkey).toBe('Mod+Shift+S')
    store.resetCustomHotkey('doc.save')
    expect(onCustomHotkeysChange).toHaveBeenCalledWith({})
  })

  it('throws for app hotkeys not made by defineAppHotkeys', async () => {
    // A fresh module graph, where defineAppHotkeys has never run
    vi.resetModules()
    const { createAppHotkeysStore } = await import('../src/adapter')
    expect(() => createAppHotkeysStore({}, {})).toThrow(/defineAppHotkeys/)
  })
})

describe('adapter entry', () => {
  // A CDN such as jsDelivr bundles each entry on its own. A relative value
  // import of a module with shared state would give the adapter entry its own
  // HotkeyManager or app hotkeys factory.
  it('imports shared state by package name', () => {
    const source = readFileSync(resolve(__dirname, '../src/adapter.ts'), 'utf8')
    const relative = [
      ...source.matchAll(
        /^(?:import|export) (?!type )[^;]*?from '(\.[^']+)'/gms,
      ),
    ].map((match) => match[1])
    expect(relative.sort()).toEqual([
      './_event-target',
      './_getter',
      './_registration',
      './_registration',
      './_server',
      './_store',
    ])
  })
})

describe('provider formatForDisplay defaults', () => {
  it('merges a nested provider over its parent, one option at a time', () => {
    const parent = mergeHotkeysProviderDefaults<HotkeysDefaultOptions>(
      undefined,
      {
        formatForDisplay: {
          useSymbols: false,
          sequenceSeparator: ' then ',
          keyLabels: { Escape: 'Esc', Backspace: 'Delete' },
        },
      },
      undefined,
    )
    const child = mergeHotkeysProviderDefaults<HotkeysDefaultOptions>(
      parent,
      {
        formatForDisplay: {
          useSymbols: undefined,
          alternatesSeparator: ' or ',
          keyLabels: { Escape: 'Close' },
        },
      },
      undefined,
    )
    expect(child.formatForDisplay).toEqual({
      useSymbols: false,
      sequenceSeparator: ' then ',
      alternatesSeparator: ' or ',
      keyLabels: { Escape: 'Close' },
    })
  })

  it('formats with the defaults, and lets each call override them', () => {
    let defaults: FormatDisplayDefaults = {
      useSymbols: false,
      keyLabels: { Escape: 'Exit' },
    }
    const format = createFormatForDisplay(
      () => 'mac',
      () => null,
      () => defaults,
    )
    expect(format('Mod+Escape')).toBe('Cmd+Exit')
    expect(format('Mod+Escape', { useSymbols: true })).toBe('⌘ Exit')
    // A call's keyLabels replace the default ones.
    expect(
      format(['Mod+Escape', 'Backspace'], { keyLabels: { Backspace: 'Del' } }),
    ).toBe('Cmd+Escape Del')
    expect(format('Mod+Escape', { keyLabels: { Escape: 'Close' } })).toBe(
      'Cmd+Close',
    )
    // `null` turns off a default alternates separator for one call.
    const undo = { default: 'Mod+Z', alternates: ['Mod+Backspace'] } as const
    defaults = { alternatesSeparator: ' or ' }
    expect(format(undo)).toBe('⌘ Z or ⌘ ⌫')
    expect(format(undo, { alternatesSeparator: null })).toBe('⌘ Z')
    // Read on every call, so a provider change applies to the next label.
    defaults = { separatorToken: ' - ' }
    expect(format('Mod+S')).toBe('⌘ - S')
  })
})
describe('adapter bindings when entries move', () => {
  it('keeps a held keyup binding when an entry is inserted before it', () => {
    const bindings = createHotkeyBindings()
    const onRelease = vi.fn()
    const release = {
      hotkey: 'T' as const,
      callback: onRelease,
      options: { eventType: 'keyup' as const },
    }

    bindings.update([release])
    keydown({ key: 't', target: document })
    // The list changes while T is still held down
    bindings.update([{ hotkey: 'Escape', callback: vi.fn() }, release])
    keyup({ key: 't', target: document })

    expect(onRelease).toHaveBeenCalledOnce()
    bindings.destroy()
  })
  it('keeps sequence progress when an entry is inserted before it', () => {
    const bindings = createHotkeyBindings()
    const onSequence = vi.fn()
    const sequence = { hotkey: ['G', 'I'] as const, callback: onSequence }

    bindings.update([sequence])
    press('g')
    bindings.update([{ hotkey: 'Escape', callback: vi.fn() }, sequence])
    press('i')

    expect(onSequence).toHaveBeenCalledOnce()
    bindings.destroy()
  })

  it('does not fire a held requireReset binding again after an insert', () => {
    const bindings = createHotkeyBindings()
    const onSave = vi.fn()
    const save = {
      hotkey: 'S' as const,
      callback: onSave,
      options: { requireReset: true },
    }

    bindings.update([save])
    keydown({ key: 's', target: document })
    bindings.update([{ hotkey: 'Escape', callback: vi.fn() }, save])
    keydown({ key: 's', repeat: true, target: document })

    expect(onSave).toHaveBeenCalledOnce()
    keyup({ key: 's', target: document })
    bindings.destroy()
  })
})
