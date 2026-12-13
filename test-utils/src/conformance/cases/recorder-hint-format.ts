import {
  detectPlatform,
  formatForAria,
  formatForDisplay,
  getHotkeyHintModeSetting,
  getHotkeyManager,
  setHotkeyHintMode,
} from '@tanstack/hotkeys'
import { mod, modDown, modUp } from '../keys'
import { defineGroup, registered, spy } from '../suite'
import type { Hotkey, HotkeyHintMode, HotkeyPlatform } from '@tanstack/hotkeys'

/** Hints without the default delay. */
const AT_ONCE = { delay: 0 }

/**
 * Focuses or blurs an element, and sends the event that a browser leaves out
 * when its window is in the background, as in some headless runs.
 */
function moveFocus(element: HTMLElement, method: 'focus' | 'blur') {
  const type = method === 'focus' ? 'focusin' : 'focusout'
  const sent = new Set<Event>()
  const listener = (event: Event) => sent.add(event)
  element.addEventListener(type, listener, { once: true })
  element[method]()
  element.removeEventListener(type, listener)
  if (!sent.size) element.dispatchEvent(new FocusEvent(type, { bubbles: true }))
}

defineGroup({
  name: 'hotkey recorder',
  requires: ['recorder'],
  cases: [
    {
      title: 'records a chord and stops recording',
      async run({ harness, expect, press }) {
        const onRecord = spy<[Hotkey]>()
        const recorder = await harness.mountRecorder!({
          options: { onRecord },
        })
        expect(recorder.state().isRecording).toBe(false)
        await recorder.start()
        expect(recorder.state().isRecording).toBe(true)
        await press(mod('s'))
        expect(onRecord.calls.map(([hotkey]) => hotkey)).toEqual(['Mod+S'])
        expect(recorder.state()).toMatchObject({
          isRecording: false,
          recordedHotkey: 'Mod+S',
        })
      },
    },
    {
      title: 'cancels without recording and calls onCancel',
      async run({ harness, expect, press }) {
        const onRecord = spy()
        const onCancel = spy()
        const recorder = await harness.mountRecorder!({
          options: { onRecord, onCancel },
        })
        await recorder.start()
        await recorder.cancel()
        expect(recorder.state().isRecording).toBe(false)
        await press(mod('s'))
        expect([onRecord.calls.length, onCancel.calls.length]).toEqual([0, 1])
      },
    },
    {
      title: 'cancels on Escape',
      async run({ harness, expect, press }) {
        const onRecord = spy()
        const onCancel = spy()
        const recorder = await harness.mountRecorder!({
          options: { onRecord, onCancel },
        })
        await recorder.start()
        await press({ key: 'Escape', code: 'Escape' })
        expect(recorder.state().isRecording).toBe(false)
        expect([onRecord.calls.length, onCancel.calls.length]).toEqual([0, 1])
      },
    },
    {
      title: 'records in the window given as target',
      async run({ harness, expect, press }) {
        // Stands in for a Picture-in-Picture window, which test DOMs can't open
        const other = Object.assign(new EventTarget(), {
          document: document.implementation.createHTMLDocument(),
        }) as unknown as Window
        const onRecord = spy<[Hotkey]>()
        const recorder = await harness.mountRecorder!({
          options: { onRecord, target: other },
        })
        await recorder.start()
        await press(mod('a'))
        await press(mod('s', { target: other }))
        // Ends the guard on the held keys, whose keyups the test doesn't send
        other.dispatchEvent(new Event('blur'))
        expect(onRecord.calls.map(([hotkey]) => hotkey)).toEqual(['Mod+S'])
      },
    },
    {
      title: 'stops without calling onCancel',
      async run({ harness, expect }) {
        const onCancel = spy()
        const recorder = await harness.mountRecorder!({
          options: { onRecord: () => {}, onCancel },
        })
        await recorder.start()
        await recorder.stop()
        expect(recorder.state().isRecording).toBe(false)
        expect(onCancel.calls).toHaveLength(0)
      },
    },
    {
      title: 'records a sequence step by step and commits on Enter',
      async run({ harness, expect, press }) {
        const onRecord = spy<[Hotkey]>()
        const recorder = await harness.mountRecorder!({
          options: { onRecord, maxSteps: Infinity },
        })
        await recorder.start()
        await press({ key: 'g', code: 'KeyG' })
        expect(recorder.state().steps).toEqual(['G'])
        await press({ key: 'h', code: 'KeyH' })
        expect(recorder.state().steps).toEqual(['G', 'H'])
        expect(onRecord.calls).toHaveLength(0)
        await press({ key: 'Enter', code: 'Enter' })
        expect(onRecord.calls.map(([hotkey]) => hotkey)).toEqual([['G', 'H']])
        expect(recorder.state()).toMatchObject({
          isRecording: false,
          recordedHotkey: ['G', 'H'],
        })
      },
    },
    {
      title: 'commits the steps recorded so far',
      async run({ harness, expect, press }) {
        const onRecord = spy<[Hotkey]>()
        const recorder = await harness.mountRecorder!({
          options: { onRecord, maxSteps: Infinity },
        })
        await recorder.start()
        await press({ key: 'g', code: 'KeyG' })
        await recorder.commit()
        expect(onRecord.calls.map(([hotkey]) => hotkey)).toEqual(['G'])
        expect(recorder.state().isRecording).toBe(false)
      },
    },
    {
      title: 'keeps registered hotkeys from firing while recording',
      async run({ harness, expect, press, release }) {
        const callback = spy()
        await harness.mountHotkeys({
          form: 'single',
          hotkeys: [{ hotkey: 'Mod+K', callback }],
        })
        const recorder = await harness.mountRecorder!({
          options: { onRecord: () => {} },
        })
        await recorder.start()
        await press(mod('k'))
        expect(callback.calls).toHaveLength(0)
        await release(mod('k'))
        await release(modUp())
        await press(mod('k'))
        expect(callback.calls).toHaveLength(1)
      },
    },
    {
      title: 'stops recording when it unmounts',
      async run({ harness, expect, press }) {
        const onRecord = spy()
        const recorder = await harness.mountRecorder!({
          options: { onRecord },
        })
        await recorder.start()
        await recorder.unmount()
        await press(mod('s'))
        expect(onRecord.calls).toHaveLength(0)
      },
    },
    {
      title: 'records Mod on the provider platform',
      requires: ['provider-defaults'],
      async run({ harness, expect, press }) {
        const onRecord = spy<[Hotkey]>()
        const recorder = await harness.mountRecorder!({
          options: { onRecord },
          provider: { platform: 'mac' },
        })
        await recorder.start()
        await press({ key: 's', code: 'KeyS', metaKey: true })
        expect(onRecord.calls.map(([hotkey]) => hotkey)).toEqual(['Mod+S'])
      },
    },
  ],
})

