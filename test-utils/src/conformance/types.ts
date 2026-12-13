import type {
  AppHotkey,
  AppHotkeys,
  CustomHotkeys,
  DisplayHotkey,
  FormatAriaOptions,
  FormatDisplayOptions,
  Hotkey,
  HotkeyCallback,
  HotkeyEventType,
  HotkeyHintMode,
  HotkeyHintOptions,
  HotkeyMeta,
  HotkeyPlatform,
  HotkeyRecorderOptions,
  HotkeyRegistrationView,
  HotkeySequence,
  IndividualKey,
  LockKey,
  RegisterableHotkey,
} from '@tanstack/hotkeys'

export type MaybePromise<T> = T | Promise<T>

/** One matcher set: the subset of Vitest's `expect` the suite uses. */
export interface Matchers {
  toBe: (expected: unknown) => void
  toEqual: (expected: unknown) => void
  toMatchObject: (expected: object) => void
  toHaveLength: (length: number) => void
  toHaveProperty: (property: string) => void
  toBeGreaterThan: (value: number) => void
}

export interface Assertion extends Matchers {
  not: Matchers
}

export type Expect = (actual: unknown) => Assertion

type Body = () => Promise<void>

/**
 * The test runner the suite registers its cases with. Vitest passes its own
 * functions; QUnit wraps `module`, `test` and `skip`.
 */
export interface ConformanceRunner {
  describe: (name: string, body: () => void) => void
  it: (name: string, body: Body) => void
  skip: (name: string, body: Body) => void
  /**
   * Runs a known-bug case and passes only while it still fails. Used when
   * `HOTKEYS_CONFORMANCE_BUGS=fail` checks that each known bug still fails.
   */
  fails?: (name: string, body: Body) => void
  beforeEach: (body: () => MaybePromise<void>) => void
  afterEach: (body: () => MaybePromise<void>) => void
  expect: Expect
}

/**
 * Areas an adapter may not have. A harness lists the ones it lacks with the
 * reason, and the suite leaves their cases out.
 */
export type ConformanceFeature =
  /**
   * A single-hotkey call, such as `useHotkey`, picks up a callback passed
   * again with a new identity. List calls are always expected to.
   */
  | 'callback-identity'
  /** `target` set to an element. */
  | 'element-target'
  /** The list form, such as `useHotkeys`. */
  | 'list-form'
  /** A provider or scope wrapper with `scope`, `enabled` and `exclusive`. */
  | 'provider-scope'
  /** Provider default options for hotkeys. */
  | 'provider-defaults'
  /** App hotkeys and custom hotkeys from the provider. */
  | 'app-hotkeys'
  /** App hotkeys that the provider gets after it first renders. */
  | 'late-app-hotkeys'
  | 'recorder'
  | 'hint'
  /** Provider default options for hints. */
  | 'hint-defaults'
  | 'format'
  /**
   * Marking a dispatched event as trusted, which the key lock state cases
   * need. happy-dom allows it. A real browser doesn't, so a harness that runs
   * in one covers lock state with real input in the e2e apps instead.
   */
  | 'trusted-test-events'

export interface ConformanceHotkeyOptions {
  enabled?: boolean
  eventType?: HotkeyEventType
  meta?: HotkeyMeta
  platform?: HotkeyPlatform
  preventDefault?: boolean | 'always'
  requireReset?: boolean
  scope?: string
  /** `'element'` listens on the view's target element. */
  target?: 'element'
  timeout?: number
}

export interface ConformanceHotkey {
  /** A chord, a sequence, an app hotkey, or nothing. */
  hotkey: RegisterableHotkey | AppHotkey | null | undefined
  callback: HotkeyCallback
  options?: ConformanceHotkeyOptions
}

export interface ConformanceProvider {
  scope?: string
  enabled?: boolean
  exclusive?: boolean | { allow: Array<string> }
  suspendCharacterKeys?: boolean
  onSuspendCharacterKeysChange?: (suspended: boolean) => void
  hotkeyHintMode?: HotkeyHintMode
  onHotkeyHintModeChange?: (mode: HotkeyHintMode) => void
  appHotkeys?: AppHotkeys
  customHotkeys?: CustomHotkeys<AppHotkeys> | null
  platform?: HotkeyPlatform
  /** Provider defaults for every hotkey. */
  hotkey?: Omit<ConformanceHotkeyOptions, 'target'>
  /** Provider defaults for every hint. */
  hotkeyHint?: HotkeyHintOptions
  /** Provider defaults for every `formatForDisplay` label. */
  formatForDisplay?: FormatSpec['formatForDisplay']
}

export interface HotkeysSpec {
  /**
   * `'single'` registers each entry with its own single-hotkey call, such as
   * `useHotkey`. `'list'` passes every entry to one list call, such as
   * `useHotkeys`.
   */
  form: 'single' | 'list'
  hotkeys: Array<ConformanceHotkey>
  /** Wraps the view in a provider when set. */
  provider?: ConformanceProvider
}

