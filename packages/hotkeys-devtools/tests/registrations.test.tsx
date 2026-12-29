import { render } from '@solidjs/web'
import {
  AppHotkeysStore,
  HotkeyManager,
  KeyStateTracker,
  defineAppHotkeys,
} from '@tanstack/hotkeys'
import { createSignal, flush } from 'solid-js'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  HotkeysContextProvider,
  useHotkeysDevtoolsState,
} from '../src/HotkeysContextProvider'
import { DetailsPanel } from '../src/components/DetailsPanel'
import { HotkeyList } from '../src/components/HotkeyList'

// Stable class names let these tests inspect the real UI without coupling to CSS generation.
vi.mock('../src/styles/use-styles', () => ({
  useStyles: () => () => new Proxy({}, { get: (_, key) => key }),
}))

const options = { platform: 'windows', conflictBehavior: 'allow' } as const
let dispose: (() => void) | undefined

/** Mount the shared UI with its real subscriptions and an optional selected registration. */
function mount(selectedId?: string, selectedAppHotkeyId?: string) {
  const container = document.createElement('div')
  document.body.append(container)
  function Panel() {
    const state = useHotkeysDevtoolsState()
    return (
      <>
        <HotkeyList
          selectedId={() => selectedId ?? null}
          setSelectedId={() => {}}
        />
        <DetailsPanel
          setSelectedId={() => {}}
          selection={() => {
            const registration = state
              .registrations()
              .find((r) => r.id === selectedId)
            const item = state
              .appHotkeys()
              .find((i) => i.appHotkey.id === selectedAppHotkeyId)
            if (item) return { type: 'appHotkey', item }
            return registration ? { type: 'registration', registration } : null
          }}
        />
      </>
    )
  }
  dispose = render(
    () => (
      <HotkeysContextProvider>
        <Panel />
      </HotkeysContextProvider>
    ),
    container,
  )
  flush()
  return container
}

afterEach(() => {
  dispose?.()
  dispose = undefined
  HotkeyManager.resetInstance()
  KeyStateTracker.resetInstance()
  document.body.replaceChildren()
})

