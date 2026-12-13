import { cleanup, render } from '@solidjs/testing-library'
import {
  entryKeys,
  runConformanceSuite,
} from '@tanstack/hotkeys-test-utils/conformance'
import { vitestRunner } from '@tanstack/hotkeys-test-utils/conformance/vitest'
import { For, createMemo, createSignal, flush } from 'solid-js'
import {
  HotkeysProvider,
  createFormatForAria,
  createFormatForDisplay,
  createHeldKeyCodes,
  createHeldKeys,
  createHotkey,
  createHotkeyHint,
  createHotkeyHintMode,
  createHotkeyHints,
  createHotkeyRecorder,
  createHotkeyRegistrations,
  createHotkeys,
  createKeyHold,
  createKeyLockState,
  createSuspendCharacterKeys,
} from '../src'
import type { JSX } from '@solidjs/web'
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
  HintHandle,
  HotkeysSpec,
} from '@tanstack/hotkeys-test-utils/conformance'
import type { Accessor } from 'solid-js'
import type { CreateHotkeyDefinition, SolidHotkeyRecorder } from '../src'

/** Renders a provider when the view starts with one. Its props stay reactive. */
function withProvider(
  provider: Accessor<ConformanceProvider | undefined>,
  children: () => JSX.Element,
) {
  if (!provider()) return children()
  return (
    <HotkeysProvider
      scope={provider()?.scope}
      enabled={provider()?.enabled}
      exclusive={provider()?.exclusive}
      hotkeyHintMode={provider()?.hotkeyHintMode}
      onHotkeyHintModeChange={provider()?.onHotkeyHintModeChange}
      suspendCharacterKeys={provider()?.suspendCharacterKeys}
      onSuspendCharacterKeysChange={provider()?.onSuspendCharacterKeysChange}
      appHotkeys={provider()?.appHotkeys}
      customHotkeys={provider()?.customHotkeys as never}
      defaultOptions={{
        platform: provider()?.platform,
        hotkey: provider()?.hotkey,
        hotkeyHint: provider()?.hotkeyHint,
        formatForDisplay: provider()?.formatForDisplay,
      }}
    >
      {children()}
    </HotkeysProvider>
  )
}

/** Passes `target` only when the spec sets it, so other hotkeys use the document. */
function options(
  entry: ConformanceHotkey,
  element: Accessor<HTMLElement | null>,
) {
  if (!entry.options || !('target' in entry.options))
    return entry.options as never
  return { ...entry.options, target: element() } as never
}