defineGroup({
  name: 'hotkey hint',
  requires: ['hint'],
  cases: [
    {
      title: 'is false while nothing registers the hotkey',
      async run({ harness, expect, press }) {
        const hint = await harness.mountHint!({
          hotkey: 'Mod+K',
          options: AT_ONCE,
        })
        await press(modDown())
        expect(hint.value()).toBe(false)
      },
    },
    {
      title: 'is true only while the modifiers of a registered hotkey are held',
      async run({ harness, expect, press, release }) {
        await harness.mountHotkeys({
          form: 'single',
          hotkeys: [{ hotkey: 'Mod+K', callback: () => {} }],
        })
        const hint = await harness.mountHint!({
          hotkey: 'Mod+K',
          options: AT_ONCE,
        })
        expect(hint.value()).toBe(false)
        await press(modDown())
        expect(hint.value()).toBe(true)
        await release(modUp())
        expect(hint.value()).toBe(false)
      },
    },
    {
      title: 'is false while the hotkey is disabled',
      async run({ harness, expect, press }) {
        const view = await harness.mountHotkeys({
          form: 'single',
          hotkeys: [
            {
              hotkey: 'Mod+K',
              callback: () => {},
              options: { enabled: false },
            },
          ],
        })
        const hint = await harness.mountHint!({
          hotkey: 'Mod+K',
          options: AT_ONCE,
        })
        await press(modDown())
        expect(hint.value()).toBe(false)
        await view.update({
          hotkeys: [
            {
              hotkey: 'Mod+K',
              callback: () => {},
              options: { enabled: true },
            },
          ],
        })
        expect(hint.value()).toBe(true)
      },
    },
    {
      title: 'follows a change of hotkey',
      async run({ harness, expect, press }) {
        await harness.mountHotkeys({
          form: 'single',
          hotkeys: [
            { hotkey: 'Mod+K', callback: () => {} },
            { hotkey: 'Alt+K', callback: () => {} },
          ],
        })
        const hint = await harness.mountHint!({
          hotkey: 'Mod+K',
          options: AT_ONCE,
        })
        await press(modDown())
        expect(hint.value()).toBe(true)
        await hint.setHotkey('Alt+K')
        expect(hint.value()).toBe(false)
        await hint.setHotkey('Mod+K')
        expect(hint.value()).toBe(true)
      },
    },
    {
      title: 'is false for an unset hotkey',
      async run({ harness, expect, press }) {
        await harness.mountHotkeys({
          form: 'single',
          hotkeys: [{ hotkey: 'Mod+K', callback: () => {} }],
        })
        const hint = await harness.mountHint!({
          hotkey: undefined,
          options: AT_ONCE,
        })
        await press(modDown())
        expect(hint.value()).toBe(false)
        await hint.setHotkey(null)
        expect(hint.value()).toBe(false)
      },
    },
    {
      title: 'counts a hotkey on an element only while focus is inside it',
      requires: ['element-target'],
      async run({ harness, expect, press, release, act }) {
        const view = await harness.mountHotkeys({
          form: 'single',
          hotkeys: [
            {
              hotkey: 'Mod+K',
              callback: () => {},
              options: { target: 'element' },
            },
          ],
        })
        const hint = await harness.mountHint!({
          hotkey: 'Mod+K',
          options: AT_ONCE,
        })
        await press(modDown())
        expect(hint.value()).toBe(false)
        await release(modUp())
        await act(() => moveFocus(view.element(), 'focus'))
        await press(modDown())
        expect(hint.value()).toBe(true)
        await release(modUp())
        await act(() => moveFocus(view.element(), 'blur'))
        await press(modDown())
        expect(hint.value()).toBe(false)
      },
    },
    {
      title: 'reveals a sequence from its first step',
      async run({ harness, expect, press }) {
        await harness.mountHotkeys({
          form: 'single',
          hotkeys: [{ hotkey: ['Mod+K', 'S'], callback: () => {} }],
        })
        const hint = await harness.mountHint!({
          hotkey: ['Mod+K', 'S'],
          options: AT_ONCE,
        })
        await press(modDown())
        expect(hint.value()).toBe(true)
      },
    },
    {
      title: 'waits for its delay before it shows',
      async run({ harness, expect, press, release, wait }) {
        await harness.mountHotkeys({
          form: 'single',
          hotkeys: [{ hotkey: 'Mod+K', callback: () => {} }],
        })
        const hint = await harness.mountHint!({
          hotkey: 'Mod+K',
          options: { delay: 50 },
        })
        await press(modDown())
        expect(hint.value()).toBe(false)
        expect(hint.hints()).toEqual([])
        await wait(200)
        expect(hint.value()).toBe(true)
        expect(hint.hints()).toEqual(['Mod+K'])
        await release(modUp())
        expect(hint.value()).toBe(false)
        expect(hint.hints()).toEqual([])
      },
    },
    {
      title: 'waits by default, so a quick shortcut shows no hint',
      async run({ harness, expect, press, release, wait }) {
        await harness.mountHotkeys({
          form: 'single',
          hotkeys: [{ hotkey: 'Mod+K', callback: () => {} }],
        })
        const hint = await harness.mountHint!({ hotkey: 'Mod+K' })
        await press(modDown())
        await press(mod('k'))
        await release(mod('k'))
        await wait(300)
        expect(hint.value()).toBe(false)
        expect(hint.hints()).toEqual([])
      },
    },
    {
      title: 'shows a started sequence without a modifier, until it ends',
      async run({ harness, expect, press, release }) {
        await harness.mountHotkeys({
          form: 'single',
          hotkeys: [
            { hotkey: ['G', 'I'], callback: () => {} },
            { hotkey: ['G', 'S', 'A'], callback: () => {} },
            { hotkey: 'Mod+K', callback: () => {} },
          ],
        })
        const hint = await harness.mountHint!({
          hotkey: ['G', 'I'],
          options: AT_ONCE,
        })
        await press({ key: 'g', code: 'KeyG' })
        await release({ key: 'g', code: 'KeyG' })
        expect(hint.value()).toBe(true)
        expect(hint.hints()).toEqual([
          ['G', 'I'],
          ['G', 'S', 'A'],
        ])
        await press({ key: 's', code: 'KeyS' })
        await release({ key: 's', code: 'KeyS' })
        expect(hint.value()).toBe(false)
        expect(hint.hints()).toEqual([['G', 'S', 'A']])
        await press({ key: 'a', code: 'KeyA' })
        expect(hint.hints()).toEqual([])
      },
    },
    {
      title: 'lists a hotkey with alternates once',
      async run({ harness, expect, press }) {
        await harness.mountHotkeys({
          form: 'single',
          hotkeys: [
            {
              hotkey: { default: 'Mod+K', alternates: ['Mod+P'] },
              callback: () => {},
            },
          ],
        })
        const hint = await harness.mountHint!({
          hotkey: 'Mod+K',
          options: AT_ONCE,
        })
        await press(modDown())
        expect(hint.hints()).toEqual(['Mod+K'])
      },
    },
    {
      title: 'never shows in the off mode',
      async run({ harness, expect, press }) {
        await harness.mountHotkeys({
          form: 'single',
          hotkeys: [{ hotkey: 'Mod+K', callback: () => {} }],
        })
        const hint = await harness.mountHint!({
          hotkey: 'Mod+K',
          options: AT_ONCE,
        })
        expect(hint.mode()).toBe('matching')
        await press(modDown())
        expect(hint.value()).toBe(true)
        await hint.setMode('off')
        expect(hint.mode()).toBe('off')
        expect(hint.value()).toBe(false)
        expect(hint.hints()).toEqual([])
        await hint.setMode('matching')
        expect(hint.value()).toBe(true)
      },
    },
    {
      title: 'always shows hotkeys that can fire in the active mode',
      async run({ harness, expect }) {
        const view = await harness.mountHotkeys({
          form: 'single',
          hotkeys: [
            { hotkey: 'Escape', callback: () => {} },
            {
              hotkey: 'Mod+K',
              callback: () => {},
              options: { enabled: false },
            },
          ],
        })
        const hint = await harness.mountHint!({ hotkey: 'Mod+K' })
        await hint.setMode('active')
        expect(hint.value()).toBe(false)
        expect(hint.hints()).toEqual(['Escape'])
        await view.update({
          hotkeys: [
            { hotkey: 'Escape', callback: () => {} },
            { hotkey: 'Mod+K', callback: () => {} },
          ],
        })
        expect(hint.value()).toBe(true)
        expect(hint.hints().sort()).toEqual(['Escape', 'Mod+K'])
      },
    },
    {
      title: 'follows focus in the active mode',
      requires: ['element-target'],
      async run({ harness, expect, act }) {
        const view = await harness.mountHotkeys({
          form: 'single',
          hotkeys: [
            { hotkey: 'J', callback: () => {}, options: { target: 'element' } },
          ],
        })
        const hint = await harness.mountHint!({ hotkey: 'J' })
        await hint.setMode('active')
        expect(hint.value()).toBe(false)
        await act(() => moveFocus(view.element(), 'focus'))
        expect(hint.value()).toBe(true)
        expect(hint.hints()).toEqual(['J'])
        await act(() => moveFocus(view.element(), 'blur'))
        expect(hint.value()).toBe(false)
        expect(hint.hints()).toEqual([])
      },
    },
    {
      title: 'always shows every registered hotkey in the all mode',
      requires: ['element-target'],
      async run({ harness, expect, act }) {
        await harness.mountHotkeys({
          form: 'single',
          hotkeys: [
            {
              hotkey: 'Mod+K',
              callback: () => {},
              options: { enabled: false },
            },
            { hotkey: 'J', callback: () => {}, options: { target: 'element' } },
            { hotkey: 'X', callback: () => {} },
          ],
        })
        const hint = await harness.mountHint!({ hotkey: 'Mod+K' })
        await act(() => getHotkeyManager().setSuspendCharacterKeys(true))
        await hint.setMode('all')
        expect(hint.hints().sort()).toEqual(['J', 'Mod+K', 'X'])
        expect(hint.value()).toBe(true)
        await hint.setHotkey('J')
        expect(hint.value()).toBe(true)
        await hint.setHotkey('X')
        expect(hint.value()).toBe(true)
        // A hotkey nothing registered has nothing to run.
        await hint.setHotkey('Mod+P')
        expect(hint.value()).toBe(false)
      },
    },
    {
      title: 'uses the provider defaults, including its platform',
      requires: ['hint-defaults'],
      async run({ harness, expect, press }) {
        // Not the platform the suite runs on, which hints would detect.
        const other = detectPlatform() === 'mac' ? 'windows' : 'mac'
        const provider = { platform: other, hotkeyHint: AT_ONCE } as const
        await harness.mountHotkeys({
          form: 'single',
          hotkeys: [
            {
              hotkey: 'Mod+K',
              callback: () => {},
              options: { platform: other },
            },
          ],
        })
        const hint = await harness.mountHint!({ hotkey: 'Mod+K', provider })
        await press(
          other === 'mac'
            ? { key: 'Meta', code: 'MetaLeft', metaKey: true }
            : { key: 'Control', code: 'ControlLeft', ctrlKey: true },
        )
        expect(hint.value()).toBe(true)
        expect(hint.hints()).toEqual(['Mod+K'])
      },
    },
  ],
})