describe('shared devtools registrations', () => {
  it('shows equivalent physical bindings as conflicts in the list and details', () => {
    const manager = HotkeyManager.getInstance()
    const first = manager.register('Control+[KeyS]', () => {}, options)
    manager.register('Mod+[KeyS]', () => {}, options)
    const ui = mount(first.id)
    expect(ui.querySelectorAll('.hotkeyBadges .badgeConflict')).toHaveLength(2)
    expect(ui.querySelectorAll('.conflictList > div')).toHaveLength(1)
  })

  it('shows a sequence-prefix conflict between a registration and its own alternate on both rows', () => {
    const manager = HotkeyManager.getInstance()
    const primary = manager.register(
      { default: 'G', alternates: [['G', 'R']] },
      () => {},
      options,
    )
    const alternate = Array.from(manager.registrations.state.values()).find(
      (r) => r.alternateOf === primary.id,
    )!
    let ui = mount(primary.id)
    expect(ui.querySelectorAll('.hotkeyBadges .badgeConflict')).toHaveLength(2)
    expect(ui.querySelectorAll('.conflictList > div')).toHaveLength(1)
    dispose?.()

    ui = mount(alternate.id)
    expect(ui.querySelectorAll('.hotkeyBadges .badgeConflict')).toHaveLength(2)
    expect(ui.querySelectorAll('.conflictList > div')).toHaveLength(1)
  })

  it('updates sequence-prefix and hotkey/sequence conflicts when either registry changes', async () => {
    const sequences = HotkeyManager.getInstance()
    const first = sequences.register(['[KeyG]', '[KeyG]'], () => {}, options)
    const ui = mount(first.id)
    expect(ui.querySelector('.conflictList')).toBeNull()
    const hotkey = HotkeyManager.getInstance().register(
      '[KeyG]',
      () => {},
      options,
    )
    const longer = sequences.register(
      ['[KeyG]', '[KeyG]', '[KeyH]'],
      () => {},
      options,
    )
    await Promise.resolve()
    flush()
    expect(ui.querySelectorAll('.conflictList > div')).toHaveLength(2)
    expect(ui.querySelectorAll('.hotkeyBadges .badgeConflict')).toHaveLength(3)
    hotkey.setOptions({ enabled: false })
    longer.unregister()
    await Promise.resolve()
    flush()
    expect(ui.querySelector('.conflictList')).toBeNull()
  })

  it('distinguishes overlapping targets from disjoint scopes and excludes other event types', () => {
    const manager = HotkeyManager.getInstance()
    const parent = document.createElement('div')
    const child = document.createElement('div')
    parent.append(child)
    const first = manager.register('[KeyS]', () => {}, {
      ...options,
      target: parent,
    })
    manager.register('[KeyS]', () => {}, { ...options, target: child })
    manager.register('[KeyS]', () => {}, {
      ...options,
      target: document.createElement('div'),
    })
    manager.register('[KeyS]', () => {}, {
      ...options,
      target: child,
      eventType: 'keyup',
    })
    const ui = mount(first.id)
    expect(ui.querySelectorAll('.conflictList .conflictItem')).toHaveLength(1)
    expect(
      ui.querySelectorAll('.conflictList .conflictItemScope'),
    ).toHaveLength(1)
  })

  it.each(['hotkey', 'sequence'] as const)(
    'renders a literal plus keycap for a %s',
    (kind) => {
      const handle =
        kind === 'hotkey'
          ? HotkeyManager.getInstance().register('Mod++', () => {}, options)
          : HotkeyManager.getInstance().register(
              ['Mod++', '[KeyS]'],
              () => {},
              options,
            )
      const ui = mount(handle.id)
      const parts = Array.from(
        ui.querySelectorAll('.keyBreakdownSplitLeft .keyCapLarge'),
        (node) => node.textContent,
      )
      expect(parts.slice(0, 2)).toEqual(['Ctrl', '+'])
      expect(parts).not.toContain('')
      expect(parts).not.toContain('[KeyS]')
    },
  )

  it.each(['hotkey', 'sequence'] as const)(
    'searches %s groups and reacts to metadata changes',
    async (kind) => {
      const opts = { ...options, meta: { name: 'Save', group: 'Documents' } }
      const handle =
        kind === 'hotkey'
          ? HotkeyManager.getInstance().register('Mod+[KeyS]', () => {}, opts)
          : HotkeyManager.getInstance().register(
              ['[KeyG]', '[KeyS]'],
              () => {},
              opts,
            )
      const ui = mount()
      const input = ui.querySelector('input')!
      input.value = 'Documents'
      input.dispatchEvent(new Event('input', { bubbles: true }))
      flush()
      expect(ui.querySelectorAll('.hotkeyRow')).toHaveLength(1)
      handle.setOptions({ meta: { name: 'Save', group: 'Editor' } })
      await Promise.resolve()
      flush()
      expect(ui.querySelectorAll('.hotkeyRow')).toHaveLength(0)
    },
  )

  it('normalizes sequence aliases without assuming that logical and physical labels conflict', () => {
    const sequences = HotkeyManager.getInstance()
    const first = sequences.register(
      ['Control+[KeyS]', 'Escape'],
      () => {},
      options,
    )
    sequences.register(['Mod+[KeyS]', 'Escape'], () => {}, options)
    sequences.register(['Mod+S', 'Escape'], () => {}, options)
    const ui = mount(first.id)
    expect(ui.querySelectorAll('.conflictList > div')).toHaveLength(1)
    expect(ui.querySelectorAll('.hotkeyBadges .badgeConflict')).toHaveLength(2)
  })

  it('does not mark disabled candidates or different resolved modifiers as conflicts', () => {
    const manager = HotkeyManager.getInstance()
    const first = manager.register('Mod+[KeyS]', () => {}, options)
    manager.register('Mod+[KeyS]', () => {}, { ...options, platform: 'mac' })
    manager.register('Mod+[KeyS]', () => {}, { ...options, enabled: false })
    const ui = mount(first.id)
    expect(ui.querySelectorAll('.hotkeyBadges .badgeConflict')).toHaveLength(0)
    expect(ui.querySelector('.conflictList')).toBeNull()
  })

  it.each(['hotkey', 'sequence'] as const)(
    'triggers a physical %s with its code intact',
    (kind) => {
      const callback = vi.fn()
      const handle =
        kind === 'hotkey'
          ? HotkeyManager.getInstance().register(
              'Mod+[KeyS]',
              callback,
              options,
            )
          : HotkeyManager.getInstance().register(
              ['[KeyG]', '[KeyS]'],
              callback,
              options,
            )
      const ui = mount(handle.id)
      ui.querySelector('.actionButton')!.dispatchEvent(
        new MouseEvent('mousedown', { bubbles: true }),
      )
      expect(callback).toHaveBeenCalledOnce()
      expect(callback.mock.calls[0]![0].code).toBe('KeyS')
      expect(callback.mock.calls[0]![0].key).toBe('')
    },
  )

  it('describes validation warnings in the details', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const manager = HotkeyManager.getInstance()
    const typo = manager.register(['G', 'escape'] as never, () => {}, options)
    const clean = manager.register('Mod+S', () => {}, options)
    const issues = (id: string) =>
      Array.from(mount(id).querySelectorAll('.issueItem'), (n) => n.textContent)
    expect(issues(typo.id)).toEqual([
      "Step 2: 'escape' isn't a known key name, so the hotkey may never fire. Key names are case-sensitive, such as Escape and F1.",
    ])
    dispose?.()
    expect(issues(clean.id)).toEqual([])
    vi.restoreAllMocks()
  })

  it('distinguishes logical, physical, and mixed registrations', () => {
    const manager = HotkeyManager.getInstance()
    manager.register('Mod+S', () => {}, options)
    manager.register('Mod+[KeyS]', () => {}, options)
    const mixed = HotkeyManager.getInstance().register(
      ['G', '[KeyS]'],
      () => {},
      options,
    )
    const ui = mount(mixed.id)
    const badges = Array.from(
      ui.querySelectorAll('[data-binding-kind]'),
      (node) => node.textContent,
    )
    expect(badges).toContain('Key')
    expect(badges).toContain('Code')
    expect(badges).toContain('Mixed')
  })

  it('lists declared app hotkeys that are not registered', async () => {
    const appHotkeys = defineAppHotkeys({
      'doc.save': { hotkey: 'Mod+S', meta: { name: 'Save' } },
      'nav.home': { hotkey: ['G', 'H'], meta: { name: 'Go home' } },
      'palette.open': { hotkey: null, meta: { name: 'Palette' } },
    })
    const store = new AppHotkeysStore(appHotkeys, {
      customHotkeys: { 'nav.home': ['G', 'G'] },
    })
    const manager = HotkeyManager.getInstance()
    manager.appHotkeys.setState(() => store)
    manager.register('Mod+S', () => {}, { ...options, appHotkeyId: 'doc.save' })
    const ui = mount()
    const declared = () =>
      Array.from(ui.querySelectorAll('.hotkeyRowInactive'), (row) =>
        row.textContent?.replace(/\s+/g, ' '),
      )
    expect(declared()).toEqual([
      expect.stringContaining('Go home'),
      expect.stringContaining('Palette'),
    ])
    expect(declared()[0]).toContain('custom')
    expect(declared()[1]).toContain('Unassigned')

    store.setCustomHotkey('palette.open', 'Mod+P')
    await Promise.resolve()
    flush()
    expect(declared()[1]).not.toContain('Unassigned')
  })

  it('lists the entry of each platform for a registration from a hotkey per platform', () => {
    const manager = HotkeyManager.getInstance()
    const redo = manager.register(
      { default: 'Mod+Y', mac: 'Mod+Shift+Z', linux: null },
      () => {},
      options,
    )
    const save = manager.register('Mod+S', () => {}, options)
    const rows = (ui: HTMLElement, section: string) =>
      Array.from(
        ui.querySelectorAll(`${section} .platformBreakdownRow`),
        (row) => row.textContent?.replace(/\s+/g, ' '),
      )

    let ui = mount(redo.id)
    expect(rows(ui, '[data-platform-entries]')).toEqual([
      'macOS⇧ ⌘ Z',
      'WindowsCtrl+Y',
      'LinuxNone',
    ])
    // The chord registered here is not the chord of the other platforms.
    expect(rows(ui, '.keyBreakdownSplitRight')).toEqual(['WindowsCtrl+Y'])
    expect(
      Array.from(
        ui.querySelectorAll('.hotkeyRow'),
        (row) => row.querySelectorAll('.badgePlatform').length,
      ),
    ).toEqual([1, 0])
    dispose?.()

    ui = mount(save.id)
    expect(ui.querySelector('[data-platform-entries]')).toBeNull()
    expect(rows(ui, '.keyBreakdownSplitRight')).toHaveLength(3)
  })

  it('shows an app hotkey per platform on the platform of its store', () => {
    const appHotkeys = defineAppHotkeys({
      'edit.redo': { hotkey: { default: 'Mod+Y', mac: 'Mod+Shift+Z' } },
      'app.preferences': { hotkey: { default: null, mac: 'Mod+,' } },
      'doc.save': { hotkey: 'Mod+S' },
    })
    const store = new AppHotkeysStore(appHotkeys, { platform: 'windows' })
    HotkeyManager.getInstance().appHotkeys.setState(() => store)
    const text = (element: Element | null) =>
      element?.textContent?.replace(/\s+/g, ' ')

    let ui = mount(undefined, 'edit.redo')
    const [redo, preferences, save] = ui.querySelectorAll('.hotkeyRowInactive')
    expect(text(redo!)).toContain('Ctrl+Y')
    expect(redo!.querySelector('.badgePlatform')).not.toBeNull()
    expect(text(preferences!)).toContain('No hotkey on Windows')
    expect(save!.querySelector('.badgePlatform')).toBeNull()
    expect(text(ui.querySelector('.stateTitle'))).toBe('Ctrl+Y')
    expect(
      Array.from(
        ui.querySelectorAll('[data-platform-entries] .platformBreakdownRow'),
        text,
      ),
    ).toEqual(['macOS⇧ ⌘ Z', 'WindowsCtrl+Y', 'LinuxCtrl+Y'])
    dispose?.()

    ui = mount(undefined, 'doc.save')
    expect(ui.querySelector('[data-platform-entries]')).toBeNull()
  })

  it('lists the alternates of each platform and marks the alternate rows', () => {
    const manager = HotkeyManager.getInstance()
    const redo = manager.register(
      {
        default: 'Mod+Y',
        mac: 'Mod+Shift+Z',
        alternates: [{ default: 'Mod+Shift+Z', mac: null }, ['G', 'R']],
      },
      () => {},
      options,
    )
    const play = manager.register(
      { default: 'Space', alternates: ['K'] },
      () => {},
      options,
    )
    const text = (element: Element) => element.textContent?.replace(/\s+/g, ' ')
    const rows = (ui: HTMLElement, section: string) =>
      Array.from(ui.querySelectorAll(`${section} .platformBreakdownRow`), text)
    const badges = (ui: HTMLElement, badge: string) =>
      Array.from(
        ui.querySelectorAll('.hotkeyRow'),
        (row) => row.querySelectorAll(badge).length,
      )

    let ui = mount(redo.id)
    expect(rows(ui, '[data-platform-entries]')).toEqual([
      'macOS⇧ ⌘ Z also G → R',
      'WindowsCtrl+Y also Ctrl+Shift+Z, G → R',
      'LinuxCtrl+Y also Ctrl+Shift+Z, G → R',
    ])
    // Five registrations: redo and its two alternates, play and its one.
    expect(badges(ui, '.badgeAlternate')).toEqual([0, 1, 1, 0, 1])
    // Only redo differs by platform.
    expect(badges(ui, '.badgePlatform')).toEqual([1, 1, 1, 0, 0])
    dispose?.()

    ui = mount(play.id)
    expect(rows(ui, '[data-platform-entries]')).toEqual([
      'macOS␣ also K',
      'Windows␣ also K',
      'Linux␣ also K',
    ])
    // The same chord on every platform, so each platform is broken down.
    expect(rows(ui, '.keyBreakdownSplitRight')).toHaveLength(3)
  })

  it('lists nothing by platform for an object with only a default', () => {
    const manager = HotkeyManager.getInstance()
    const save = manager.register({ default: 'Mod+S' }, () => {}, options)
    const ui = mount(save.id)
    expect(ui.querySelector('[data-platform-entries]')).toBeNull()
    expect(ui.querySelector('.badgePlatform')).toBeNull()
    // Each platform is broken down, as for a plain hotkey.
    expect(
      ui.querySelectorAll('.keyBreakdownSplitRight .platformBreakdownRow'),
    ).toHaveLength(3)
    dispose?.()

    const appHotkeys = defineAppHotkeys({
      'palette.open': { hotkey: { default: null } },
    })
    const store = new AppHotkeysStore(appHotkeys, { platform: 'windows' })
    HotkeyManager.getInstance().appHotkeys.setState(() => store)
    const app = mount(undefined, 'palette.open')
    expect(app.querySelector('[data-platform-entries]')).toBeNull()
    expect(app.querySelector('.stateTitle')?.textContent).toBe('Unassigned')
  })

  it('shows an app hotkey with only alternates on a platform as assigned', () => {
    const appHotkeys = defineAppHotkeys({
      'help.open': {
        hotkey: { default: null, mac: 'Mod+/', alternates: ['F1'] },
      },
    })
    const store = new AppHotkeysStore(appHotkeys, { platform: 'windows' })
    HotkeyManager.getInstance().appHotkeys.setState(() => store)
    const ui = mount(undefined, 'help.open')
    const text = (element: Element | null) =>
      element?.textContent?.replace(/\s+/g, ' ')
    expect(text(ui.querySelector('.hotkeyRowInactive'))).toContain('F1')
    expect(text(ui.querySelector('.stateTitle'))).toBe('F1')
    expect(
      Array.from(
        ui.querySelectorAll('[data-platform-entries] .platformBreakdownRow'),
        text,
      ),
    ).toEqual(['macOS⌘ / also F1', 'WindowsF1', 'LinuxF1'])
  })

  it('shows the newly selected hotkey after switching selections', () => {
    const manager = HotkeyManager.getInstance()
    const save = manager.register('Control+S', () => {}, options)
    const top = manager.register(['G', 'G'], () => {}, options)
    const find = manager.register('Control+F', () => {}, options)
    const [selectedId, setSelectedId] = createSignal(save.id)
    const container = document.createElement('div')
    document.body.append(container)
    function Panel() {
      const state = useHotkeysDevtoolsState()
      return (
        <DetailsPanel
          setSelectedId={() => {}}
          selection={() => {
            const registration = state
              .registrations()
              .find((r) => r.id === selectedId())
            return registration ? { type: 'registration', registration } : null
          }}
        />
      )
    }
    dispose = render(
      () => (
        <HotkeysContextProvider>
          <Panel />
        </HotkeysContextProvider>
      ),
      container,
    )
    for (const handle of [save, top, find]) {
      setSelectedId(handle.id)
      flush()
      expect(container.textContent).toContain(handle.id)
    }
  })
})
