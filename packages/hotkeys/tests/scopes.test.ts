import { keydown, keyup } from '@tanstack/hotkeys-test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  activateHotkeysProviderScope,
  getHotkeysProviderScopeKey,
  mergeHotkeysProviderDefaults,
} from '../src/adapter'
import {
  AppHotkeysStore,
  defineAppHotkeys,
  getAppHotkeyRegistrationOptions,
} from '../src/app-hotkeys'
import { HotkeyManager, toHotkeyRegistrationView } from '../src/hotkey-manager'

function press(target: EventTarget = document.body, key = 's', code = 'KeyS') {
  keydown({ key, code, ctrlKey: true, target })
  keyup({ key, code, target })
}

const options = { platform: 'windows' as const }

describe('hotkey scopes', () => {
  afterEach(() => {
    HotkeyManager.resetInstance()
    vi.restoreAllMocks()
  })

  it('reports whether a hotkey has an enabled registration in an active scope', () => {
    const manager = HotkeyManager.getInstance()
    const { 'doc.save': save } = defineAppHotkeys({
      'doc.save': { hotkey: 'Control+S', scope: 'editor' },
    })
    expect(manager.hasActiveRegistration('Control+S')).toBe(false)
    expect(manager.hasActiveRegistration(save)).toBe(false)

    const handle = manager.register('Control+S', () => {}, {
      ...options,
      ...getAppHotkeyRegistrationOptions(save),
    })
    expect(manager.hasActiveRegistration('Control+S')).toBe(false)
    const release = manager.activateScope('editor')
    expect(manager.hasActiveRegistration('Control+S')).toBe(true)
    expect(manager.hasActiveRegistration('Control+D')).toBe(false)
    // App hotkeys match by id, so a custom hotkey still matches.
    expect(manager.hasActiveRegistration({ ...save, hotkey: 'Alt+S' })).toBe(
      true,
    )

    handle.setOptions({ enabled: false })
    expect(manager.hasActiveRegistration(save)).toBe(false)
    handle.setOptions({ enabled: true })

    const releaseDialog = manager.activateScope('dialog', { exclusive: true })
    expect(manager.hasActiveRegistration(save)).toBe(false)
    releaseDialog()
    expect(manager.hasActiveRegistration(save)).toBe(true)
    release()
    expect(manager.hasActiveRegistration(save)).toBe(false)
  })

  it('counts a hotkey on an element only while focus is inside it', () => {
    const manager = HotkeyManager.getInstance()
    const panel = document.createElement('div')
    const input = document.createElement('input')
    const outside = document.createElement('button')
    panel.appendChild(input)
    document.body.append(panel, outside)

    manager.register('Control+S', () => {}, { ...options, target: panel })
    outside.focus()
    expect(manager.hasActiveRegistration('Control+S')).toBe(false)
    input.focus()
    expect(manager.hasActiveRegistration('Control+S')).toBe(true)

    // Document hotkeys work wherever focus is.
    manager.register('Control+D', () => {}, options)
    outside.focus()
    expect(manager.hasActiveRegistration('Control+D')).toBe(true)

    panel.remove()
    outside.remove()
  })

  it('sees focus inside a shadow root', () => {
    const manager = HotkeyManager.getInstance()
    const host = document.createElement('div')
    const root = host.attachShadow({ mode: 'open' })
    const editor = document.createElement('div')
    const input = document.createElement('input')
    editor.appendChild(input)
    root.appendChild(editor)
    const outside = document.createElement('button')
    document.body.append(host, outside)

    // One hotkey on the host, one on an element inside the shadow root.
    manager.register('Control+S', () => {}, { ...options, target: host })
    manager.register('Control+D', () => {}, { ...options, target: editor })
    input.focus()
    expect(manager.hasActiveRegistration('Control+S')).toBe(true)
    expect(manager.hasActiveRegistration('Control+D')).toBe(true)
    outside.focus()
    expect(manager.hasActiveRegistration('Control+S')).toBe(false)
    expect(manager.hasActiveRegistration('Control+D')).toBe(false)

    host.remove()
    outside.remove()
  })

  it('fires scoped hotkeys only while their scope is active', () => {
    const manager = HotkeyManager.getInstance()
    const save = vi.fn()
    manager.register('Control+S', save, { ...options, scope: 'editor' })

    press()
    expect(save).not.toHaveBeenCalled()

    const release = manager.activateScope('editor')
    press()
    expect(save).toHaveBeenCalledTimes(1)

    release()
    press()
    expect(save).toHaveBeenCalledTimes(1)
  })

  it('keeps a scope active until every activation is released', () => {
    const manager = HotkeyManager.getInstance()
    const first = manager.activateScope('editor')
    const second = manager.activateScope('editor')
    first()
    first()
    expect(manager.isScopeActive('editor')).toBe(true)
    second()
    expect(manager.isScopeActive('editor')).toBe(false)
  })

  it('lets the most recently activated scope handle a shared hotkey', () => {
    const manager = HotkeyManager.getInstance()
    const global = vi.fn()
    const editor = vi.fn()
    manager.register('Control+S', global, options)
    manager.register('Control+S', editor, { ...options, scope: 'editor' })

    press()
    expect([global.mock.calls.length, editor.mock.calls.length]).toEqual([1, 0])

    const release = manager.activateScope('editor')
    press()
    expect([global.mock.calls.length, editor.mock.calls.length]).toEqual([1, 1])

    release()
    press()
    expect([global.mock.calls.length, editor.mock.calls.length]).toEqual([2, 1])
  })

  it('lets a nested scope beat its ancestors even when activated first', () => {
    const manager = HotkeyManager.getInstance()
    const page = vi.fn()
    const panel = vi.fn()
    manager.register('Control+S', page, { ...options, scope: 'page' })
    manager.register('Control+S', panel, { ...options, scope: 'panel' })

    // Effects run child-first, so the nested scope activates before its parent.
    manager.activateScope('panel', { parent: 'page' })
    manager.activateScope('page')
    expect(manager.scopes.state.active).toEqual(['page', 'panel'])
    press()
    expect([page.mock.calls.length, panel.mock.calls.length]).toEqual([0, 1])
  })

  it('keeps a scope nested in itself under its real parent', () => {
    const manager = HotkeyManager.getInstance()
    const panel = vi.fn()
    manager.register('Control+S', panel, { ...options, scope: 'panel' })
    manager.activateScope('editor', { exclusive: true })
    manager.activateScope('panel', { parent: 'editor' })
    // A provider mounted later inside another provider with the same scope.
    const releaseInner = manager.activateScope('panel', { parent: 'panel' })
    expect(manager.isScopeActive('panel')).toBe(true)
    press()
    expect(panel).toHaveBeenCalledTimes(1)
    releaseInner()
    press()
    expect(panel).toHaveBeenCalledTimes(2)
  })

  it('lets a newer scope in another branch beat an older nested scope', () => {
    const manager = HotkeyManager.getInstance()
    const dialog = vi.fn()
    const panel = vi.fn()
    manager.register('Control+S', dialog, { ...options, scope: 'dialog' })
    manager.register('Control+S', panel, { ...options, scope: 'panel' })
    manager.activateScope('page')
    manager.activateScope('dialog', { parent: 'page' })
    manager.activateScope('panel')
    expect(manager.scopes.state.active).toEqual(['page', 'dialog', 'panel'])
    press()
    expect([dialog.mock.calls.length, panel.mock.calls.length]).toEqual([0, 1])
  })

  it('suspends every other scope while an exclusive scope is active', () => {
    const manager = HotkeyManager.getInstance()
    const global = vi.fn()
    const editor = vi.fn()
    const dialog = vi.fn()
    const escape = vi.fn()
    manager.register('Control+S', global, options)
    manager.register('Control+S', editor, { ...options, scope: 'editor' })
    manager.register('Control+S', dialog, { ...options, scope: 'dialog' })
    manager.register('Control+K', escape, options)

    manager.activateScope('editor')
    const close = manager.activateScope('dialog', { exclusive: true })
    expect(manager.scopes.state).toEqual({
      active: ['editor', 'dialog'],
      exclusive: 'dialog',
      allowed: [],
      suspended: ['global', 'editor'],
      characterKeysSuspended: false,
    })
    press()
    press(document.body, 'k', 'KeyK')
    expect(dialog).toHaveBeenCalledTimes(1)
    expect(editor).not.toHaveBeenCalled()
    expect(global).not.toHaveBeenCalled()
    expect(escape).not.toHaveBeenCalled()

    close()
    press()
    expect(editor).toHaveBeenCalledTimes(1)
    expect(dialog).toHaveBeenCalledTimes(1)
  })

  it('keeps scopes nested in the exclusive scope active', () => {
    const manager = HotkeyManager.getInstance()
    const tab = vi.fn()
    manager.register('Control+S', tab, { ...options, scope: 'tab' })
    manager.activateScope('tab', { parent: 'dialog' })
    manager.activateScope('dialog', { exclusive: true })
    press()
    expect(tab).toHaveBeenCalledTimes(1)
  })

  it('keeps allowed scopes active while exclusive', () => {
    const manager = HotkeyManager.getInstance()
    const global = vi.fn()
    const palette = vi.fn()
    const editor = vi.fn()
    manager.register('Control+K', global, options)
    manager.register('Control+P', palette, { ...options, scope: 'palette' })
    manager.register('Control+S', editor, { ...options, scope: 'editor' })
    manager.activateScope('palette')
    manager.activateScope('editor')
    manager.activateScope('dialog', {
      exclusive: { allow: ['global', 'palette', 'unmounted'] },
    })
    expect(manager.scopes.state).toMatchObject({
      allowed: ['global', 'palette'],
      suspended: ['editor'],
    })
    expect(manager.isScopeActive('unmounted')).toBe(false)

    press(document.body, 'k', 'KeyK')
    press(document.body, 'p', 'KeyP')
    press()
    expect([global, palette, editor].map((f) => f.mock.calls.length)).toEqual([
      1, 1, 0,
    ])
  })

  it('lets a scope opened over the exclusive scope handle shared hotkeys', () => {
    const manager = HotkeyManager.getInstance()
    const dialog = vi.fn()
    const popover = vi.fn()
    manager.register('Control+S', dialog, { ...options, scope: 'dialog' })
    manager.register('Control+S', popover, { ...options, scope: 'popover' })
    manager.activateScope('dialog', { exclusive: { allow: ['popover'] } })
    const close = manager.activateScope('popover')
    press()
    expect([dialog.mock.calls.length, popover.mock.calls.length]).toEqual([
      0, 1,
    ])
    close()
    press()
    expect([dialog.mock.calls.length, popover.mock.calls.length]).toEqual([
      1, 1,
    ])
  })

  it('applies only the newest exclusive scope allow list', () => {
    const manager = HotkeyManager.getInstance()
    manager.activateScope('settings', { exclusive: { allow: ['global'] } })
    manager.activateScope('confirm', { exclusive: true })
    expect(manager.isScopeActive('global')).toBe(false)
    expect(manager.isScopeActive('settings')).toBe(false)
  })

  it('gives the most recent exclusive scope the keyboard', () => {
    const manager = HotkeyManager.getInstance()
    const first = vi.fn()
    const second = vi.fn()
    manager.register('Control+S', first, { ...options, scope: 'first' })
    manager.register('Control+S', second, { ...options, scope: 'second' })

    manager.activateScope('first', { exclusive: true })
    const closeSecond = manager.activateScope('second', { exclusive: true })
    press()
    expect([first.mock.calls.length, second.mock.calls.length]).toEqual([0, 1])

    closeSecond()
    press()
    expect([first.mock.calls.length, second.mock.calls.length]).toEqual([1, 1])
  })

  it('warns when the same exclusive scope is activated twice', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const manager = HotkeyManager.getInstance()
    manager.activateScope('dialog', { exclusive: true })
    manager.activateScope('dialog', { exclusive: true })
    expect(warn).toHaveBeenCalledTimes(1)
  })

  it('suspends sequences outside the active scope', () => {
    const manager = HotkeyManager.getInstance()
    const top = vi.fn()
    manager.register(['G', 'G'], top, { ...options, scope: 'list' })
    const tap = () => {
      keydown({ key: 'g', code: 'KeyG', target: document.body })
      keyup({ key: 'g', code: 'KeyG', target: document.body })
    }
    tap()
    tap()
    expect(top).not.toHaveBeenCalled()
    manager.activateScope('list')
    tap()
    tap()
    expect(top).toHaveBeenCalledTimes(1)
  })

  it('lets the most recently activated scope handle a shared sequence', () => {
    const manager = HotkeyManager.getInstance()
    const page = vi.fn()
    const dialog = vi.fn()
    manager.register(['G', 'G'], page, options)
    manager.register(['G', 'G'], dialog, { ...options, scope: 'dialog' })
    const tap = () => {
      keydown({ key: 'g', code: 'KeyG', target: document.body })
      keyup({ key: 'g', code: 'KeyG', target: document.body })
    }

    const release = manager.activateScope('dialog')
    tap()
    tap()
    expect([page.mock.calls.length, dialog.mock.calls.length]).toEqual([0, 1])

    release()
    tap()
    tap()
    expect([page.mock.calls.length, dialog.mock.calls.length]).toEqual([1, 1])
  })

  // On Russian, the dialog's first step matches through the key's position,
  // which scores lower than the page's physical step. The scope still decides.
  it('lets the scope decide a sequence before the match score', () => {
    const manager = HotkeyManager.getInstance()
    const page = vi.fn()
    const dialog = vi.fn()
    manager.register(['Mod+[KeyS]', 'J'], page, options)
    manager.register(['Mod+S', 'J'], dialog, { ...options, scope: 'dialog' })
    const release = manager.activateScope('dialog')

    keydown({ key: 'ы', code: 'KeyS', ctrlKey: true, target: document.body })
    keyup({ key: 'ы', code: 'KeyS', target: document.body })
    keydown({ key: 'j', code: 'KeyJ', target: document.body })
    keyup({ key: 'j', code: 'KeyJ', target: document.body })
    expect([page.mock.calls.length, dialog.mock.calls.length]).toEqual([0, 1])
    release()
  })

  it('does not warn about the same hotkey in different scopes', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const manager = HotkeyManager.getInstance()
    manager.register('Control+S', () => {}, options)
    manager.register('Control+S', () => {}, { ...options, scope: 'dialog' })
    expect(warn).not.toHaveBeenCalled()
    manager.register('Control+S', () => {}, { ...options, scope: 'dialog' })
    expect(warn).toHaveBeenCalledTimes(1)
  })

  it('passes declared scopes to registrations and lists suspended app hotkeys', () => {
    const appHotkeys = defineAppHotkeys({
      'dialog.save': { hotkey: 'Control+S', scope: 'dialog' },
      'doc.save': { hotkey: 'Control+S' },
    })
    expect(
      getAppHotkeyRegistrationOptions(appHotkeys['dialog.save']).scope,
    ).toBe('dialog')
    expect(
      'scope' in getAppHotkeyRegistrationOptions(appHotkeys['doc.save']),
    ).toBe(false)

    const manager = HotkeyManager.getInstance()
    const store = new AppHotkeysStore(appHotkeys)
    for (const appHotkey of Object.values(appHotkeys)) {
      manager.register('Control+S', () => {}, {
        ...options,
        ...getAppHotkeyRegistrationOptions(appHotkey),
      })
    }
    const statuses = () =>
      store
        .getList(
          [...manager.registrations.state.values()].map(
            toHotkeyRegistrationView,
          ),
        )
        .map((item) => item.status)

    expect(statuses()).toEqual(['suspended', 'active'])
    manager.activateScope('dialog', { exclusive: true })
    expect(statuses()).toEqual(['active', 'suspended'])
  })
})

