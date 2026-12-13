import {
  entryKeys,
  runConformanceSuite,
} from '@tanstack/hotkeys-test-utils/conformance'
import { vitestRunner } from '@tanstack/hotkeys-test-utils/conformance/vitest'
import { createApp, defineComponent, h, nextTick, ref, shallowRef } from 'vue'
import { HotkeysProvider } from '../src/HotkeysProvider'
import { useFormatForAria } from '../src/useFormatForAria'
import { useFormatForDisplay } from '../src/useFormatForDisplay'
import { useHeldKeyCodes } from '../src/useHeldKeyCodes'
import { useHeldKeys } from '../src/useHeldKeys'
import { useHotkey } from '../src/useHotkey'
import { useHotkeyHint } from '../src/useHotkeyHint'
import { useHotkeyHintMode } from '../src/useHotkeyHintMode'
import { useHotkeyHints } from '../src/useHotkeyHints'
import { useHotkeyRecorder } from '../src/useHotkeyRecorder'
import { useHotkeyRegistrations } from '../src/useHotkeyRegistrations'
import { useHotkeys } from '../src/useHotkeys'
import { useKeyHold } from '../src/useKeyHold'
import { useKeyLockState } from '../src/useKeyLockState'
import { useSuspendCharacterKeys } from '../src/useSuspendCharacterKeys'
import type {
  HotkeyHintMode,
  HotkeyRegistrationView,
  IndividualKey,
  LockKey,
  RegisterableHotkey,
  formatForAria,
  formatForDisplay,
} from '@tanstack/hotkeys'
import type {
  ConformanceHarness,
  ConformanceHotkey,
  ConformanceProvider,
  HotkeysSpec,
} from '@tanstack/hotkeys-test-utils/conformance'
import type { Ref, VNodeChild } from 'vue'
import type { VueHotkeyRecorder } from '../src/useHotkeyRecorder'
import type { UseHotkeyDefinition } from '../src/useHotkeys'

const mounted = new Set<() => void>()

/** Mounts a render function in its own app and waits for the first render. */
async function render(setup: () => () => VNodeChild) {
  const target = document.body.appendChild(document.createElement('div'))
  const app = createApp(defineComponent({ setup }))
  app.mount(target)
  await nextTick()
  const remove = async () => {
    if (!mounted.delete(remove)) return
    app.unmount()
    target.remove()
    await nextTick()
  }
  mounted.add(remove)
  return {
    text: (id: string) =>
      target.querySelector(`[data-testid="${id}"]`)?.textContent ?? '',
    unmount: remove,
  }
}

function withProvider(
  provider: ConformanceProvider | undefined,
  children: () => VNodeChild,
): VNodeChild {
  if (!provider) return children()
  const { hotkey, hotkeyHint, platform, formatForDisplay, ...props } = provider
  return h(
    HotkeysProvider,
    {
      ...props,
      defaultOptions: { hotkey, hotkeyHint, platform, formatForDisplay },
    } as never,
    { default: children },
  )
}

/** Passes `target` only when the spec sets it, so other hotkeys use the document. */
function options(entry: ConformanceHotkey, element: Ref<HTMLElement | null>) {
  if (!entry.options || !('target' in entry.options))
    return (entry.options ?? {}) as never
  return { ...entry.options, target: element } as never
}

const HotkeyOne = defineComponent({
  props: {
    entry: { type: Object as () => ConformanceHotkey, required: true },
    element: { type: Object as () => Ref<HTMLElement | null>, required: true },
  },
  setup(props) {
    // useHotkey keeps its first callback; entries are keyed by callback.
    useHotkey(
      () => props.entry.hotkey as RegisterableHotkey,
      props.entry.callback,
      () => options(props.entry, props.element),
    )
    return () => null
  },
})

const HotkeyList = defineComponent({
  props: {
    hotkeys: { type: Array as () => Array<ConformanceHotkey>, required: true },
    element: { type: Object as () => Ref<HTMLElement | null>, required: true },
  },
  setup(props) {
    useHotkeys(
      () =>
        props.hotkeys.map((entry) => ({
          hotkey: entry.hotkey,
          callback: entry.callback,
          options: options(entry, props.element),
        })) as Array<UseHotkeyDefinition>,
    )
    return () => null
  },
})

const settle = async (change: () => unknown) => {
  change()
  await nextTick()
}

