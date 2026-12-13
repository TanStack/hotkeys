import { useRef } from 'octane';
import {
  HotkeysProvider, useFormatForAria, useFormatForDisplay, useHeldKeyCodes, useHeldKeys,
  useHotkey, useHotkeyHint, useHotkeyHintMode, useHotkeyHints, useHotkeyRecorder,
  useHotkeyRegistrations, useHotkeys, useKeyHold, useKeyLockState, useSuspendCharacterKeys,
} from '@tanstack/octane-hotkeys';
import type {
  HotkeyRecorderOptions, HotkeyRegistrationView,
  IndividualKey, LockKey, OctaneHotkeyRecorder, RegisterableHotkey, UseHotkeyDefinition,
  formatForAria, formatForDisplay,
} from '@tanstack/octane-hotkeys';
import type {
  ConformanceHotkey, ConformanceProvider, HintHandle, HintSpec, HotkeysSpec,
} from '@tanstack/hotkeys-test-utils/conformance';

// Views for the conformance harness in conformance.test.ts.

/** Passes `target` only when the spec sets it, so other hotkeys use the document. */
function options(entry: ConformanceHotkey, element: { current: HTMLDivElement | null }) {
  if (!entry.options || !('target' in entry.options)) return entry.options as never;
  return { ...entry.options, target: element } as never;
}

function One({ entry, element }: { entry: ConformanceHotkey; element: { current: HTMLDivElement | null } }) @{
  useHotkey(entry.hotkey as RegisterableHotkey, entry.callback, options(entry, element) as never);
}

function List({ hotkeys, element }: { hotkeys: Array<ConformanceHotkey>; element: { current: HTMLDivElement | null } }) @{
  useHotkeys(hotkeys.map((entry) => ({
    hotkey: entry.hotkey, callback: entry.callback, options: options(entry, element),
  })) as Array<UseHotkeyDefinition>);
}

function Body({ spec }: { spec: HotkeysSpec }) @{
  const element = useRef<HTMLDivElement | null>(null);
  <div>
    <div data-conformance-target="" tabIndex={0} ref={element} />
    @if (spec.form === 'list') {
      <List hotkeys={spec.hotkeys} element={element} />
    } @else {
      @for (const [index, entry] of Array.from(spec.hotkeys.entries()); key index) {
        <One entry={entry} element={element} />
      }
    }
  </div>
}

function Provider({ provider, children }: { provider: ConformanceProvider; children: unknown }) @{
  <HotkeysProvider
    scope={provider.scope}
    enabled={provider.enabled}
    exclusive={provider.exclusive}
    hotkeyHintMode={provider.hotkeyHintMode}
    onHotkeyHintModeChange={provider.onHotkeyHintModeChange}
    suspendCharacterKeys={provider.suspendCharacterKeys}
    onSuspendCharacterKeysChange={provider.onSuspendCharacterKeysChange}
    appHotkeys={provider.appHotkeys}
    customHotkeys={provider.customHotkeys as never}
    defaultOptions={{ platform: provider.platform, hotkey: provider.hotkey, hotkeyHint: provider.hotkeyHint, formatForDisplay: provider.formatForDisplay }}
  >
    {children as never}
  </HotkeysProvider>
}

export function HotkeysView({ spec }: { spec: HotkeysSpec }) @{
  @if (spec.provider) {
    <Provider provider={spec.provider}><Body spec={spec} /></Provider>
  } @else {
    <Body spec={spec} />
  }
}

export function HeldKeysView({ watch }: { watch: IndividualKey }) @{
  const keys = useHeldKeys();
  const codes = useHeldKeyCodes();
  const held = useKeyHold(watch);
  <div>
    <output data-testid="keys">{JSON.stringify(keys)}</output>
    <output data-testid="codes">{JSON.stringify(codes)}</output>
    <output data-testid="held">{String(held)}</output>
  </div>
}

export function KeyLockStateView({ watch }: { watch: LockKey }) @{
  const value = useKeyLockState(watch);
  <output data-testid="lock">{JSON.stringify(value)}</output>
}

export function RegistrationsView({ onValue }: { onValue: (value: Array<HotkeyRegistrationView>) => void }) @{
  const registrations = useHotkeyRegistrations();
  onValue(registrations);
  <output data-testid="count">{registrations.length}</output>
}

export type Settings = Pick<HintHandle, 'setMode' | 'setSuspended'>;

function Hint({ spec, settings }: { spec: HintSpec; settings: Settings }) @{
  const hint = useHotkeyHint(spec.hotkey, spec.options);
  const hints = useHotkeyHints(spec.options);
  const [mode, setMode] = useHotkeyHintMode();
  const [suspended, setSuspended] = useSuspendCharacterKeys();
  settings.setMode = setMode;
  settings.setSuspended = setSuspended;
  <div>
    <output data-testid="hint">{String(hint)}</output>
    <output data-testid="hints">{JSON.stringify(hints.map((item) => item.hotkey))}</output>
    <output data-testid="mode">{mode}</output>
    <output data-testid="suspended">{String(suspended)}</output>
  </div>
}

export function HintView({ spec, settings }: { spec: HintSpec; settings: Settings }) @{
  @if (spec.provider) {
    <Provider provider={spec.provider}><Hint spec={spec} settings={settings} /></Provider>
  } @else {
    <Hint spec={spec} settings={settings} />
  }
}

function Recorder({ options: recorderOptions, ready }: { options: HotkeyRecorderOptions; ready: (recorder: OctaneHotkeyRecorder) => void }) @{
  ready(useHotkeyRecorder(recorderOptions as never));
}

export function RecorderView({ provider, options: recorderOptions, ready }: { provider?: ConformanceProvider; options: HotkeyRecorderOptions; ready: (recorder: OctaneHotkeyRecorder) => void }) @{
  @if (provider) {
    <Provider provider={provider}><Recorder options={recorderOptions} ready={ready} /></Provider>
  } @else {
    <Recorder options={recorderOptions} ready={ready} />
  }
}

type FormatReady = (format: typeof formatForDisplay, formatAria: typeof formatForAria) => void;

function Format({ ready }: { ready: FormatReady }) @{
  const format = useFormatForDisplay();
  const formatAria = useFormatForAria();
  ready(format, formatAria);
}

export function FormatView({ provider, ready }: { provider?: ConformanceProvider; ready: FormatReady }) @{
  @if (provider) {
    <Provider provider={provider}><Format ready={ready} /></Provider>
  } @else {
    <Format ready={ready} />
  }
}
