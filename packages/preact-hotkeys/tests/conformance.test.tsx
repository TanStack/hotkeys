import { runConformanceSuite } from '@tanstack/hotkeys-test-utils/conformance'
import { vitestRunner } from '@tanstack/hotkeys-test-utils/conformance/vitest'
import { act, cleanup, render } from '@testing-library/preact'
import { useRef } from 'preact/hooks'
import {
  HotkeysProvider,
  useFormatForAria,
  useFormatForDisplay,
  useHeldKeyCodes,
  useHeldKeys,
  useHotkey,
  useHotkeyHint,
  useHotkeyHintMode,
  useHotkeyHints,
  useHotkeyRecorder,
  useHotkeyRegistrations,
  useHotkeys,
  useKeyHold,
  useKeyLockState,
  useSuspendCharacterKeys,
} from '../src'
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
  ConformanceHotkey,
  ConformanceProvider,
  HintHandle,
  HintSpec,
  HotkeysSpec,
  RecorderState,
} from '@tanstack/hotkeys-test-utils/conformance'
import type { ComponentChildren, RefObject } from 'preact'
import type { UseHotkeyDefinition } from '../src'

function Provider({
  provider,
  children,
}: {
  provider?: ConformanceProvider
  children: ComponentChildren
}) {
  if (!provider) return <>{children}</>
  const { hotkey, hotkeyHint, platform, formatForDisplay, ...props } = provider
  return (
    <HotkeysProvider
      {...props}
      defaultOptions={{ hotkey, hotkeyHint, platform, formatForDisplay }}
    >
      {children}
    </HotkeysProvider>
  )
}

/** Passes `target` only when the spec sets it, so other hotkeys use the document. */
function options(
  entry: ConformanceHotkey,
  element: RefObject<HTMLDivElement | null>,
) {
  if (!entry.options || !('target' in entry.options))
    return entry.options as never
  return { ...entry.options, target: element } as never
}

function One({
  entry,
  element,
}: {
  entry: ConformanceHotkey
  element: RefObject<HTMLDivElement | null>
}) {
  useHotkey(entry.hotkey as never, entry.callback, options(entry, element))
  return null
}

function List({
  hotkeys,
  element,
}: {
  hotkeys: Array<ConformanceHotkey>
  element: RefObject<HTMLDivElement | null>
}) {
  useHotkeys(
    hotkeys.map((entry) => ({
      hotkey: entry.hotkey,
      callback: entry.callback,
      options: options(entry, element),
    })) as Array<UseHotkeyDefinition>,
  )
  return null
}

function HotkeysView({
  spec,
  onElement,
}: {
  spec: HotkeysSpec
  onElement: (element: HTMLDivElement | null) => void
}) {
  const element = useRef<HTMLDivElement | null>(null)
  return (
    <Provider provider={spec.provider}>
      <div
        tabIndex={0}
        ref={(node) => {
          element.current = node
          onElement(node)
        }}
      />
      {spec.form === 'list' ? (
        <List hotkeys={spec.hotkeys} element={element} />
      ) : (
        spec.hotkeys.map((entry, index) => (
          <One key={index} entry={entry} element={element} />
        ))
      )}
    </Provider>
  )
}

function HeldKeysView({ watch }: { watch: IndividualKey }) {
  const keys = useHeldKeys()
  const codes = useHeldKeyCodes()
  const held = useKeyHold(watch)
  return (
    <div>
      <output data-testid="keys">{JSON.stringify(keys)}</output>
      <output data-testid="codes">{JSON.stringify(codes)}</output>
      <output data-testid="held">{String(held)}</output>
    </div>
  )
}

function KeyLockStateView({ watch }: { watch: LockKey }) {
  const value = useKeyLockState(watch)
  return <output data-testid="lock">{JSON.stringify(value)}</output>
}

function RegistrationsView({
  onValue,
}: {
  onValue: (value: Array<HotkeyRegistrationView>) => void
}) {
  const registrations = useHotkeyRegistrations()
  onValue(registrations)
  return <output data-testid="count">{registrations.length}</output>
}

type Settings = Pick<HintHandle, 'setMode' | 'setSuspended'>

function Hint({ spec, settings }: { spec: HintSpec; settings: Settings }) {
  const hint = useHotkeyHint(spec.hotkey, spec.options)
  const hints = useHotkeyHints(spec.options)
  const [mode, setMode] = useHotkeyHintMode()
  const [suspended, setSuspended] = useSuspendCharacterKeys()
  settings.setMode = setMode
  settings.setSuspended = setSuspended
  return (
    <div>
      <output data-testid="hint">{String(hint)}</output>
      <output data-testid="hints">
        {JSON.stringify(hints.map((item) => item.hotkey))}
      </output>
      <output data-testid="mode">{mode}</output>
      <output data-testid="suspended">{String(suspended)}</output>
    </div>
  )
}