const harness: ConformanceHarness = {
  name: 'Solid',
  unsupported: {
    'callback-identity':
      'createHotkey keeps its first callback; callbacks read signals instead',
  },
  // Solid 2 batches writes until the next flush.
  act: (change) => {
    change()
    flush()
  },
  cleanup,

  mountHeldKeys(watch) {
    const [key, setKey] = createSignal<IndividualKey>(watch)
    const view = render(() => {
      const keys = createHeldKeys()
      const codes = createHeldKeyCodes()
      const held = createKeyHold(key)
      return (
        <div>
          <output data-testid="keys">{JSON.stringify(keys())}</output>
          <output data-testid="codes">{JSON.stringify(codes())}</output>
          <output data-testid="held">{String(held())}</output>
        </div>
      )
    })
    const text = (id: string) => view.getByTestId(id).textContent ?? ''
    return {
      keys: () => JSON.parse(text('keys')),
      codes: () => JSON.parse(text('codes')),
      held: () => text('held') === 'true',
      setKey: (next) => void setKey(() => next),
      unmount: () => view.unmount(),
    }
  },

  mountKeyLockState(watch) {
    const [key, setKey] = createSignal<LockKey>(watch)
    const view = render(() => {
      const lock = createKeyLockState(key)
      return <output data-testid="lock">{JSON.stringify(lock())}</output>
    })
    return {
      value: () => JSON.parse(view.getByTestId('lock').textContent ?? ''),
      setKey: (next) => void setKey(() => next),
      unmount: () => view.unmount(),
    }
  },

  mountRegistrations() {
    let registrations!: () => Array<HotkeyRegistrationView>
    const view = render(() => {
      registrations = createHotkeyRegistrations()
      // A string: happy-dom drops `textContent = 0` (browsers write "0"), and
      // Solid 2 hands numbers to the DOM as is.
      return (
        <output data-testid="count">{String(registrations().length)}</output>
      )
    })
    return {
      list: () => registrations(),
      rendered: () => Number(view.getByTestId('count').textContent),
      unmount: () => view.unmount(),
    }
  },

  mountHotkeys(initial) {
    const [spec, setSpec] = createSignal<HotkeysSpec>(initial)
    const [element, setElement] = createSignal<HTMLElement | null>(null)
    const view = render(() =>
      withProvider(
        () => spec().provider,
        () => (
          <>
            <div tabindex={0} ref={setElement} />
            {spec().form === 'list' ? <List /> : <Singles />}
          </>
        ),
      ),
    )

    function List() {
      createHotkeys(
        () =>
          spec().hotkeys.map((entry) => ({
            hotkey: entry.hotkey,
            callback: entry.callback,
            options: options(entry, element),
          })) as Array<CreateHotkeyDefinition>,
      )
      return null
    }

    function Singles() {
      // One component per callback, so changing an entry updates it in place.
      const keys = createMemo(() => entryKeys(spec().hotkeys))
      const entry = (key: string) =>
        spec().hotkeys[keys().indexOf(key)] ?? spec().hotkeys[0]!
      return (
        <For each={keys()}>
          {(key) => {
            createHotkey(
              () => entry(key).hotkey as RegisterableHotkey,
              entry(key).callback,
              () => options(entry(key), element) ?? {},
            )
            return null
          }}
        </For>
      )
    }

    return {
      update: (next) => void setSpec((current) => ({ ...current, ...next })),
      element: () => element()!,
      unmount: () => view.unmount(),
    }
  },

  mountRecorder({ options: recorderOptions, provider }) {
    let recorder!: SolidHotkeyRecorder
    const view = render(() =>
      withProvider(
        () => provider,
        () => {
          recorder = createHotkeyRecorder(recorderOptions as never)
          return null
        },
      ),
    )
    return {
      state: () => ({
        isRecording: recorder.isRecording(),
        steps: recorder.steps(),
        recordedHotkey: recorder.recordedHotkey(),
      }),
      start: () => recorder.startRecording(),
      stop: () => recorder.stopRecording(),
      cancel: () => recorder.cancelRecording(),
      commit: () => recorder.commitRecording(),
      unmount: () => view.unmount(),
    }
  },

  mountHint(initial) {
    const [hotkey, setHotkey] = createSignal(initial.hotkey)
    const [provider, setProvider] = createSignal(initial.provider)
    let settings!: Pick<HintHandle, 'setMode' | 'setSuspended'>
    function Hint() {
      const hint = createHotkeyHint(hotkey, initial.options)
      const hints = createHotkeyHints(initial.options)
      const [mode, setMode] = createHotkeyHintMode()
      const [suspended, setSuspended] = createSuspendCharacterKeys()
      settings = { setMode, setSuspended }
      return (
        <div>
          <output data-testid="hint">{String(hint())}</output>
          <output data-testid="hints">
            {JSON.stringify(hints().map((item) => item.hotkey))}
          </output>
          <output data-testid="mode">{mode()}</output>
          <output data-testid="suspended">{String(suspended())}</output>
        </div>
      )
    }
    const view = render(() => withProvider(provider, () => <Hint />))
    const text = (id: string) => view.getByTestId(id).textContent ?? ''
    const settle = (change: () => unknown) => {
      change()
      flush()
    }
    return {
      value: () => text('hint') === 'true',
      hints: () => JSON.parse(text('hints')),
      mode: () => text('mode') as HotkeyHintMode,
      setMode: (mode) => settle(() => settings.setMode(mode)),
      suspended: () => text('suspended') === 'true',
      setSuspended: (next) => settle(() => settings.setSuspended(next)),
      setHotkey: (next) => settle(() => setHotkey(() => next)),
      setProvider: (next) => settle(() => setProvider(() => next)),
      unmount: () => view.unmount(),
    }
  },

  mountFormat({ platform, formatForDisplay: displayDefaults }) {
    let format!: typeof formatForDisplay
    let formatAria!: typeof formatForAria
    const view = render(() =>
      withProvider(
        () =>
          platform || displayDefaults
            ? { platform, formatForDisplay: displayDefaults }
            : undefined,
        () => {
          format = createFormatForDisplay()
          formatAria = createFormatForAria()
          return null
        },
      ),
    )
    return {
      format: (hotkey, formatOptions) => format(hotkey, formatOptions ?? {}),
      formatAria: (hotkey, options) => formatAria(hotkey, options),
      unmount: () => view.unmount(),
    }
  },
}

runConformanceSuite(vitestRunner(), harness)