defineGroup({
  name: 'app-wide settings',
  requires: ['hint'],
  cases: [
    {
      title: 'reads and sets character key suspension',
      async run({ harness, expect, act }) {
        await harness.mountHotkeys({
          form: 'single',
          hotkeys: [{ hotkey: 'K', callback: () => {} }],
        })
        const view = await harness.mountHint!({ hotkey: 'K' })
        expect(view.suspended()).toBe(false)
        await view.setSuspended(true)
        expect(view.suspended()).toBe(true)
        expect(registered()[0]).toMatchObject({ status: 'suspended' })
        await act(() => getHotkeyManager().setSuspendCharacterKeys(false))
        expect(view.suspended()).toBe(false)
        expect(registered()[0]).toMatchObject({ status: 'active' })
      },
    },
    {
      title: 'follows a hint mode set outside the framework',
      async run({ harness, expect, act }) {
        const view = await harness.mountHint!({ hotkey: 'K' })
        await act(() => setHotkeyHintMode('active'))
        expect(view.mode()).toBe('active')
      },
    },
    {
      title: 'applies the provider value, on mount and when it changes',
      requires: ['provider-scope'],
      async run({ harness, expect }) {
        const view = await harness.mountHint!({
          hotkey: 'K',
          provider: { hotkeyHintMode: 'active', suspendCharacterKeys: true },
        })
        expect([view.mode(), view.suspended()]).toEqual(['active', true])
        await view.setProvider({
          hotkeyHintMode: 'all',
          suspendCharacterKeys: false,
        })
        expect([view.mode(), view.suspended()]).toEqual(['all', false])
        await view.setProvider({})
        expect([view.mode(), view.suspended()]).toEqual(['matching', false])
      },
    },
    {
      title: 'keeps a setter call until the provider value changes',
      requires: ['provider-scope'],
      async run({ harness, expect }) {
        const view = await harness.mountHint!({
          hotkey: 'K',
          provider: { hotkeyHintMode: 'active', suspendCharacterKeys: false },
        })
        await view.setMode('off')
        await view.setSuspended(true)
        expect([view.mode(), view.suspended()]).toEqual(['off', true])
        // The same values, such as from a parent that rendered again.
        await view.setProvider({
          hotkeyHintMode: 'active',
          suspendCharacterKeys: false,
          enabled: true,
        })
        expect([view.mode(), view.suspended()]).toEqual(['off', true])
        await view.setProvider({
          hotkeyHintMode: 'all',
          suspendCharacterKeys: undefined,
        })
        expect([view.mode(), view.suspended()]).toEqual(['all', true])
      },
    },
    {
      title: 'a provider without a value leaves the settings alone',
      requires: ['provider-scope'],
      async run({ harness, expect, act }) {
        await act(() => {
          setHotkeyHintMode('active')
          getHotkeyManager().setSuspendCharacterKeys(true)
        })
        const view = await harness.mountHint!({ hotkey: 'K', provider: {} })
        expect([view.mode(), view.suspended()]).toEqual(['active', true])
        await view.unmount()
        expect(getHotkeyHintModeSetting().store.state).toBe('active')
        expect(getHotkeyManager().scopes.state.characterKeysSuspended).toBe(
          true,
        )
      },
    },
    {
      title: 'a provider withdraws its value when it unmounts',
      requires: ['provider-scope'],
      async run({ harness, expect, act }) {
        const view = await harness.mountHint!({
          hotkey: 'K',
          provider: { hotkeyHintMode: 'all', suspendCharacterKeys: true },
        })
        await view.unmount()
        await act(() => {})
        expect(getHotkeyHintModeSetting().store.state).toBe('matching')
        expect(getHotkeyManager().scopes.state.characterKeysSuspended).toBe(
          false,
        )
      },
    },
    {
      title: 'calls the provider callbacks after a setter changes the value',
      requires: ['provider-scope'],
      async run({ harness, expect }) {
        const onHotkeyHintModeChange = spy<[HotkeyHintMode]>()
        const onSuspendCharacterKeysChange = spy<[boolean]>()
        const callbacks = {
          onHotkeyHintModeChange,
          onSuspendCharacterKeysChange,
        }
        const view = await harness.mountHint!({
          hotkey: 'K',
          provider: {
            hotkeyHintMode: 'active',
            suspendCharacterKeys: true,
            ...callbacks,
          },
        })
        await view.setProvider({ hotkeyHintMode: 'all', ...callbacks })
        expect(onHotkeyHintModeChange.calls).toEqual([])
        expect(onSuspendCharacterKeysChange.calls).toEqual([])
        await view.setMode('off')
        await view.setMode('off')
        await view.setSuspended(true)
        expect(onHotkeyHintModeChange.calls).toEqual([['off']])
        expect(onSuspendCharacterKeysChange.calls).toEqual([[true]])
        await view.unmount()
        setHotkeyHintMode('matching')
        expect(onHotkeyHintModeChange.calls).toHaveLength(1)
      },
    },
  ],
})

