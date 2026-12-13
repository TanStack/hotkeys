import { runConformanceSuite } from '@tanstack/hotkeys-test-utils/conformance'
import { vitestRunner } from '@tanstack/hotkeys-test-utils/conformance/vitest'
import { flushSync, mount, unmount } from 'svelte'
import Format from './conformance/Format.svelte'
import HeldKeysView from './conformance/HeldKeysView.svelte'
import Hint from './conformance/Hint.svelte'
import Hotkeys from './conformance/Hotkeys.svelte'
import KeyLockStateView from './conformance/KeyLockStateView.svelte'
import Recorder from './conformance/Recorder.svelte'
import RegistrationsView from './conformance/RegistrationsView.svelte'
import Wrap from './conformance/Wrap.svelte'
import { cell } from './conformance/cell.svelte'
import type {
  HotkeyHintMode,
  HotkeyRegistrationView,
  IndividualKey,
  LockKey,
  formatForAria,
  formatForDisplay,
} from '@tanstack/hotkeys'
import type {
  ConformanceHarness,
  HintHandle,
} from '@tanstack/hotkeys-test-utils/conformance'
import type { Component } from 'svelte'
import type { SvelteHotkeyRecorder } from '../src/createHotkeyRecorder.svelte'

const mounted = new Set<() => void>()

/** Mounts a component in its own container and flushes. */
function render(component: Component<any>, props: Record<string, unknown>) {
  const target = document.body.appendChild(document.createElement('div'))
  const instance = mount(component, { target, props })
  flushSync()
  const remove = () => {
    if (!mounted.delete(remove)) return
    void unmount(instance)
    flushSync()
    target.remove()
  }
  mounted.add(remove)
  return {
    text: (id: string) =>
      target.querySelector(`[data-testid="${id}"]`)?.textContent ?? '',
    unmount: remove,
  }
}

const harness: ConformanceHarness = {
  name: 'Svelte',
  unsupported: {
    'callback-identity':
      'createHotkey keeps its first callback; callbacks read state instead',
  },
  act(change) {
    change()
    flushSync()
  },
  cleanup() {
    for (const remove of [...mounted]) remove()
  },

  mountHeldKeys(watch) {
    let setKey!: (key: IndividualKey) => void
    const view = render(HeldKeysView, {
      watch,
      ready: (update: typeof setKey) => (setKey = update),
    })
    return {
      keys: () => JSON.parse(view.text('keys')),
      codes: () => JSON.parse(view.text('codes')),
      held: () => view.text('held') === 'true',
      setKey(key) {
        setKey(key)
        flushSync()
      },
      unmount: view.unmount,
    }
  },

  mountKeyLockState(watch) {
    let setKey!: (key: LockKey) => void
    const view = render(KeyLockStateView, {
      watch,
      ready: (update: typeof setKey) => (setKey = update),
    })
    return {
      value: () => JSON.parse(view.text('lock')),
      setKey(key) {
        setKey(key)
        flushSync()
      },
      unmount: view.unmount,
    }
  },

  mountRegistrations() {
    let latest: Array<HotkeyRegistrationView> = []
    const view = render(RegistrationsView, {
      onValue: (value: Array<HotkeyRegistrationView>) => (latest = value),
    })
    return {
      list: () => latest,
      rendered: () => Number(view.text('count')),
      unmount: view.unmount,
    }
  },

  mountHotkeys(initial) {
    const spec = cell(initial)
    let element: HTMLElement | undefined
    const view = render(Hotkeys, {
      get spec() {
        return spec.value
      },
      onElement: (node: HTMLElement) => (element = node),
    })
    return {
      update(next) {
        spec.value = { ...spec.value, ...next }
        flushSync()
      },
      element: () => element!,
      unmount: view.unmount,
    }
  },

  mountRecorder({ options, provider }) {
    let recorder!: SvelteHotkeyRecorder
    const view = render(Wrap, {
      provider,
      view: Recorder,
      props: {
        options,
        ready: (value: SvelteHotkeyRecorder) => (recorder = value),
      },
    })
    const run = (change: () => void) => {
      change()
      flushSync()
    }
    return {
      state: () => ({
        isRecording: recorder.isRecording,
        steps: recorder.steps,
        recordedHotkey: recorder.recordedHotkey,
      }),
      start: () => run(() => recorder.startRecording()),
      stop: () => run(() => recorder.stopRecording()),
      cancel: () => run(() => recorder.cancelRecording()),
      commit: () => run(() => recorder.commitRecording()),
      unmount: view.unmount,
    }
  },

  mountHint(initial) {
    const spec = cell(initial)
    let settings!: Pick<HintHandle, 'setMode' | 'setSuspended'>
    const view = render(Wrap, {
      get provider() {
        return spec.value.provider
      },
      view: Hint,
      props: {
        get hotkey() {
          return spec.value.hotkey
        },
        options: initial.options,
        ready: (value: typeof settings) => (settings = value),
      },
    })
    const run = (change: () => void) => {
      change()
      flushSync()
    }
    return {
      value: () => view.text('hint') === 'true',
      hints: () => JSON.parse(view.text('hints')),
      mode: () => view.text('mode') as HotkeyHintMode,
      setMode: (mode) => run(() => settings.setMode(mode)),
      suspended: () => view.text('suspended') === 'true',
      setSuspended: (next) => run(() => settings.setSuspended(next)),
      setHotkey: (hotkey) =>
        run(() => (spec.value = { ...spec.value, hotkey })),
      setProvider: (provider) =>
        run(() => (spec.value = { ...spec.value, provider })),
      unmount: view.unmount,
    }
  },

  mountFormat({ platform, formatForDisplay: displayDefaults }) {
    let format!: typeof formatForDisplay
    let formatAria!: typeof formatForAria
    const view = render(Wrap, {
      provider:
        platform || displayDefaults
          ? { platform, formatForDisplay: displayDefaults }
          : undefined,
      view: Format,
      props: {
        ready: (value: typeof formatForDisplay, aria: typeof formatForAria) => {
          format = value
          formatAria = aria
        },
      },
    })
    return {
      format: (hotkey, formatOptions) => format(hotkey, formatOptions),
      formatAria: (hotkey, options) => formatAria(hotkey, options),
      unmount: view.unmount,
    }
  },
}

runConformanceSuite(vitestRunner(), harness)