function HintView(props: { spec: HintSpec; settings: Settings }) {
  return (
    <Provider provider={props.spec.provider}>
      <Hint {...props} />
    </Provider>
  )
}

const harness: ConformanceHarness = {
  name: 'Preact',
  act: (change) => act(() => void change()),
  wait: (ms) => act(() => new Promise<void>((done) => setTimeout(done, ms))),
  cleanup,

  mountHeldKeys(watch) {
    const view = render(<HeldKeysView watch={watch} />)
    const text = (id: string) => view.getByTestId(id).textContent ?? ''
    return {
      keys: () => JSON.parse(text('keys')),
      codes: () => JSON.parse(text('codes')),
      held: () => text('held') === 'true',
      setKey: (key) => view.rerender(<HeldKeysView watch={key} />),
      unmount: () => act(() => view.unmount()),
    }
  },

  mountKeyLockState(watch) {
    const view = render(<KeyLockStateView watch={watch} />)
    return {
      value: () => JSON.parse(view.getByTestId('lock').textContent ?? ''),
      setKey: (key) => view.rerender(<KeyLockStateView watch={key} />),
      unmount: () => act(() => view.unmount()),
    }
  },

  mountRegistrations() {
    let latest: Array<HotkeyRegistrationView> = []
    const view = render(
      <RegistrationsView onValue={(value) => (latest = value)} />,
    )
    return {
      list: () => latest,
      rendered: () => Number(view.getByTestId('count').textContent),
      unmount: () => act(() => view.unmount()),
    }
  },

  mountHotkeys(initial) {
    let spec = initial
    let element: HTMLDivElement | null = null
    const onElement = (node: HTMLDivElement | null) => (element = node)
    const view = render(<HotkeysView spec={spec} onElement={onElement} />)
    return {
      update(next) {
        spec = { ...spec, ...next }
        view.rerender(<HotkeysView spec={spec} onElement={onElement} />)
      },
      element: () => element!,
      unmount: () => act(() => view.unmount()),
    }
  },

  mountRecorder({ options, provider }) {
    let recorder!: ReturnType<typeof useHotkeyRecorder>
    function RecorderView() {
      recorder = useHotkeyRecorder(options as never)
      return null
    }
    const view = render(
      <Provider provider={provider}>
        <RecorderView />
      </Provider>,
    )
    const run = (change: () => void) => act(change)
    return {
      state: (): RecorderState => ({
        isRecording: recorder.isRecording,
        steps: recorder.steps,
        recordedHotkey: recorder.recordedHotkey,
      }),
      start: () => run(() => recorder.startRecording()),
      stop: () => run(() => recorder.stopRecording()),
      cancel: () => run(() => recorder.cancelRecording()),
      commit: () => run(() => recorder.commitRecording()),
      unmount: () => act(() => view.unmount()),
    }
  },

  mountHint(initial) {
    let spec = initial
    const settings = {} as Settings
    const view = render(<HintView spec={spec} settings={settings} />)
    const update = (next: Partial<HintSpec>) => {
      spec = { ...spec, ...next }
      view.rerender(<HintView spec={spec} settings={settings} />)
    }
    const text = (id: string) => view.getByTestId(id).textContent ?? ''
    return {
      value: () => text('hint') === 'true',
      hints: () => JSON.parse(text('hints')),
      mode: () => text('mode') as HotkeyHintMode,
      setMode: (mode) => act(() => void settings.setMode(mode)),
      suspended: () => text('suspended') === 'true',
      setSuspended: (next) => act(() => void settings.setSuspended(next)),
      setHotkey: (hotkey) => update({ hotkey }),
      setProvider: (provider) => update({ provider }),
      unmount: () => act(() => view.unmount()),
    }
  },

  mountFormat({ platform, formatForDisplay: displayDefaults }) {
    let format!: typeof formatForDisplay
    let formatAria!: typeof formatForAria
    function FormatView() {
      format = useFormatForDisplay()
      formatAria = useFormatForAria()
      return null
    }
    const view = render(
      <Provider
        provider={
          platform || displayDefaults
            ? { platform, formatForDisplay: displayDefaults }
            : undefined
        }
      >
        <FormatView />
      </Provider>,
    )
    return {
      format: (hotkey, formatOptions) => format(hotkey, formatOptions ?? {}),
      formatAria: (hotkey, options) => formatAria(hotkey, options),
      unmount: () => act(() => view.unmount()),
    }
  },
}

runConformanceSuite(vitestRunner(), harness)