defineGroup({
  name: 'format for display',
  requires: ['format'],
  cases: [
    {
      title: 'formats on the provider platform',
      requires: ['provider-defaults'],
      async run({ harness, expect }) {
        const mac = await harness.mountFormat!({ platform: 'mac' })
        expect(mac.format('Mod+S')).toBe('⌘ S')
        await mac.unmount()
        const windows = await harness.mountFormat!({ platform: 'windows' })
        expect(windows.format('Mod+S')).toBe('Ctrl+S')
      },
    },
    {
      title: 'lets a platform passed to format win over the provider',
      requires: ['provider-defaults'],
      async run({ harness, expect }) {
        const view = await harness.mountFormat!({ platform: 'mac' })
        expect(view.format('Mod+S', { platform: 'windows' })).toBe('Ctrl+S')
      },
    },
    {
      title:
        'formats with the provider defaults, and lets a call override them',
      requires: ['provider-defaults'],
      async run({ harness, expect }) {
        const view = await harness.mountFormat!({
          platform: 'mac',
          formatForDisplay: {
            useSymbols: false,
            keyLabels: { Escape: 'Exit' },
          },
        })
        expect(view.format('Mod+Escape')).toBe('Cmd+Exit')
        expect(view.format('Mod+Escape', { useSymbols: true })).toBe('⌘ Exit')
        // A call's key labels replace the provider's.
        expect(
          view.format(['Mod+Escape', 'K'], { keyLabels: { K: 'Kay' } }),
        ).toBe('Cmd+Escape Kay')
      },
    },
    {
      title: 'uses the detected platform without a provider',
      async run({ harness, expect }) {
        const view = await harness.mountFormat!({})
        expect(view.format('Mod+Shift+S')).toBe(
          formatForDisplay('Mod+Shift+S', { platform: detectPlatform() }),
        )
        expect(view.format(['G', 'H'])).toBe(formatForDisplay(['G', 'H']))
      },
    },
  ],
})