describe('provider scope helpers', () => {
  afterEach(() => {
    HotkeyManager.resetInstance()
  })

  it('merges defaults over the parent and sets the scope', () => {
    expect(
      mergeHotkeysProviderDefaults(
        {
          hotkey: { platform: 'mac', scope: 'page' },
          hotkeyRecorder: { recordBy: 'key' },
        },
        { hotkey: { requireReset: true } },
        'panel',
      ),
    ).toEqual({
      hotkey: { platform: 'mac', scope: 'panel', requireReset: true },
      hotkeyRecorder: { recordBy: 'key' },
      hotkeyHint: {},
      formatForDisplay: {},
    })
    expect(
      mergeHotkeysProviderDefaults(
        { hotkey: { scope: 'page' } },
        undefined,
        undefined,
      ).hotkey,
    ).toEqual({ scope: 'page' })
  })

  it('keys activations by value and activates them', () => {
    const key = (exclusive: boolean | { allow: Array<string> }) =>
      getHotkeysProviderScopeKey({
        scope: 'dialog',
        exclusive,
        active: true,
        parent: 'page',
      })
    expect(key({ allow: ['global'] })).toBe(key({ allow: ['global'] }))
    expect(key(true)).not.toBe(key(false))
    expect(
      getHotkeysProviderScopeKey({
        scope: 'dialog',
        exclusive: true,
        active: false,
        parent: undefined,
      }),
    ).toBeNull()
    expect(
      getHotkeysProviderScopeKey({
        scope: undefined,
        exclusive: true,
        active: true,
        parent: undefined,
      }),
    ).toBeNull()

    const manager = HotkeyManager.getInstance()
    manager.activateScope('page')
    const release = activateHotkeysProviderScope(key({ allow: ['global'] })!)
    expect(manager.scopes.state).toMatchObject({
      active: ['page', 'dialog'],
      exclusive: 'dialog',
      allowed: ['global'],
    })
    release()
    expect(manager.scopes.state.exclusive).toBeNull()
  })

  it('keeps scope checks in step with the published scopes after destroy', () => {
    const manager = HotkeyManager.getInstance()
    const release = manager.activateScope('dialog', { exclusive: true })
    manager.destroy()
    expect(manager.isScopeActive('dialog')).toBe(
      manager.scopes.state.active.includes('dialog'),
    )
    release()
    expect(manager.isScopeActive('dialog')).toBe(false)
    expect(manager.scopes.state).toMatchObject({ active: [], exclusive: null })
  })

  it('orders a scope before two scopes that name each other as parents', () => {
    const manager = HotkeyManager.getInstance()
    manager.activateScope('c', { parent: 'a' })
    manager.activateScope('a', { parent: 'b' })
    manager.activateScope('b', { parent: 'a' })
    expect(manager.scopes.state.active).toEqual(['c', 'a', 'b'])
  })
})