export interface HotkeysHandle {
  /** Applies a change and waits for the adapter to settle. */
  update: (next: Partial<HotkeysSpec>) => MaybePromise<void>
  /** The element that `target: 'element'` listens on. */
  element: () => HTMLElement
  unmount: () => MaybePromise<void>
}

export interface HeldKeysHandle {
  keys: () => Array<string>
  codes: () => Record<string, string>
  /** The key hold value for the watched key. */
  held: () => boolean
  setKey: (key: IndividualKey) => MaybePromise<void>
  unmount: () => MaybePromise<void>
}

export interface KeyLockStateHandle {
  /** The key lock state value for the watched lock key. */
  value: () => boolean | null
  setKey: (key: LockKey) => MaybePromise<void>
  unmount: () => MaybePromise<void>
}

export interface RegistrationsHandle {
  /** The latest value the adapter returned. */
  list: () => Array<HotkeyRegistrationView>
  /** The count the view rendered. */
  rendered: () => number
  unmount: () => MaybePromise<void>
}

export interface RecorderSpec {
  options: HotkeyRecorderOptions
  provider?: ConformanceProvider
}

export interface RecorderState {
  isRecording: boolean
  steps: HotkeySequence
  recordedHotkey: Hotkey | null
}

export interface RecorderHandle {
  state: () => RecorderState
  start: () => MaybePromise<void>
  stop: () => MaybePromise<void>
  cancel: () => MaybePromise<void>
  commit: () => MaybePromise<void>
  unmount: () => MaybePromise<void>
}

export interface HintSpec {
  hotkey: RegisterableHotkey | null | undefined
  /** Options for the hint and the hints list. */
  options?: HotkeyHintOptions
  /** Wraps the view in a provider when set. */
  provider?: ConformanceProvider
}

/**
 * A view that reads a hint, the list of visible hints, the hint mode, and
 * character key suspension through the adapter's own functions.
 */
export interface HintHandle {
  value: () => boolean
  /** The hotkeys in the list of visible hints, as the view rendered them. */
  hints: () => Array<Hotkey>
  mode: () => HotkeyHintMode
  setMode: (mode: HotkeyHintMode) => MaybePromise<void>
  suspended: () => boolean
  setSuspended: (suspended: boolean) => MaybePromise<void>
  /** Passes new props to the provider the view was mounted with. */
  setProvider: (provider: ConformanceProvider) => MaybePromise<void>
  setHotkey: (
    hotkey: RegisterableHotkey | null | undefined,
  ) => MaybePromise<void>
  unmount: () => MaybePromise<void>
}

export interface FormatSpec {
  /** The provider platform. Omit, with `formatForDisplay`, for no provider. */
  platform?: HotkeyPlatform
  /** The provider's `formatForDisplay` default options. */
  formatForDisplay?: Omit<
    FormatDisplayOptions,
    'platform' | 'layoutMap' | 'parts'
  >
}

export interface FormatHandle {
  /** The label, or labels for a sequence, from the adapter's format function. */
  format: (hotkey: DisplayHotkey, options?: FormatDisplayOptions) => unknown
  /** The `aria-keyshortcuts` value from the adapter's ARIA formatter. */
  formatAria: (
    hotkey: DisplayHotkey | null | undefined,
    options?: FormatAriaOptions,
  ) => string | undefined
  unmount: () => MaybePromise<void>
}

/**
 * Mounts adapter views for the shared cases. Each `mount*` renders a view
 * and waits until it has settled. A harness unmounts whatever is still
 * mounted in `cleanup`.
 */
export interface ConformanceHarness {
  name: string
  unsupported?: Partial<Record<ConformanceFeature, string>>
  /** Case keys mapped to the GitHub issue they fail for, such as `'#123'`. */
  knownBugs?: Record<string, string>
  /** Runs a change, such as a key event, and waits for the adapter to settle. */
  act: (change: () => unknown) => MaybePromise<void>
  /**
   * Waits for real time to pass, where the adapter must know about changes
   * that happen meanwhile.
   */
  wait?: (ms: number) => Promise<void>
  /** Runs before each case, after core singletons reset. */
  setup?: () => MaybePromise<void>
  /** Runs after each case. Unmounts every view that is still mounted. */
  cleanup: () => MaybePromise<void>
  mountHeldKeys: (watch: IndividualKey) => MaybePromise<HeldKeysHandle>
  mountKeyLockState: (watch: LockKey) => MaybePromise<KeyLockStateHandle>
  mountRegistrations: () => MaybePromise<RegistrationsHandle>
  mountHotkeys: (spec: HotkeysSpec) => MaybePromise<HotkeysHandle>
  mountRecorder?: (spec: RecorderSpec) => MaybePromise<RecorderHandle>
  mountHint?: (spec: HintSpec) => MaybePromise<HintHandle>
  mountFormat?: (spec: FormatSpec) => MaybePromise<FormatHandle>
}