defineGroup({
  name: 'format for aria',
  requires: ['format'],
  cases: [
    {
      title: 'formats on the provider platform',
      requires: ['provider-defaults'],
      async run({ harness, expect }) {
        register('Mod+S', 'mac')
        const mac = await harness.mountFormat!({ platform: 'mac' })
        expect(mac.formatAria('Mod+S')).toBe('Meta+S')
        await mac.unmount()
        register('Mod+S', 'windows')
        const windows = await harness.mountFormat!({ platform: 'windows' })
        expect(windows.formatAria('Mod+S')).toBe('Control+S')
      },
    },
    {
      title: 'lets a platform passed to format win over the provider',
      requires: ['provider-defaults'],
      async run({ harness, expect }) {
        register('Mod+S', 'windows')
        const view = await harness.mountFormat!({ platform: 'mac' })
        expect(view.formatAria('Mod+S', { platform: 'windows' })).toBe(
          'Control+S',
        )
      },
    },
    {
      title: 'uses the detected platform without a provider',
      async run({ harness, expect }) {
        register('Mod+Shift+S')
        const view = await harness.mountFormat!({})
        expect(view.formatAria('Mod+Shift+S')).toBe(
          formatForAria('Mod+Shift+S', { platform: detectPlatform() }),
        )
      },
    },
    {
      title: 'returns undefined for a sequence or no hotkey',
      async run({ harness, expect }) {
        const view = await harness.mountFormat!({})
        expect(view.formatAria(['G', 'H'])).toBe(undefined)
        expect(view.formatAria(null)).toBe(undefined)
      },
    },
    {
      title: 'announces a hotkey only while it can fire',
      async run({ harness, expect }) {
        const view = await harness.mountFormat!({})
        const expected = formatForAria('Mod+K', { platform: detectPlatform() })
        expect(view.formatAria('Mod+K')).toBe(undefined)
        let handle!: ReturnType<typeof register>
        await harness.act(() => (handle = register('Mod+K')))
        expect(view.formatAria('Mod+K')).toBe(expected)
        await harness.act(() => handle.setOptions({ enabled: false }))
        expect(view.formatAria('Mod+K')).toBe(undefined)
        await harness.act(() => handle.setOptions({ enabled: true }))
        expect(view.formatAria('Mod+K')).toBe(expected)
      },
    },
  ],
})

/**
 * Registers a hotkey with the manager, so the ARIA formatter announces it. A
 * registration matches only on the platform it resolves `Mod` for.
 */
function register(hotkey: Hotkey, platform?: HotkeyPlatform) {
  return getHotkeyManager().register(hotkey, () => {}, { platform })
}