const harness: ConformanceHarness = {
  name: 'Vue',
  unsupported: {
    'callback-identity':
      'useHotkey keeps its first callback; callbacks read refs instead',
  },
  act: settle,
  async cleanup() {
    for (const remove of [...mounted]) await remove()
  },

  async mountHeldKeys(watch) {
    const key = ref<IndividualKey>(watch)
    const view = await render(() => {
      const keys = useHeldKeys()
      const codes = useHeldKeyCodes()
      const held = useKeyHold(key)
      return () => [
        h('output', { 'data-testid': 'keys' }, JSON.stringify(keys.value)),
        h('output', { 'data-testid': 'codes' }, JSON.stringify(codes.value)),
        h('output', { 'data-testid': 'held' }, String(held.value)),
      ]
    })
    return {
      keys: () => JSON.parse(view.text('keys')),
      codes: () => JSON.parse(view.text('codes')),
      held: () => view.text('held') === 'true',
      setKey: (next) => settle(() => (key.value = next)),
      unmount: view.unmount,
    }
  },

  async mountKeyLockState(watch) {
    const key = ref<LockKey>(watch)
    const view = await render(() => {
      const value = useKeyLockState(key)
      return () =>
        h('output', { 'data-testid': 'lock' }, JSON.stringify(value.value))
    })
    return {
      value: () => JSON.parse(view.text('lock')),
      setKey: (next) => settle(() => (key.value = next)),
      unmount: view.unmount,
    }
  },

  async mountRegistrations() {
    let registrations!: Readonly<Ref<Array<HotkeyRegistrationView>>>
    const view = await render(() => {
      registrations = useHotkeyRegistrations()
      return () =>
        h('output', { 'data-testid': 'count' }, registrations.value.length)
    })
    return {
      list: () => registrations.value,
      rendered: () => Number(view.text('count')),
      unmount: view.unmount,
    }
  },

  async mountHotkeys(initial) {
    const spec = shallowRef<HotkeysSpec>(initial)
    const element = ref<HTMLElement | null>(null)
    const view = await render(() => () => {
      const { form, hotkeys, provider } = spec.value
      // One component per callback, so changing an entry updates it in place.
      const keys = entryKeys(hotkeys)
      return withProvider(provider, () => [
        h('div', { tabindex: 0, ref: element }),
        form === 'list'
          ? h(HotkeyList, { hotkeys, element })
          : keys.map((key, index) =>
              h(HotkeyOne, { key, entry: hotkeys[index]!, element }),
            ),
      ])
    })
    return {
      update: (next) => settle(() => (spec.value = { ...spec.value, ...next })),
      element: () => element.value!,
      unmount: view.unmount,
    }
  },

  async mountRecorder({ options: recorderOptions, provider }) {
    let recorder!: VueHotkeyRecorder
    const Recorder = defineComponent({
      setup() {
        recorder = useHotkeyRecorder(recorderOptions as never)
        return () => null
      },
    })
    const view = await render(
      () => () => withProvider(provider, () => h(Recorder)),
    )
    return {
      state: () => ({
        isRecording: recorder.isRecording.value,
        steps: recorder.steps.value,
        recordedHotkey: recorder.recordedHotkey.value,
      }),
      start: () => settle(() => recorder.startRecording()),
      stop: () => settle(() => recorder.stopRecording()),
      cancel: () => settle(() => recorder.cancelRecording()),
      commit: () => settle(() => recorder.commitRecording()),
      unmount: view.unmount,
    }
  },

  async mountHint(initial) {
    const hotkey = shallowRef(initial.hotkey)
    const provider = shallowRef(initial.provider)
    let mode!: Ref<HotkeyHintMode>
    let suspended!: Ref<boolean>
    const Hint = defineComponent({
      setup() {
        const hint = useHotkeyHint(hotkey, initial.options)
        const hints = useHotkeyHints(initial.options)
        mode = useHotkeyHintMode()
        suspended = useSuspendCharacterKeys()
        const output = (id: string, text: string) =>
          h('output', { 'data-testid': id }, text)
        return () => [
          output('hint', String(hint.value)),
          output(
            'hints',
            JSON.stringify(hints.value.map((item) => item.hotkey)),
          ),
          output('mode', mode.value),
          output('suspended', String(suspended.value)),
        ]
      },
    })
    const view = await render(
      () => () => withProvider(provider.value, () => h(Hint)),
    )
    return {
      value: () => view.text('hint') === 'true',
      hints: () => JSON.parse(view.text('hints')),
      mode: () => view.text('mode') as HotkeyHintMode,
      setMode: (next) => settle(() => (mode.value = next)),
      suspended: () => view.text('suspended') === 'true',
      setSuspended: (next) => settle(() => (suspended.value = next)),
      setHotkey: (next) => settle(() => (hotkey.value = next)),
      setProvider: (next) => settle(() => (provider.value = next)),
      unmount: view.unmount,
    }
  },

  async mountFormat({ platform, formatForDisplay: displayDefaults }) {
    let format!: typeof formatForDisplay
    let formatAria!: typeof formatForAria
    const Format = defineComponent({
      setup() {
        format = useFormatForDisplay()
        formatAria = useFormatForAria()
        return () => null
      },
    })
    const view = await render(
      () => () =>
        withProvider(
          platform || displayDefaults
            ? { platform, formatForDisplay: displayDefaults }
            : undefined,
          () => h(Format),
        ),
    )
    return {
      format: (hotkey, formatOptions) => format(hotkey, formatOptions ?? {}),
      formatAria: (hotkey, options) => formatAria(hotkey, options),
      unmount: view.unmount,
    }
  },
}

runConformanceSuite(vitestRunner(), harness)
