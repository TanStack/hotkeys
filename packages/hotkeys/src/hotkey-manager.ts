import { resolveHotkeys } from './_alternates'
import { chordHasKey, isKeyNameShape, parsedStepsEqual } from './_chord'
import { FOLLOW_EVENTS, GLOBAL_SCOPE, defaultHotkeyOptions } from './_constants'
import { canWarn } from './_dev'
import {
  getTargetDocument,
  isDocumentLevel,
  shouldIgnoreInputEvent,
  targetHasFocus,
  yieldsEscape,
} from './_event-target'
import { resolveMaybeGetter } from './_getter'
import { isSequenceStep, keepsSequenceProgress } from './_keyboard-event'
import { keysEqual } from './_keys'
import { listen } from './_listen'
import { managerRef } from './_manager-ref'
import { matchKeyboardEvent } from './_match'
import { isRecordingEvent, onRecordingStart } from './_recording-guard'
import {
  definedOptions,
  getDefaultIgnoreInputs,
  handleConflict,
  isCharacterKeyShortcut,
  optionsEqual,
} from './_registration'
import { createSetting } from './_setting'
import { createStore } from './_store'
import { TargetListeners } from './_target-listeners'
import { DEFAULT_SEQUENCE_TIMEOUT, normalizeKeyName } from './constants'
import { areHotkeysEqual } from './match'
import {
  isHotkeySequence,
  normalizeHotkey,
  parseHotkey,
  simplifyHotkey,
} from './parse'
import {
  detectPlatform,
  isPlatformHotkeys,
  resolvePlatformHotkey,
} from './platform'
import type { KeyboardEventMatch, KeyboardEventReads } from './_match'
import type { HotkeySetting } from './_setting'
import type { Store } from './_store'
import type { ListenerTarget } from './_target-listeners'
import type { AppHotkey, AppHotkeysStore } from './app-hotkeys'
import type {
  ConflictBehavior,
  Hotkey,
  HotkeyCallback,
  HotkeyCallbackContext,
  HotkeyCallbackContextFor,
  HotkeyChord,
  HotkeyEventType,
  HotkeyMeta,
  HotkeySequence,
  IfTypeParameter,
  KnownHotkey,
  MaybeGetter,
  ParsedHotkeyChord,
  PlatformHotkeyEntries,
  PlatformHotkeys,
  RegisterableChordOrSequence,
  RegisterableHotkey,
  RegisterableHotkeyChord,
  RegisterableHotkeySequence,
  Target,
} from './hotkey.types'
import type { CanonicalModifier, KeyIdentity } from './key.types'
import type { HotkeyPlatform } from './platform'

export type { ConflictBehavior }

/**
 * Options shared by chords and sequences.
 */
export interface HotkeyOptions {
  /**
   * Listen during capture, before descendant listeners. Defaults to `false` (bubble).
   * With `stopPropagation: true`, a match on an ancestor prevents the event from
   * reaching descendant widgets. Other listeners on the same target still run.
   * Applies to both `keydown` and `keyup`, for chords and sequences.
   * Changing this option preserves held-key reset state and sequence progress.
   */
  capture?: boolean
  /** Behavior when this hotkey conflicts with an existing registration on the same target. Defaults to 'warn' */
  conflictBehavior?: ConflictBehavior
  /**
   * Use `enabled` for a temporary condition, such as disabling Save during
   * a request. Use a scope to enable or suspend a group of shortcuts together.
   *
   * Soft-disable: when `false`, the callback does not run but the registration
   * stays in `HotkeyManager` (and in devtools). Toggling this should update the
   * existing handle via `setOptions` rather than unregistering. Defaults to `true`.
   *
   * A function is read on each key press, on `trigger`, and when registration
   * views report `status`. Keep it cheap and free of side effects. Its result
   * changing doesn't notify subscribers, so a list that shows `status` shows
   * the result as of the last change to the registrations. A `keydown` hotkey
   * whose getter turns true during a key press doesn't fire on that press; a
   * `keyup` chord still fires on that press's release. A getter that throws
   * counts as `false`.
   */
  enabled?: MaybeGetter<boolean>
  /**
   * The event type to listen for. Defaults to 'keydown'. A 'keyup' chord fires
   * when its key or one of its modifiers is released, whichever comes first,
   * unless another key was pressed in between. It fires only for the release
   * of a press that matched it, so a release alone, or a key pressed before
   * its modifiers, doesn't fire it. `preventDefault` applies to its keydown
   * too.
   */
  eventType?: HotkeyEventType
  /**
   * Skip a key press that a listener outside TanStack Hotkeys already handled
   * by calling `preventDefault()`, such as a component library's dialog that
   * closes on Escape. Defaults to `false`.
   */
  ignoreDefaultPrevented?: boolean
  /**
   * Usually omit this option. The default `'auto'` protects typing and native
   * controls while letting shortcuts such as `Mod+S` and `Escape` work in fields.
   * To send on Enter in one textarea, set `target` to that textarea. A control
   * targeted directly still receives its own keys with any setting.
   *
   * - Set `true` to leave editing shortcuts such as `Mod+Z`, `Mod+A` and
   *   `Mod+C` to text fields inside the target.
   * - Set `false` only to handle protected keys throughout the target. For
   *   example, a document-wide Enter shortcut can then intercept a focused
   *   button's activation.
   *
   * `'auto'` uses the first step of a sequence or the chord itself. It chooses
   * `false` for Ctrl/Meta shortcuts, Escape, function keys (F1 to F24) and
   * media keys, and `true` for other keys, including Shift/Alt combinations.
   *
   * With protection on, shortcuts yield to typing in text inputs, textareas,
   * selects and contenteditable elements, Enter/Space on buttons and summary
   * elements, Enter on links, and navigation keys in ARIA widgets such as
   * menus, listboxes, tabs and grids.
   */
  ignoreInputs?: boolean | 'auto'
  /** The target platform for resolving 'Mod' */
  platform?: HotkeyPlatform
  /**
   * Prevent the default browser action when the hotkey matches. For a
   * sequence, every step that advances it does. Defaults to true.
   *
   * `'always'` also prevents it while a chord can't fire because it is
   * disabled or its scope is inactive or suspended, unless another hotkey
   * handles the key. It never stops propagation for such a chord. Sequences
   * treat `'always'` as `true`.
   */
  preventDefault?: boolean | 'always'
  /**
   * Stop event propagation when the hotkey matches. For a sequence, only the
   * last step does, so earlier steps reach other listeners. Defaults to true
   */
  stopPropagation?: boolean
  /**
   * Listen on this target (default `document`) to limit a shortcut to events
   * from it and its descendants. Target a grid directly to handle its arrow
   * keys while `ignoreInputs` still protects text fields inside the grid.
   * In `register`, `null`, such as a `querySelector` that found nothing,
   * registers nothing and returns an inactive handle, while an omitted or
   * `undefined` target listens on document. `setOptions` does not move a
   * registration to another target.
   */
  target?: Target | null
  /**
   * Optional metadata (name, description, custom fields via declaration
   * merging). It can be written inline. A new `meta` with a changed string,
   * number, or boolean field re-renders registration lists. Editing the object
   * in place does not. A new array, object, element, or function replaces the
   * old one but does not re-render them on its own.
   */
  meta?: HotkeyMeta
  /**
   * Scope this hotkey belongs to. Defaults to `'global'`, which is always
   * active. Other scopes are active while activated with
   * `HotkeyManager.activateScope`, which framework providers do while
   * mounted. While an exclusive scope is active, only its hotkeys, those of
   * scopes nested in it, and those of scopes it allows fire.
   * When active scopes share a hotkey on the same target, the most recently
   * activated scope handles it.
   */
  scope?: string
  /** Id of the app hotkey this registration implements. Adapters set this when registering an app hotkey from `defineAppHotkeys`. */
  appHotkeyId?: string
  /**
   * Run after key handlers that a framework calls from one listener on its
   * root or the document, such as React's `onKeyDown`, so handlers inside the
   * target run first and can stop the hotkey. An element target then listens
   * on its document, or on its closed shadow root, instead of the element,
   * and follows the element when it moves to another document or shadow
   * root, such as a Picture-in-Picture window. A stop by an earlier listener
   * there skips the hotkey. Applies only to the bubble phase.
   * Adapters for frameworks that delegate key events set this.
   */
  afterDelegatedHandlers?: boolean
}

/** Options for a single chord such as `'Mod+S'`. */
export interface HotkeyChordOptions extends HotkeyOptions {
  /** If true, only trigger once until all keys are released. Default: false */
  requireReset?: boolean
}

/** Options for a sequence such as `['G', 'G']`. */
export interface HotkeySequenceOptions extends HotkeyOptions {
  /** Maximum time between steps in milliseconds. Default: 1000 */
  timeout?: number
}

/**
 * Chord and sequence options together, for options applied to hotkeys of
 * either kind. Each option applies only to the kinds that support it.
 */
export type HotkeyCommonOptions = HotkeyChordOptions & HotkeySequenceOptions

/**
 * The options type for a hotkey: chord options for chords (including one-step
 * tuples), sequence options for sequences. A hotkey per platform takes the
 * kinds of its entries.
 */
export type HotkeyOptionsFor<T extends RegisterableHotkey> = [
  PlatformHotkeyEntries<T>,
] extends [never]
  ? HotkeyCommonOptions
  : PlatformHotkeyEntries<T> extends infer TEntry
    ? TEntry extends readonly [RegisterableHotkeyChord]
      ? HotkeyChordOptions
      : TEntry extends RegisterableHotkeySequence
        ? HotkeySequenceOptions
        : HotkeyChordOptions
    : never

interface RegistrationBase<TOptions extends HotkeyOptions> {
  /** Unique identifier for this registration */
  id: string
  /** The callback to invoke */
  callback: HotkeyCallback
  /** Resolved options for this registration */
  options: TOptions
  /** The resolved target element for this registration */
  target: Target
  /** How many times this registration's callback has been triggered */
  triggerCount: number
  /** Whether this registration has fired (and, for requireReset chords, needs a reset) */
  hasFired: boolean
  /**
   * The hotkey object this was registered with, if any. `hotkey` is its
   * entry for this platform, or one of its alternates.
   */
  platformHotkeys?: PlatformHotkeys
  /**
   * For a further registration of `platformHotkeys`, the `id` of the first
   * hotkey of the same call that registered. The first one has none. Group a
   * list by `alternateOf ?? id` to get the registrations of one call.
   */
  alternateOf?: string
}

/** A registered chord in the HotkeyManager. */
export interface HotkeyChordRegistration extends RegistrationBase<HotkeyChordOptions> {
  kind: 'chord'
  hotkey: HotkeyChord
  parsedChord: ParsedHotkeyChord
  /** The concrete key/code that activated a requireReset registration. */
  activeMatch?: KeyIdentity
}

/** A registered sequence in the HotkeyManager. */
export interface HotkeySequenceRegistration extends RegistrationBase<HotkeySequenceOptions> {
  kind: 'sequence'
  hotkey: HotkeySequence
  parsedSequence: Array<ParsedHotkeyChord>
  /** Steps matched in the current attempt */
  currentIndex: number
  /** `Date.now()` when the last step in the current attempt matched */
  lastKeyTime: number
}

/** A registered hotkey in the HotkeyManager. */
export type HotkeyRegistration =
  | HotkeyChordRegistration
  | HotkeySequenceRegistration

/**
 * Whether a registration is on. Focus isn't checked: a registration on an
 * element also needs focus inside that element to fire.
 * - `'active'`: enabled, and its scope is active
 * - `'suspended'`: enabled, but its scope is inactive or suspended by an exclusive scope,
 *   or it is a character key shortcut while `suspendCharacterKeys` is in effect
 * - `'disabled'`: `enabled` is `false`, or its getter returned `false`
 */
export type HotkeyRegistrationStatus = 'active' | 'suspended' | 'disabled'

interface RegistrationViewBase {
  id: string
  /** Whether the registration is enabled and in an active scope. */
  status: HotkeyRegistrationStatus
  target: Target
  triggerCount: number
  hasFired: boolean
  /**
   * The hotkey object this was registered with, if any. `hotkey` is its
   * entry for this platform, or one of its alternates.
   */
  platformHotkeys?: PlatformHotkeys
  /**
   * For a further registration of `platformHotkeys`, the `id` of the first
   * hotkey of the same call that registered. The first one has none. Group a
   * list by `alternateOf ?? id` to get the registrations of one call.
   */
  alternateOf?: string
  /**
   * Runs the registration's callback, as for a command palette entry. See
   * `HotkeyManager.trigger`.
   */
  trigger: (event?: KeyboardEvent) => boolean
}

/** Public view of a chord registration, without its callback. */
export interface HotkeyChordRegistrationView extends RegistrationViewBase {
  kind: 'chord'
  hotkey: HotkeyChord
  parsedChord: ParsedHotkeyChord
  options: HotkeyChordOptions
}

/** Public view of a sequence registration, without its callback. */
export interface HotkeySequenceRegistrationView extends RegistrationViewBase {
  kind: 'sequence'
  hotkey: HotkeySequence
  parsedSequence: Array<ParsedHotkeyChord>
  options: HotkeySequenceOptions
  /** Steps matched in the current attempt (0 when idle or just completed). */
  matchedStepCount: number
  /** `Date.now()` when the last step in the current attempt matched; 0 if none. */
  partialMatchLastKeyTime: number
}

/**
 * Public view of a hotkey registration for display and introspection.
 * Narrow with `kind` to read chord- or sequence-specific fields.
 */
export type HotkeyRegistrationView =
  | HotkeyChordRegistrationView
  | HotkeySequenceRegistrationView

/** The registrations an adapter reports, chords and sequences. */
export interface HotkeyRegistrationsResult {
  /** Every registration, chords and sequences. Narrow each view with `kind`. */
  readonly hotkeys: Array<HotkeyRegistrationView>
}

/**
 * Whether a target hears key presses from anywhere on the page: the document,
 * the window, the body, or the root element. A hotkey on any other element
 * fires only while focus is inside it.
 */
function listensPageWide(target: Target): boolean {
  if (isDocumentLevel(target)) return true
  const doc = target.ownerDocument
  return target === doc.body || target === doc.documentElement
}

/**
 * Whether a registration can fire now. Without a manager, scopes and
 * character-key suspension don't apply.
 */
function getRegistrationStatus(
  registration: HotkeyRegistration,
  manager: HotkeyManager | null,
): HotkeyRegistrationStatus {
  const { options } = registration
  if (!isEnabled(options)) return 'disabled'
  return manager &&
    (!manager.isScopeActive(options.scope) ||
      // A hotkey on an element fires only while it has focus, which WCAG
      // 2.1.4 already allows, so suspension leaves it alone.
      (manager.scopes.state.characterKeysSuspended &&
        listensPageWide(registration.target) &&
        isCharacterKeyShortcut(resolvedSteps(registration))))
    ? 'suspended'
    : 'active'
}

/**
 * Whether a registration's `enabled` option, or its getter, allows it to run.
 * A getter that throws counts as disabled and is reported like a callback
 * error, so it can't break other hotkeys or a registrations list.
 */
function isEnabled(options: HotkeyOptions): boolean {
  try {
    return resolveMaybeGetter(options.enabled ?? true) !== false
  } catch (error) {
    reportError(error)
    return false
  }
}

/** Reports an error uncaught, as separate listeners would, without stopping the caller. */
function reportError(error: unknown): void {
  queueMicrotask(() => {
    throw error
  })
}

/** Creates a public view from an internal registration, stripping the callback. */
export function toHotkeyRegistrationView(
  reg: HotkeyRegistration,
): HotkeyRegistrationView {
  const manager = managerRef.current
  const base = {
    id: reg.id,
    status: getRegistrationStatus(reg, manager),
    target: reg.target,
    triggerCount: reg.triggerCount,
    hasFired: reg.hasFired,
    platformHotkeys: reg.platformHotkeys,
    alternateOf: reg.alternateOf,
    trigger: (event?: KeyboardEvent) =>
      manager?.trigger(reg.id, event) ?? false,
  }
  if (reg.kind === 'chord') {
    return {
      ...base,
      kind: 'chord',
      hotkey: reg.hotkey,
      parsedChord: reg.parsedChord,
      options: reg.options,
    }
  }
  const length = reg.parsedSequence.length
  const inProgress = reg.currentIndex > 0 && reg.currentIndex < length
  return {
    ...base,
    kind: 'sequence',
    hotkey: reg.hotkey,
    parsedSequence: reg.parsedSequence,
    options: reg.options,
    matchedStepCount: inProgress ? reg.currentIndex : 0,
    partialMatchLastKeyTime: inProgress ? reg.lastKeyTime : 0,
  }
}

/**
 * A handle returned from HotkeyManager.register() that allows updating
 * the callback and options without re-registering the hotkey.
 *
 * @example
 * ```ts
 * const handle = manager.register('Mod+S', callback, options)
 *
 * // Update callback without re-registering (avoids stale closures)
 * handle.callback = newCallback
 *
 * // Update options without re-registering
 * handle.setOptions({ enabled: false })
 *
 * // Unregister when done
 * handle.unregister()
 * ```
 */
export interface HotkeyRegistrationHandle<
  TOptions extends HotkeyOptions = HotkeyChordOptions | HotkeySequenceOptions,
> {
  /**
   * The callback function. Can be set directly to update without re-registering.
   * This avoids stale closures when the callback references React state.
   */
  callback: HotkeyCallback
  /** Unique identifier for this registration */
  readonly id: string
  /** Check if this registration is still active (not unregistered) */
  readonly isActive: boolean
  /**
   * Update options (merged with existing options).
   * Useful for updating `enabled`, `preventDefault`, etc. without re-registering.
   * A hotkey object keeps the hotkeys it resolved to when it registered, so
   * a new `platform` is ignored for one. To move it to another platform,
   * unregister it and register again.
   * Changing `capture` moves the listener phase without clearing `requireReset`
   * state or sequence progress. A registration already processed for an event
   * cannot process it again in another phase.
   */
  setOptions: (options: Partial<TOptions>) => void
  /**
   * Runs the callback, as for a command palette entry. See
   * `HotkeyManager.trigger`.
   */
  trigger: (event?: KeyboardEvent) => boolean
  /** Unregister this hotkey */
  unregister: () => void
}

let registrationIdCounter = 0

/**
 * The string a chord registers as: strings as written, and objects in
 * normalized form, so `{ key: 'S', mod: true }` registers as `Mod+S`.
 */
function chordString(
  chord: RegisterableHotkeyChord,
  platform: HotkeyPlatform,
): HotkeyChord {
  return typeof chord === 'string' ? chord : normalizeHotkey(chord, platform)
}

/**
 * Generates a unique ID for hotkey registrations.
 */
function generateId(): string {
  return `hotkey_${++registrationIdCounter}`
}

/**
 * A key event for a registration's chord, or a sequence's last step, for
 * `trigger`. It names the physical code for physical bindings and the key
 * otherwise.
 */
function syntheticEvent(registration: HotkeyRegistration): KeyboardEvent {
  const parsed =
    registration.kind === 'chord'
      ? registration.parsedChord
      : registration.parsedSequence[registration.parsedSequence.length - 1]!
  return new KeyboardEvent(registration.options.eventType ?? 'keydown', {
    ...(parsed.code !== undefined
      ? { code: parsed.code }
      : { key: parsed.key }),
    ctrlKey: parsed.ctrl,
    shiftKey: parsed.shift,
    altKey: parsed.alt,
    metaKey: parsed.meta,
    bubbles: true,
    cancelable: true,
  })
}

/** A handle for a registration that listens for nothing. */
function inactiveHandle(callback: HotkeyCallback): HotkeyRegistrationHandle {
  let currentCallback = callback
  return {
    id: generateId(),
    unregister: () => {},
    get callback() {
      return currentCallback
    },
    set callback(newCallback: HotkeyCallback) {
      currentCallback = newCallback
    },
    setOptions: () => {},
    trigger: () => false,
    get isActive() {
      return false
    },
  }
}

/** One handle for a hotkey and its alternates. */
function joinHandles(
  handles: ReadonlyArray<HotkeyRegistrationHandle>,
): HotkeyRegistrationHandle {
  const first = handles[0]!
  return {
    get id() {
      return first.id
    },
    unregister: () => {
      for (const handle of handles) handle.unregister()
    },
    get callback() {
      return first.callback
    },
    set callback(newCallback: HotkeyCallback) {
      for (const handle of handles) handle.callback = newCallback
    },
    setOptions: (options) => {
      for (const handle of handles) handle.setOptions(options)
    },
    trigger: (event) => first.trigger(event),
    get isActive() {
      return handles.some((handle) => handle.isActive)
    },
  }
}

/** Defaults for a registration of the given kind. */
function registrationDefaults(
  kind: HotkeyRegistration['kind'],
): Partial<HotkeyCommonOptions> {
  return {
    ...defaultHotkeyOptions,
    ...(kind === 'sequence'
      ? { timeout: DEFAULT_SEQUENCE_TIMEOUT }
      : { requireReset: false }),
  }
}

/** Drops options that do not apply to a registration's kind. */
function optionsForKind(
  kind: HotkeyRegistration['kind'],
  options: Partial<HotkeyCommonOptions>,
): Partial<HotkeyCommonOptions> {
  if (kind === 'chord') {
    const { timeout: _timeout, ...rest } = options
    return rest
  }
  const { requireReset: _requireReset, ...rest } = options
  return rest
}

/**
 * Where a registration listens: its target, or for an element target that
 * runs after delegated handlers in the bubble phase, the node where handlers
 * delegated around it have already run. That is its document, unless the
 * element is in a closed shadow root, which hides it from listeners outside,
 * or in a tree outside any document, which events never leave.
 */
function listenerTarget({
  target,
  options,
}: Pick<HotkeyRegistration, 'target' | 'options'>): ListenerTarget {
  if (
    !options.afterDelegatedHandlers ||
    options.capture ||
    isDocumentLevel(target)
  ) {
    return target
  }
  return rootOf(target)
}

/** An element's document, or the closed shadow root that holds it. */
function rootOf(target: HTMLElement): ListenerTarget {
  let root = target.getRootNode() as ListenerTarget
  while ('host' in root && root.mode === 'open') {
    root = root.host.getRootNode() as ListenerTarget
  }
  return root
}

/** Whether a registration's shared listener moves after listeners added before it joins. */
function movesAfterDelegatedHandlers(options: HotkeyOptions): boolean {
  return !!options.afterDelegatedHandlers && !options.capture
}

/**
 * Whether a registration listens on its element's root, which changes when
 * the element moves to another document or shadow root.
 */
function followsRoot({
  target,
  options,
}: Pick<HotkeyRegistration, 'target' | 'options'>): boolean {
  return movesAfterDelegatedHandlers(options) && !isDocumentLevel(target)
}

/** Steps with Mod already resolved for the registration's platform. */
function resolvedSteps(
  registration: HotkeyRegistration,
): ReadonlyArray<ParsedHotkeyChord> {
  return registration.kind === 'chord'
    ? [registration.parsedChord]
    : registration.parsedSequence
}

/** Whether a registration skips keys that focused controls use, resolving `'auto'`. */
function ignoresInputs(registration: HotkeyRegistration): boolean {
  const { ignoreInputs = 'auto' } = registration.options
  return ignoreInputs === 'auto'
    ? getDefaultIgnoreInputs(resolvedSteps(registration)[0]!)
    : ignoreInputs
}

/** Whether the registration leaves the key to a focused control inside `target`. */
function ignoredInInput(
  registration: HotkeyRegistration,
  event: KeyboardEvent,
  target: Target,
): boolean {
  return ignoresInputs(registration) && shouldIgnoreInputEvent(event, target)
}

/**
 * Whether a registration has a hotkey, resolved for the registration's
 * platform. A hotkey with alternates matches by any of them.
 */
function sameHotkey(
  registration: HotkeyRegistration,
  hotkey: RegisterableHotkey,
): boolean {
  const { platform } = registration.options
  return resolveHotkeys(hotkey, platform).some((resolved) =>
    areHotkeysEqual(registration.hotkey, resolved, platform),
  )
}

/** The longest pause a sequence allows between two steps, in milliseconds. */
function sequenceTimeout(registration: HotkeySequenceRegistration): number {
  return registration.options.timeout ?? DEFAULT_SEQUENCE_TIMEOUT
}

function formatForMessage(hotkey: Hotkey): string {
  return isHotkeySequence(hotkey) ? hotkey.join(' ') : hotkey
}

/** Active hotkey scopes, published on `HotkeyManager.scopes`. */
export interface HotkeyScopesState {
  /**
   * Activated scopes, lowest precedence first. `'global'` is always active
   * and not listed.
   */
  active: ReadonlyArray<string>
  /** The exclusive scope that owns the keyboard, or `null` when none is active. */
  exclusive: string | null
  /**
   * Scopes the exclusive scope allows that are active, possibly including
   * `'global'`. Empty when no scope is exclusive.
   */
  allowed: ReadonlyArray<string>
  /**
   * Scopes that are active but cannot fire because another scope is
   * exclusive, possibly including `'global'`.
   */
  suspended: ReadonlyArray<string>
  /**
   * Whether character key shortcuts, such as `K` or `?`, are suspended
   * by `suspendCharacterKeys`. Hotkeys on an element other than the body or the
   * root element are not suspended.
   */
  characterKeysSuspended: boolean
}

/** Options for `HotkeyManager.activateScope`. */
export interface ActivateHotkeyScopeOptions {
  /**
   * Suspend every other scope, including `'global'`, until this activation is
   * released. Scopes nested in this one stay active. Pass `{ allow }` to keep
   * other scopes active too, such as `{ allow: ['global'] }`. An allowed scope
   * still has to be activated, except `'global'`.
   */
  exclusive?: boolean | { allow: ReadonlyArray<string> }
  /**
   * The scope this one is nested in. A nested scope takes precedence over its
   * ancestors even when it was activated first, as nested providers are when
   * their effects run child-first. Defaults to `'global'`.
   */
  parent?: string
}

interface ScopeActivation {
  scope: string
  parent: string
  /** Scopes allowed while exclusive, or `null` when not exclusive. */
  allow: ReadonlyArray<string> | null
  order: number
}

/**
 * Singleton manager for hotkey registrations, including sequences.
 *
 * This class provides a centralized way to register and manage keyboard
 * hotkeys. It shares one keydown and one keyup listener per target and
 * capture phase across registrations.
 *
 * Sequences (Vim-style hotkeys such as `['G', 'G']`) match when every step is
 * pressed within the timeout. Modifier-only events (Shift, Control, Alt, or
 * Meta alone) neither advance nor reset a sequence, so chained modifier chords
 * such as `['Shift+R', 'Shift+T']` work.
 *
 * @example
 * ```ts
 * const manager = HotkeyManager.getInstance()
 *
 * const save = manager.register('Mod+S', (event, context) => {
 *   console.log('Save triggered!')
 * })
 * const top = manager.register(['G', 'G'], () => scrollToTop(), { timeout: 500 })
 *
 * // Later, to unregister:
 * save.unregister()
 * top.unregister()
 * ```
 */
/** Mac shifted-symbol hotkeys already warned about, in development only. */
let warnedOnMac: Set<string> | undefined

export class HotkeyManager {
  /**
   * The TanStack Store containing all hotkey registrations, chords and sequences.
   * Use this to subscribe to registration changes or access current registrations.
   *
   * @example
   * ```ts
   * const manager = HotkeyManager.getInstance()
   *
   * // Subscribe to registration changes
   * const unsubscribe = manager.registrations.subscribe(() => {
   *   console.log('Registrations changed:', manager.registrations.state.size)
   * })
   *
   * // Access current registrations
   * for (const [id, reg] of manager.registrations.state) {
   *   console.log(reg.hotkey, reg.options.enabled)
   * }
   * ```
   */
  readonly registrations: Store<Map<string, HotkeyRegistration>> = createStore(
    new Map(),
  )
  /**
   * The app hotkeys store published by a framework provider, so tools such as
   * devtools can list declared hotkeys that are not registered.
   */
  readonly appHotkeys: Store<AppHotkeysStore | null> =
    createStore<AppHotkeysStore | null>(null)
  /** Active scopes. Subscribe to show which hotkeys are suspended. */
  readonly scopes: Store<HotkeyScopesState> = createStore<HotkeyScopesState>({
    active: [],
    exclusive: null,
    allowed: [],
    suspended: [],
    characterKeysSuspended: false,
  })
  /** The setting behind `setSuspendCharacterKeys`, for framework adapters and providers. */
  readonly characterKeySetting: HotkeySetting<boolean> =
    createSetting<boolean>(false)
  #platform: HotkeyPlatform
  #scopeActivations = new Set<ScopeActivation>()
  #scopeActivationCount = 0
  /** Active scopes, lowest precedence first, derived from activations. */
  #scopeOrder: Array<string> = []
  /** Scopes that can fire while a scope is exclusive, or `null` when none is. */
  #liveScopes: Set<string> | null = null
  #listeners = new TargetListeners(
    (...args) => this.#processTargetEvent(...args),
    (event) => {
      this.#keydown = event
      // A new press: every earlier key event has finished dispatching. An
      // auto-repeat continues the press, whose release a mark still covers.
      if (!event.repeat) {
        this.#liveDuring.clear()
        this.#scopeLiveDuring.clear()
      }
      // An `enabled` getter that turns true while this key is dispatching
      // went live during it, like `setOptions({ enabled: true })` would. A
      // keyup chord is left out: one enabled by its own keydown, to end a
      // mode, still gets that press's release.
      for (const registration of this.registrations.state.values()) {
        if (
          typeof registration.options.enabled === 'function' &&
          !(
            registration.kind === 'chord' &&
            registration.options.eventType === 'keyup'
          ) &&
          !isEnabled(registration.options)
        ) {
          this.#liveDuring.set(registration.id, event)
        }
      }
    },
  )
  /** The last keydown a window listener saw, which may still be dispatching. */
  #keydown: Event | undefined
  /**
   * The key event being dispatched when a registration went live, or when a
   * scope was activated, such as the Enter that opened a dialog. Those
   * registrations don't fire on that event. Cleared at the next keydown.
   */
  #liveDuring = new Map<string, Event>()
  #scopeLiveDuring = new Map<string, Event>()
  /** Where each registration listens, kept so cleanup finds a target that moved documents. */
  #listenerTargets = new Map<string, ListenerTarget>()
  /**
   * Capture listeners on element targets that listen on their root. An
   * element can move to another document or shadow root without registering
   * again, as when a portal moves into a Picture-in-Picture window. Focus and
   * key events reach it before its root, so its registrations move their
   * listener to the new root first.
   */
  #followers = new Map<Target, { ids: Set<string>; listener: EventListener }>()
  /** Events that continue a sequence in progress, decided before any listener runs. */
  #sequenceOwned = new WeakMap<KeyboardEvent, boolean>()
  /**
   * Keyup chords whose keydown matched. Releasing one of the chord's
   * modifiers fires them, because the key's own keyup may come after the
   * modifier's or, on macOS while Command is held, not at all. A press that
   * another key cancelled, or that `ignoreDefaultPrevented` skipped, has no
   * entry, so its release doesn't fire.
   */
  #pendingReleases = new Map<string, KeyboardEventMatch>()
  /** The keyup chords' presses each release ended, by registration id. */
  #endedPresses = new WeakMap<KeyboardEvent, Map<string, KeyboardEventMatch>>()
  /** Events this manager prevented, so its own prevention never skips a hotkey. */
  #prevented = new WeakSet<KeyboardEvent>()
  /** Physical keys whose keydown a sequence owned, so their repeats and keyup are owned too. */
  #sequenceOwnedKeys = new Set<string>()
  /** Timers that clear a sequence's progress once its timeout passes. */
  #sequenceResetTimers = new Map<string, ReturnType<typeof setTimeout>>()
  /** Invalid hotkeys already warned about, in development only. */
  #warnedInvalid: Set<string> | undefined

  private constructor() {
    this.#platform = detectPlatform()
    this.characterKeySetting.store.subscribe(() => this.#updateCharacterKeys())
    // The recorder consumes every key while recording, so no sequence in
    // progress can continue across a recording.
    onRecordingStart(() => {
      let changed = false
      for (const registration of this.registrations.state.values()) {
        if (registration.kind === 'sequence' && registration.currentIndex > 0) {
          this.#endAttempt(registration)
          changed = true
        }
      }
      if (changed) this.#notify()
    })
  }

  /**
   * Gets the singleton instance of HotkeyManager.
   */
  static getInstance(): HotkeyManager {
    return (managerRef.current ??= new HotkeyManager())
  }

  /**
   * Resets the singleton instance. Useful for testing.
   */
  static resetInstance(): void {
    managerRef.current?.destroy()
    managerRef.current = null
  }

  /**
   * Activates a scope until the returned function is called. Activations are
   * counted, so a scope stays active until every activation is released.
   * Framework providers call this while mounted.
   *
   * When active scopes share a hotkey, a nested scope takes precedence over
   * its ancestors, and otherwise the most recently activated scope wins. The
   * same order picks the exclusive scope when several are active, and only
   * that scope's `allow` list applies.
   *
   * @example
   * ```ts
   * const release = manager.activateScope('dialog', { exclusive: true })
   * // Only hotkeys with scope 'dialog', or scopes nested in it, fire now.
   * release()
   *
   * manager.activateScope('dialog', { exclusive: { allow: ['global'] } })
   * // Hotkeys with scope 'global' fire too.
   * ```
   */
  activateScope(
    scope: string,
    options: ActivateHotkeyScopeOptions = {},
  ): () => void {
    if (scope === GLOBAL_SCOPE) return () => {}
    // The press that opened the scope's dialog doesn't fire its hotkeys.
    const event = this.#currentEvent()
    if (event) this.#scopeLiveDuring.set(scope, event)
    const { exclusive } = options
    const allow = exclusive ? (exclusive === true ? [] : exclusive.allow) : null
    // Dev-only guard: see `canWarn`
    if (
      canWarn &&
      process.env.NODE_ENV !== 'production' &&
      allow &&
      [...this.#scopeActivations].some(
        (other) => other.allow && other.scope === scope,
      )
    ) {
      console.warn(`[hotkeys] Exclusive scope '${scope}' is already active`)
    }
    const activation: ScopeActivation = {
      scope,
      parent: options.parent ?? GLOBAL_SCOPE,
      allow,
      order: ++this.#scopeActivationCount,
    }
    this.#scopeActivations.add(activation)
    this.#updateScopes()
    return () => {
      if (this.#scopeActivations.delete(activation)) this.#updateScopes()
    }
  }

  /**
   * Whether hotkeys in a scope can fire: the scope is `'global'` or
   * activated, and either no scope is exclusive or this scope is the
   * exclusive one, nested in it, or allowed by it.
   */
  isScopeActive(scope: string = GLOBAL_SCOPE): boolean {
    if (this.#liveScopes) return this.#liveScopes.has(scope)
    return scope === GLOBAL_SCOPE || this.#scopeOrder.includes(scope)
  }

  /**
   * Suspends or resumes document-level character key shortcuts, so apps can
   * let users turn off single-key shortcuts for WCAG 2.1.4 (Character Key
   * Shortcuts). A character key shortcut is a hotkey whose every step types a
   * character, alone or with `Shift`, such as `K`, `?`, `Shift+K`, `Space`, or
   * `['G', 'H']`. Hotkeys with `Control`, `Alt`, or `Meta`, non-character keys
   * such as `Escape` or `F1`, and hotkeys targeted at an element other than
   * the body or the root element keep working. Enabled hotkeys that are
   * suspended report the status `'suspended'`.
   *
   * Pass a boolean, or a function that returns the next value from the current
   * one. The last write wins, including writes from a provider's
   * `suspendCharacterKeys`. Read the current value from
   * `scopes.state.characterKeysSuspended`.
   *
   * @example
   * ```ts
   * manager.setSuspendCharacterKeys(true)
   * // `K` and `['G', 'H']` don't fire; `Mod+K` and `Escape` do.
   * manager.setSuspendCharacterKeys(false)
   * ```
   */
  setSuspendCharacterKeys(
    suspended: boolean | ((current: boolean) => boolean),
  ): void {
    this.characterKeySetting.set(suspended)
  }

  /** Applies a change to character key suspension. */
  #updateCharacterKeys(): void {
    const suspended = [...this.registrations.state.values()].filter(
      (registration) => !this.#isLive(registration),
    )
    this.#updateScopes()
    // Like opening a scope, the press that resumes character keys doesn't
    // fire them. A keyup chord still gets the release of its own press.
    for (const registration of suspended) {
      if (
        this.#isLive(registration) &&
        !(
          registration.kind === 'chord' &&
          registration.options.eventType === 'keyup'
        )
      ) {
        this.#markLive(registration.id)
      }
    }
  }

  /** Higher for scopes with higher precedence; `'global'` is 0. */
  #scopeRank(scope: string = GLOBAL_SCOPE): number {
    return this.#scopeOrder.indexOf(scope) + 1
  }

  /** Recomputes scope precedence and publishes it. */
  #updateScopes(): void {
    const parents = new Map<string, string>()
    const latest = new Map<string, number>()
    for (const activation of this.#scopeActivations) {
      // A provider nested in one with the same scope keeps the outer parent.
      if (activation.parent !== activation.scope) {
        parents.set(activation.scope, activation.parent)
      }
      latest.set(
        activation.scope,
        Math.max(latest.get(activation.scope) ?? 0, activation.order),
      )
    }
    const depth = (scope: string): number => {
      let result = 0
      const seen = new Set<string>()
      for (
        let current = parents.get(scope);
        current !== undefined && !seen.has(current);
        current = parents.get(current)
      ) {
        seen.add(current)
        result++
      }
      return result
    }
    // A scope counts as no newer than its descendants, so a nested scope
    // outranks its ancestors even when its effect ran first. Scopes in
    // separate branches keep their activation order.
    const since = new Map<string, number>()
    for (const [scope, order] of latest) {
      const seen = new Set<string>()
      for (
        let current: string | undefined = scope;
        current !== undefined && !seen.has(current);
        current = parents.get(current)
      ) {
        seen.add(current)
        const own = latest.get(current)
        if (own !== undefined) {
          since.set(current, Math.min(since.get(current) ?? own, order))
        }
      }
    }
    const compare = (a: string, b: string) =>
      since.get(a)! - since.get(b)! ||
      depth(a) - depth(b) ||
      latest.get(a)! - latest.get(b)!
    this.#scopeOrder = [...latest.keys()].sort(compare)
    const exclusive = [...this.#scopeActivations]
      .filter((activation) => activation.allow)
      .sort((a, b) => compare(a.scope, b.scope) || a.order - b.order)
      .pop()
    const activated = [GLOBAL_SCOPE, ...this.#scopeOrder]
    let allowed: Array<string> = []
    this.#liveScopes = null
    if (exclusive?.allow) {
      const { allow } = exclusive
      const isNested = (scope: string) => {
        const seen = new Set<string>()
        for (
          let current: string | undefined = scope;
          current !== undefined && !seen.has(current);
          current = parents.get(current)
        ) {
          if (current === exclusive.scope) return true
          seen.add(current)
        }
        return false
      }
      allowed = activated.filter(
        (scope) => !isNested(scope) && allow.includes(scope),
      )
      this.#liveScopes = new Set([...activated.filter(isNested), ...allowed])
    }
    const live = this.#liveScopes
    this.scopes.setState(() => ({
      active: this.#scopeOrder,
      exclusive: exclusive?.scope ?? null,
      allowed,
      suspended: live ? activated.filter((scope) => !live.has(scope)) : [],
      characterKeysSuspended: this.characterKeySetting.store.state,
    }))
    // Registration subscribers, such as cheat sheets, show suspended hotkeys.
    this.#notify()
  }

  /** Whether a registration can fire now: enabled, in an active scope. */
  #isLive(registration: HotkeyRegistration): boolean {
    return getRegistrationStatus(registration, this) === 'active'
  }

  /**
   * Whether a hotkey that can fire would handle this key on any listener the
   * event reaches, including other targets and phases. A sequence counts when
   * the key matches its next step or its first step.
   */
  #handledByLiveHotkey(
    event: KeyboardEvent,
    eventType: HotkeyEventType,
  ): boolean {
    // The composed path includes targets inside open shadow roots, which
    // `event.target` hides from listeners outside them.
    const path = event.composedPath()
    return [...this.registrations.state.values()].some(
      (registration) =>
        this.#isLive(registration) &&
        registration.options.eventType === eventType &&
        !this.#skips(registration, event) &&
        path.includes(registration.target) &&
        !ignoredInInput(registration, event, registration.target) &&
        (registration.kind === 'chord'
          ? [registration.parsedChord]
          : [
              registration.parsedSequence[registration.currentIndex]!,
              registration.parsedSequence[0]!,
            ]
        ).some(
          (step) =>
            matchKeyboardEvent(event, step, registration.options.platform)
              .matched,
        ),
    )
  }

  /** Notifies subscribers after in-place updates such as counts and sequence progress. */
  #notify(): void {
    this.registrations.setState((prev) => new Map(prev))
  }

  /**
   * Registers a hotkey handler and returns a handle for updating the registration.
   *
   * Pass a chord (`'Mod+S'` or a RawHotkeyChord object) or a sequence (`['G', 'G']`).
   * A one-step sequence registers as its chord. Chords accept `requireReset`;
   * sequences accept `timeout`.
   *
   * The returned handle allows updating the callback and options without
   * re-registering, which is useful for avoiding stale closures in React.
   *
   * @param hotkey - A chord string, RawHotkeyChord object, sequence, or hotkey
   *   object with a `default`, platforms, and `alternates`
   * @param callback - The function to call when the hotkey is pressed
   * @param options - Options for the hotkey behavior
   * @returns A handle for managing the registration
   *
   * @example
   * ```ts
   * const handle = manager.register('Mod+S', callback)
   *
   * // Update callback without re-registering (avoids stale closures)
   * handle.callback = newCallback
   *
   * // Update options
   * handle.setOptions({ enabled: false })
   *
   * // Unregister when done
   * handle.unregister()
   * ```
   */
  register<const T extends RegisterableHotkey>(
    // In a wrapper whose hotkey is a type parameter, any hotkey with the
    // options every kind shares. See `IfTypeParameter`.
    hotkey: IfTypeParameter<T, RegisterableHotkey, KnownHotkey<T>>,
    callback: HotkeyCallback<
      IfTypeParameter<T, HotkeyCallbackContext, HotkeyCallbackContextFor<T>>
    >,
    options?: IfTypeParameter<T, HotkeyOptions, HotkeyOptionsFor<T>>,
  ): HotkeyRegistrationHandle<
    IfTypeParameter<T, HotkeyOptions, HotkeyOptionsFor<T>>
  >
  register(
    input: RegisterableHotkey,
    callback: HotkeyCallback,
    options: HotkeyCommonOptions = {},
  ): HotkeyRegistrationHandle {
    const platform = options.platform ?? this.#platform
    const source = isPlatformHotkeys(input)
      ? (input as PlatformHotkeys)
      : undefined
    // A hotkey per platform registers its entry for this platform. Each
    // alternate is a registration of its own, behind one handle.
    const hotkeys = source?.alternates
      ? resolveHotkeys(input, platform)
      : [resolvePlatformHotkey(input, platform)]
    const handles: Array<HotkeyRegistrationHandle> = []
    try {
      for (const hotkey of hotkeys) {
        // The first hotkey that registers stands for the group: the handle
        // reads its id, and the others name it in `alternateOf`.
        const handle = this.#registerOne(
          hotkey,
          source,
          handles[0]?.id,
          callback,
          options,
        )
        if (handle.isActive) handles.push(handle)
      }
    } catch (error) {
      // `conflictBehavior: 'error'` threw part way through.
      for (const handle of handles) handle.unregister()
      throw error
    }
    return handles.length > 1
      ? joinHandles(handles)
      : (handles[0] ?? inactiveHandle(callback))
  }

  /** Registers one chord or sequence. */
  #registerOne(
    resolved: RegisterableChordOrSequence | null,
    source: PlatformHotkeys | undefined,
    alternateOf: string | undefined,
    callback: HotkeyCallback,
    options: HotkeyCommonOptions,
  ): HotkeyRegistrationHandle {
    const platform = options.platform ?? this.#platform
    const hotkey = resolved && simplifyHotkey(resolved)
    // Nothing to listen for: no hotkey, an empty sequence, a `null` target
    // (such as a selector that found nothing), or no DOM during server
    // rendering. The handle stays inactive.
    if (
      hotkey === null ||
      (isHotkeySequence(hotkey) && hotkey.length === 0) ||
      options.target === null ||
      (typeof document === 'undefined' && !options.target)
    ) {
      return inactiveHandle(callback)
    }

    const id = generateId()
    // Resolve target: default to document if not provided
    // Note: SSR case without explicit target is handled above
    const target = options.target ?? document

    const sequence = isHotkeySequence(hotkey)
    const kind = sequence ? 'sequence' : 'chord'
    // `undefined` means "not set", so it keeps the default.
    const resolvedOptions = {
      ...registrationDefaults(kind),
      ...optionsForKind(kind, definedOptions(options)),
      platform,
    }
    const common = {
      id,
      callback,
      options: resolvedOptions,
      target,
      triggerCount: 0,
      hasFired: false,
      platformHotkeys: source,
      ...(alternateOf && { alternateOf }),
    }
    let registration: HotkeyRegistration
    if (sequence) {
      const parsedSequence = parseHotkey(hotkey, platform)
      registration = {
        ...common,
        kind: 'sequence',
        hotkey: hotkey.map((step) => chordString(step, platform)),
        parsedSequence,
        currentIndex: 0,
        lastKeyTime: 0,
      }
    } else {
      const parsedChord = parseHotkey(hotkey, platform)
      registration = {
        ...common,
        kind: 'chord',
        hotkey: chordString(hotkey, platform),
        parsedChord,
      }
    }

    const steps = resolvedSteps(registration)
    // A step without a usable key registers nothing: an empty key would match
    // key-less events, such as autofill's, and modifier-only steps and unknown
    // modifiers aren't supported.
    if (!steps.every(chordHasKey)) {
      // Dev-only guard: see `canWarn`. An empty string means "no hotkey".
      // Adapters register again when a component remounts or its target
      // changes, so each hotkey warns once.
      if (
        canWarn &&
        process.env.NODE_ENV !== 'production' &&
        (hotkey as unknown) !== ''
      ) {
        const text = JSON.stringify(hotkey)
        if (!(this.#warnedInvalid ??= new Set()).has(text)) {
          this.#warnedInvalid.add(text)
          console.warn(`[hotkeys] Invalid hotkey ${text} was not registered`)
        }
      }
      return inactiveHandle(callback)
    }

    // Dev-only guard: see `canWarn`
    if (canWarn && process.env.NODE_ENV !== 'production') {
      for (const { key, meta, alt } of steps) {
        if (key !== undefined && !isKeyNameShape(key)) {
          console.warn(
            `[hotkeys] Unknown key '${key}' in '${formatForMessage(registration.hotkey)}' (names are case-sensitive)`,
          )
        }
        // macOS reports the unshifted character with Command held, so
        // Cmd+Shift+1 arrives as `1` and a `Mod+!` binding never sees `!`.
        // The matcher maps the other US shifted symbols back, but not the
        // digit row (AZERTY types digits with Shift), `<` or `>`
        const index = key ? '!@#$%^&*()<>'.indexOf(key) : -1
        const text = formatForMessage(registration.hotkey)
        if (
          platform === 'mac' &&
          meta &&
          !alt &&
          index >= 0 &&
          !(warnedOnMac ??= new Set()).has(text)
        ) {
          warnedOnMac.add(text)
          const usKey = '1234567890,.'[index]
          // Shift can't go with a symbol, so `,` and `.` are named by position
          const withShift =
            index < 10 ? 'that key' : index === 10 ? '[Comma]' : '[Period]'
          console.warn(
            `[hotkeys] '${text}' does not fire on a US Mac keyboard, where Command+Shift+${usKey} reports '${usKey}'. Register it with Shift and ${withShift} too.`,
          )
        }
      }
    }

    // Check for existing registrations with the same hotkey and target
    const conflicting = this.#findConflictingRegistration(registration)
    if (conflicting) {
      handleConflict(
        formatForMessage(registration.hotkey),
        options.conflictBehavior ?? 'warn',
      )
    }

    // Listen first, so a target that can't listen leaves no registration.
    const listenOn = listenerTarget(registration)
    this.#listeners.add(
      listenOn,
      !!registration.options.capture,
      id,
      movesAfterDelegatedHandlers(registration.options),
    )
    this.#listenerTargets.set(id, listenOn)
    if (followsRoot(registration)) this.#follow(registration.target, id)
    this.#markLive(id)

    this.registrations.setState((prev) => new Map(prev).set(id, registration))

    const manager = this
    return {
      get id() {
        return id
      },
      unregister: () => {
        manager.#unregister(id)
      },
      trigger: (event) => manager.trigger(id, event),
      get callback() {
        return manager.registrations.state.get(id)?.callback ?? callback
      },
      set callback(newCallback: HotkeyCallback) {
        const reg = manager.registrations.state.get(id)
        if (reg) {
          reg.callback = newCallback
        }
      },
      setOptions: (newOptions) => {
        manager.registrations.setState((prev) => {
          const reg = prev.get(id)
          if (!reg) return prev
          // `undefined` resets an option to its default, or removes it when
          // it has none.
          const defaults: Record<string, unknown> = {
            ...registrationDefaults(reg.kind),
            platform: reg.options.platform,
          }
          const options: Record<string, unknown> = { ...reg.options }
          const entries: Array<[string, unknown]> = Object.entries(
            optionsForKind(reg.kind, newOptions),
          )
          for (const [key, value] of entries) {
            // A hotkey object stays on the platform that chose its hotkeys.
            if (key === 'platform' && reg.platformHotkeys) continue
            if (value !== undefined) options[key] = value
            else if (key in defaults) options[key] = defaults[key]
            else delete options[key]
          }
          if (optionsEqual(reg.options, options)) {
            // Keep the newest callbacks and elements in `meta` without
            // publishing them. Write into the same options object, which
            // registration views already hold. Equal options both have or
            // both lack a `meta` key, so a lacking one stays absent.
            if ('meta' in options) {
              reg.options.meta = options.meta as HotkeyMeta | undefined
            }
            // Likewise the newest `enabled` getter, read when needed. A new
            // getter with a different result is a change to publish.
            if (typeof options.enabled === 'function') {
              const changed = isEnabled(reg.options) !== isEnabled(options)
              reg.options.enabled = options.enabled as () => boolean
              if (changed) return new Map(prev)
            }
            return prev
          }
          const capture = !!reg.options.capture
          const from = manager.#listenerTargets.get(id) ?? reg.target
          const to = listenerTarget({ target: reg.target, options })
          if (capture !== !!options.capture || from !== to) {
            manager.#listeners.remove(from, capture, id)
            manager.#listeners.add(
              to,
              !!options.capture,
              id,
              movesAfterDelegatedHandlers(options),
            )
            manager.#listenerTargets.set(id, to)
          } else if (
            movesAfterDelegatedHandlers(options) &&
            !movesAfterDelegatedHandlers(reg.options)
          ) {
            manager.#listeners.add(to, capture, id, true)
          }
          const follows = followsRoot({ target: reg.target, options })
          if (follows !== followsRoot(reg)) {
            if (follows) manager.#follow(reg.target, id)
            else manager.#unfollow(reg.target, id)
          }
          // Enabled, or moved into an active scope. A keyup chord enabled by
          // its own keydown, to end a mode, still gets that press's release.
          if (
            getRegistrationStatus(reg, manager) !== 'active' &&
            getRegistrationStatus({ ...reg, options }, manager) === 'active' &&
            !(reg.kind === 'chord' && options.eventType === 'keyup')
          ) {
            manager.#markLive(id)
          }
          return new Map(prev).set(id, { ...reg, options })
        })
      },
      get isActive() {
        return manager.registrations.state.has(id)
      },
    }
  }

  /**
   * Unregisters a hotkey by its registration ID.
   */
  #unregister(id: string): void {
    const registration = this.registrations.state.get(id)
    if (!registration) {
      return
    }

    // Before subscribers run, since one may dispatch a key event
    this.#pendingReleases.delete(id)
    this.#liveDuring.delete(id)
    // Remove registration
    this.registrations.setState((prev) => {
      const next = new Map(prev)
      next.delete(id)
      return next
    })

    this.#listeners.remove(
      this.#listenerTargets.get(id) ?? registration.target,
      !!registration.options.capture,
      id,
    )
    this.#listenerTargets.delete(id)
    this.#unfollow(registration.target, id)
    this.#clearSequenceReset(id)
  }

  /** Moves a registration's listener to its element's root when it changes. */
  #follow(target: Target, id: string): void {
    let follower = this.#followers.get(target)
    if (!follower) {
      const ids = new Set<string>()
      const listener: EventListener = () => {
        // Every registration here listens on the same root.
        const to = rootOf(target as HTMLElement)
        for (const followerId of ids) {
          const from = this.#listenerTargets.get(followerId)
          if (!from || to === from) continue
          // A listener added to the root during dispatch still runs when the
          // event gets there, after the handlers delegated there.
          this.#listeners.remove(from, false, followerId)
          this.#listeners.add(to, false, followerId, true)
          this.#listenerTargets.set(followerId, to)
        }
        // A closed shadow root stays the root when its host moves windows.
        this.#listeners.recount(to)
      }
      for (const type of FOLLOW_EVENTS) listen(target, type, listener, true)
      follower = { ids, listener }
      this.#followers.set(target, follower)
    }
    follower.ids.add(id)
  }

  #unfollow(target: Target, id: string): void {
    const follower = this.#followers.get(target)
    if (!follower?.ids.delete(id) || follower.ids.size) return
    for (const type of FOLLOW_EVENTS) {
      target.removeEventListener(type, follower.listener, true)
    }
    this.#followers.delete(target)
  }

  /**
   * Clears a sequence's progress, and notifies subscribers, once its timeout
   * passes without another step. Key presses check the timeout too, so this
   * only keeps views such as `matchedStepCount` current.
   */
  #scheduleSequenceReset(id: string, delay: number): void {
    this.#clearSequenceReset(id)
    // Browsers run a longer delay at once, `Infinity` included.
    if (delay > 0x7fffffff) return
    this.#sequenceResetTimers.set(
      id,
      setTimeout(() => {
        this.#sequenceResetTimers.delete(id)
        const registration = this.registrations.state.get(id)
        if (
          registration?.kind !== 'sequence' ||
          registration.currentIndex === 0
        ) {
          return
        }
        const remaining =
          registration.lastKeyTime + sequenceTimeout(registration) - Date.now()
        if (remaining >= 0) {
          this.#scheduleSequenceReset(id, remaining + 1)
          return
        }
        registration.currentIndex = 0
        registration.lastKeyTime = 0
        this.#notify()
      }, delay),
    )
  }

  /** Ends a sequence's attempt in progress and its reset timer. */
  #endAttempt(registration: HotkeySequenceRegistration): void {
    registration.currentIndex = 0
    registration.lastKeyTime = 0
    this.#clearSequenceReset(registration.id)
  }

  #clearSequenceReset(id: string): void {
    const timer = this.#sequenceResetTimers.get(id)
    if (timer === undefined) return
    clearTimeout(timer)
    this.#sequenceResetTimers.delete(id)
  }

  /** The sequences among `ids` that listen in the phase, in registration order. */
  #sequencesIn(
    ids: Iterable<string>,
    capture: boolean,
  ): Array<HotkeySequenceRegistration> {
    const result: Array<HotkeySequenceRegistration> = []
    for (const id of ids) {
      const registration = this.registrations.state.get(id)
      if (
        registration?.kind === 'sequence' &&
        !!registration.options.capture === capture
      ) {
        result.push(registration)
      }
    }
    return result
  }

  /** The live registration, unless it was removed or moved to another phase. */
  #currentIn<T extends HotkeyRegistration>(
    registration: T,
    capture: boolean,
  ): T | undefined {
    const current = this.registrations.state.get(registration.id)
    return current && !!current.options.capture === capture
      ? (current as T)
      : undefined
  }

  /**
   * Processes keyboard events for a specific target and event type.
   * A key that continues a sequence in progress belongs to that sequence, so
   * chords and other sequences' first steps skip it. Otherwise chords and
   * first steps of sequences may both fire.
   */
  #processTargetEvent(
    event: KeyboardEvent,
    target: ListenerTarget,
    eventType: HotkeyEventType,
    capture: boolean,
    ids: Set<string>,
    first: boolean,
  ): void {
    // Decide before the first listener runs: an element's chord can run
    // before the document's sequence advances.
    if (first) {
      this.#sequenceOwned.set(event, this.#isOwnedBySequence(event, eventType))
      this.#endPresses(event, eventType)
    }
    // One round is enough when every registration here listens on its own
    // target: always in the capture phase, and in the bubble phase while no
    // registration follows its element's root. An event that arrives stopped
    // takes the rounds below, which leave some registrations out.
    if (capture || (!this.#followers.size && !event.cancelBubble)) {
      this.#processRound(event, target as Target, eventType, capture, ids)
      return
    }
    // Element targets that run after delegated handlers listen here, usually
    // on their document. Run them as if the event reached each target: inner
    // targets first, each as its own round, then this target's own.
    const rounds = new Map<ListenerTarget, Set<string>>()
    for (const id of ids) {
      const registration = this.registrations.state.get(id)
      if (!registration) continue
      const round = rounds.get(registration.target) ?? new Set()
      rounds.set(registration.target, round.add(id))
    }
    const path =
      rounds.size > 1 || !rounds.has(target) ? event.composedPath() : []
    const order = [...rounds.keys()]
      .filter((other) => other === target || path.includes(other))
      .sort((a, b) =>
        a === target
          ? 1
          : b === target
            ? -1
            : path.indexOf(a) - path.indexOf(b),
      )
    // Registrations that run after delegated handlers skip an event that a
    // listener before them stopped. Others skip only a stop by an inner round.
    const arrivedStopped = event.cancelBubble
    for (const roundTarget of order) {
      const round = new Set<string>()
      for (const id of rounds.get(roundTarget)!) {
        const delegated =
          this.registrations.state.get(id)?.options.afterDelegatedHandlers
        if (!event.cancelBubble || (!delegated && arrivedStopped)) round.add(id)
      }
      // Rounds are keyed by registration targets.
      this.#processRound(
        event,
        roundTarget as Target,
        eventType,
        capture,
        round,
      )
    }
  }

  #processRound(
    event: KeyboardEvent,
    target: Target,
    eventType: HotkeyEventType,
    capture: boolean,
    ids: Set<string>,
  ): void {
    const { state } = this.registrations
    const chords: Array<HotkeyChordRegistration> = []
    // Every other id: the sequences, and registrations that a callback moved
    // to the other phase and may move back.
    const rest: Array<string> = []
    for (const id of ids) {
      const registration = state.get(id)
      if (
        registration?.kind === 'chord' &&
        !!registration.options.capture === capture
      ) {
        chords.push(registration)
      } else {
        rest.push(id)
      }
    }
    this.#processChords(event, target, eventType, capture, chords)
    // Look up the sequences after the chords ran: a callback may have
    // unregistered or moved one.
    this.#processSequences(
      event,
      target,
      eventType,
      capture,
      this.#sequencesIn(rest, capture),
    )
  }

  #processChords(
    event: KeyboardEvent,
    target: Target,
    eventType: HotkeyEventType,
    capture: boolean,
    registrations: Array<HotkeyChordRegistration>,
  ): void {
    // Releases clear latches even when focus or enabled state now prevents callbacks.
    if (eventType === 'keyup') {
      let cleared = false
      for (const registration of registrations) {
        if (
          registration.hasFired &&
          this.#shouldResetRegistration(registration, event)
        ) {
          registration.hasFired = false
          registration.activeMatch = undefined
          cleared = true
        }
      }
      // Firing notifies, so subscribers such as devtools see the latch set.
      // Notify on release too, so they see it cleared.
      if (cleared) this.#notify()
    }
    if (isRecordingEvent(event) || this.#sequenceOwned.get(event)) return

    // The chords that matched, in registration order.
    const matches: Array<[HotkeyChordRegistration, KeyboardEventMatch]> = []
    // A chord that can't fire but has `preventDefault: 'always'` matched.
    let reserved = false
    const reads: KeyboardEventReads = {}
    const ended = this.#endedPresses.get(event)

    for (const registration of registrations) {
      const { parsedChord, id } = registration
      const {
        eventType: firesOn,
        preventDefault,
        platform,
      } = registration.options
      // A keyup chord also sees its keydown, to prevent it and await the release.
      const press = eventType === 'keydown' && firesOn === 'keyup'
      // The first chord to ask reads the focused element for the whole key
      // press, so this stays ahead of the key comparison: a callback or
      // another listener may move focus before a later chord asks.
      if (
        (firesOn !== eventType && !press) ||
        ignoredInInput(registration, event, target)
      ) {
        continue
      }
      // The press this release ended, even while the hotkey can't fire. A
      // keyup chord fires only for the release of a press it matched.
      const released = ended?.get(id)
      if (eventType === 'keyup' && !released) continue
      let result = matchKeyboardEvent(event, parsedChord, platform, reads)
      // Most chords are for another key, so compare keys before reading the
      // registration's state.
      if (!result.matched && !released) continue
      const live = this.#isLive(registration)
      const skipped = this.#skips(registration, event)
      if (press) {
        // Only a press that matched gets here: a keydown ends no press.
        if (skipped) {
          this.#pendingReleases.delete(id)
        } else {
          if (live && preventDefault) {
            this.#prevent(event)
          } else if (!live && preventDefault === 'always') {
            // Like any reserved key, prevented only if no live hotkey handles it
            reserved = true
          }
          // Recorded even while the hotkey can't fire, so a callback that
          // enables it during this press, such as to end a mode, still
          // gets the release. An auto-repeat continues a press and can't
          // restart one that another key cancelled.
          if (!event.repeat) this.#pendingReleases.set(id, result)
        }
        continue
      }
      // A release that another listener handled ends the press too.
      if ((!live && preventDefault !== 'always') || skipped) continue
      if (!live) {
        reserved = true
        continue
      }
      // A release can report another character than its press did, so the
      // press it ended stands in for it.
      if (released && !result.matched) result = released
      matches.push([registration, result])
    }

    // A hotkey that fires, on any listener, decides what happens to the event.
    if (
      reserved &&
      !matches.length &&
      !this.#handledByLiveHotkey(event, eventType)
    ) {
      this.#prevent(event)
    }

    // The most recently activated scope with a match handles the key, on any
    // layout. Within it, exact matches outrank compatibility fallbacks.
    let bestRank = -1
    let bestScore = 0
    for (const [registration, { score }] of matches) {
      const rank = this.#scopeRank(registration.options.scope)
      if (rank > bestRank || (rank === bestRank && score > bestScore)) {
        bestRank = rank
        bestScore = score
      }
    }

    // Then a physical binding is the more specific one: Numpad Enter fires
    // `[NumpadEnter]` and not `Enter` too.
    const best = matches.filter(
      ([registration, { score }]) =>
        score === bestScore &&
        this.#scopeRank(registration.options.scope) === bestRank,
    )
    const physical = best.some(([{ parsedChord }]) => parsedChord.code)

    for (const [snapshot, match] of best) {
      if (physical && !snapshot.parsedChord.code) continue
      // An earlier callback may have released this registration's scope.
      if (this.#scopeRank(snapshot.options.scope) !== bestRank) continue
      // An earlier callback may have unregistered or moved this registration.
      const registration = this.#currentIn(snapshot, capture)
      // Or disabled it, or suspended its scope with an exclusive one.
      if (!registration || !this.#isLive(registration)) continue

      // Always apply preventDefault/stopPropagation if the hotkey matches,
      // even when requireReset is active and has already fired
      this.#consume(registration, event)
      if (eventType === 'keyup') {
        this.#fire(registration, event)
        continue
      }

      // requireReset skips auto-repeats until release. A keydown that isn't a
      // repeat is a new press, even when the last release was never seen,
      // such as the key's keyup that macOS drops while Command is held.
      if (
        !registration.options.requireReset ||
        !registration.hasFired ||
        !event.repeat
      ) {
        // Set the latch before callbacks can update options and copy this registration.
        if (registration.options.requireReset) {
          registration.hasFired = true
          registration.activeMatch = match.identity
        }
        this.#fire(registration, event)
      }
    }
  }

  /**
   * Whether the event continues or completes a sequence in progress whose
   * target the event reaches. The repeats and keyup of a keydown that a
   * sequence owns belong to the sequence too.
   */
  #isOwnedBySequence(
    event: KeyboardEvent,
    eventType: HotkeyEventType,
  ): boolean {
    const key = event.code || normalizeKeyName(event.key)
    if (eventType === 'keyup') {
      // Evaluate both: the keyup also clears the owned key
      const ownedKeydown = this.#sequenceOwnedKeys.delete(key)
      return this.#continuesSequence(event, eventType) || ownedKeydown
    }
    if (event.repeat) return this.#sequenceOwnedKeys.has(key)

    const owned = this.#continuesSequence(event, eventType)
    if (owned) this.#sequenceOwnedKeys.add(key)
    else this.#sequenceOwnedKeys.delete(key)
    return owned
  }

  #continuesSequence(
    event: KeyboardEvent,
    eventType: HotkeyEventType,
  ): boolean {
    if (isRecordingEvent(event) || !isSequenceStep(event)) return false
    const path = event.composedPath()
    const now = Date.now()
    for (const registration of this.registrations.state.values()) {
      if (
        registration.kind !== 'sequence' ||
        registration.currentIndex === 0 ||
        !this.#isLive(registration) ||
        registration.options.eventType !== eventType ||
        this.#skips(registration, event) ||
        now - registration.lastKeyTime > sequenceTimeout(registration)
      ) {
        continue
      }
      const target = registration.target
      // A window or document target is reached through its document
      const reached = path.includes(
        isDocumentLevel(target) ? getTargetDocument(target) : target,
      )
      if (
        reached &&
        !ignoredInInput(registration, event, target) &&
        matchKeyboardEvent(
          event,
          registration.parsedSequence[registration.currentIndex]!,
          registration.options.platform,
        ).matched
      ) {
        return true
      }
    }
    return false
  }

  #processSequences(
    event: KeyboardEvent,
    target: Target,
    eventType: HotkeyEventType,
    capture: boolean,
    registrations: Array<HotkeySequenceRegistration>,
  ): void {
    if (registrations.length === 0) return

    if (isRecordingEvent(event)) {
      let changed = false
      for (const registration of registrations) {
        if (registration.currentIndex > 0) {
          this.#endAttempt(registration)
          changed = true
        }
      }
      if (changed) this.#notify()
      return
    }
    // Pressing Shift before Shift+C, for example, does not reset the sequence.
    if (!isSequenceStep(event)) return

    const now = Date.now()
    let changed = false
    const reads: KeyboardEventReads = {}
    // Score eligible next steps (or restarts) before advancing any sequence.
    // Scores compete within a scope: the scope decides at completion.
    const candidates = new Map<
      string,
      { score: number; nextIndex: number; rank: number }
    >()
    const bestScores = new Map<number, number>()
    let bestScore = 0

    for (const registration of registrations) {
      if (
        !this.#isLive(registration) ||
        ignoredInInput(registration, event, target) ||
        registration.options.eventType !== eventType ||
        this.#skips(registration, event)
      ) {
        continue
      }

      // Check if sequence has timed out
      if (
        registration.currentIndex > 0 &&
        now - registration.lastKeyTime > sequenceTimeout(registration)
      ) {
        registration.currentIndex = 0
        changed = true
      }

      const expected = registration.parsedSequence[registration.currentIndex]
      if (!expected) {
        continue
      }

      const { platform } = registration.options
      let match = matchKeyboardEvent(event, expected, platform, reads)
      let nextIndex = registration.currentIndex + 1
      if (!match.matched && registration.currentIndex > 0) {
        match = matchKeyboardEvent(
          event,
          registration.parsedSequence[0]!,
          platform,
          reads,
        )
        nextIndex = 1
      }
      // A key that continues a sequence in progress belongs to it, so it
      // can't start another sequence, such as `b c` inside `a b c`.
      const score =
        nextIndex === 1 && this.#sequenceOwned.get(event) ? 0 : match.score
      const rank = this.#scopeRank(registration.options.scope)
      candidates.set(registration.id, { score, nextIndex, rank })
      bestScores.set(rank, Math.max(bestScores.get(rank) ?? 0, score))
      bestScore = Math.max(bestScore, score)
    }

    const completed: Array<HotkeySequenceRegistration> = []
    for (const registration of registrations) {
      const candidate = candidates.get(registration.id)
      if (!candidate) continue
      if (
        candidate.score > 0 &&
        candidate.score === bestScores.get(candidate.rank)
      ) {
        registration.lastKeyTime = now
        registration.currentIndex = candidate.nextIndex
        changed = true

        if (registration.currentIndex >= registration.parsedSequence.length) {
          registration.currentIndex = 0
          completed.push(registration)
        } else if (registration.options.preventDefault) {
          // Earlier steps keep the browser's action too, such as Ctrl+K in
          // Ctrl+K then Ctrl+C. Propagation stops only on the last step.
          this.#prevent(event)
        }
      } else if (
        registration.currentIndex > 0 &&
        !(bestScore === 0 && keepsSequenceProgress(event))
      ) {
        // A mismatched or weaker candidate cannot carry stale progress
        // forward. CapsLock or a dead key that matches no step leaves it alone.
        registration.currentIndex = 0
        changed = true
      }
    }

    for (const registration of registrations) {
      if (!candidates.has(registration.id)) continue
      if (registration.currentIndex > 0) {
        this.#scheduleSequenceReset(
          registration.id,
          registration.lastKeyTime + sequenceTimeout(registration) + 1 - now,
        )
      } else {
        this.#clearSequenceReset(registration.id)
      }
    }

    if (changed && completed.length === 0) this.#notify()
    // As for chords, the most recently activated scope handles the key.
    const bestRank = Math.max(
      ...completed.map((registration) =>
        this.#scopeRank(registration.options.scope),
      ),
    )
    for (const snapshot of completed) {
      if (this.#scopeRank(snapshot.options.scope) !== bestRank) continue
      // An earlier callback may have unregistered, moved, disabled or
      // suspended this registration.
      const registration = this.#currentIn(snapshot, capture)
      if (!registration || !this.#isLive(registration)) continue
      this.#consume(registration, event)
      this.#fire(registration, event)
    }
  }

  /**
   * Ends keyup chords' presses at the first listener an event reaches, so a
   * key that a chord's own listener never receives still counts. A new press
   * cancels every press in progress, and a release of the pressed key or of
   * one of the chord's modifiers ends that press. The chord's own listener
   * then fires it, if the release reaches it.
   */
  #endPresses(event: KeyboardEvent, eventType: HotkeyEventType): void {
    if (eventType === 'keydown') {
      // Even when the new press continues a sequence
      if (!event.repeat) this.#pendingReleases.clear()
      return
    }
    const ended = new Map<string, KeyboardEventMatch>()
    const eventKey = normalizeKeyName(event.key)
    for (const [id, press] of this.#pendingReleases) {
      // Unregistering and destroying remove the press, so its registration
      // is a chord.
      const { parsedChord, options } = this.registrations.state.get(
        id,
      ) as HotkeyChordRegistration
      const pressed = press.identity!.code
      if (
        matchKeyboardEvent(event, parsedChord, options.platform).matched ||
        // The pressed key's release, even if its character changed, such
        // as AZERTY 6 with Shift released first, which then reports `-`
        (pressed !== '' && pressed === event.code) ||
        // The other Control or Shift key may still hold the modifier down.
        (parsedChord.modifiers.includes(eventKey as CanonicalModifier) &&
          !event.getModifierState(eventKey))
      ) {
        ended.set(id, press)
        this.#pendingReleases.delete(id)
      }
    }
    this.#endedPresses.set(event, ended)
  }

  /**
   * The event being dispatched in the target's window. A listener inside a
   * shadow root can't read `window.event`, so the last keydown stands in.
   */
  /**
   * The key event being dispatched now, if any. The keydown a window listener
   * saw wins while it is still dispatching, so a click or focus handler that
   * the keydown triggered still counts as that keydown.
   */
  #currentEvent(): Event | undefined {
    const keydown = this.#keydown
    if (keydown?.eventPhase) return keydown
    const event = typeof window === 'undefined' ? undefined : window.event
    return event?.eventPhase && event.type.startsWith('key') ? event : undefined
  }

  /** Marks a registration that went live during the current key event. */
  #markLive(id: string): void {
    const event = this.#currentEvent()
    if (event) this.#liveDuring.set(id, event)
  }

  #prevent(event: KeyboardEvent): void {
    // An event another listener prevented first stays theirs.
    if (!event.defaultPrevented) this.#prevented.add(event)
    event.preventDefault()
  }

  /**
   * Whether the registration skips the event: Escape belongs to a dialog,
   * popover, or menu outside its target, another listener prevented the
   * event and the registration skips such events, or the event was being
   * dispatched when the registration went live.
   */
  #skips(registration: HotkeyRegistration, event: KeyboardEvent): boolean {
    return (
      this.#wentLiveDuring(registration, event) ||
      yieldsEscape(
        event,
        registration.target,
        registration.options.scope !== GLOBAL_SCOPE,
      ) ||
      (!!registration.options.ignoreDefaultPrevented &&
        event.defaultPrevented &&
        !this.#prevented.has(event))
    )
  }

  /**
   * Whether the registration, or its scope, went live during this event's
   * dispatch, or, for a sequence, this is the release of the key press it
   * went live during. Keyup chords track their releases themselves.
   */
  #wentLiveDuring(
    registration: HotkeyRegistration,
    event: KeyboardEvent,
  ): boolean {
    // The registration's own mark and its scope's mark can come from
    // different events of one press, such as a keydown and its auto-repeat.
    return [
      this.#liveDuring.get(registration.id),
      this.#scopeLiveDuring.get(registration.options.scope!),
    ].some(
      (live) =>
        live === event ||
        (!!live &&
          registration.kind === 'sequence' &&
          event.type === 'keyup' &&
          live.type === 'keydown' &&
          ((live as KeyboardEvent).code || (live as KeyboardEvent).key) ===
            (event.code || event.key)),
    )
  }

  /** Applies a matched registration's preventDefault and stopPropagation options. */
  #consume(registration: HotkeyRegistration, event: KeyboardEvent): void {
    if (registration.options.preventDefault) {
      this.#prevent(event)
    }
    if (registration.options.stopPropagation) {
      event.stopPropagation()
    }
  }

  /** Counts a trigger, notifies subscribers (such as devtools), and runs the callback. */
  #fire(
    registration: HotkeyRegistration,
    event: KeyboardEvent,
    context = this.#callbackContext(registration),
  ): void {
    registration.triggerCount++
    if (registration.kind === 'sequence') registration.hasFired = true

    // A new Map keeps the same registration reference to preserve identity
    // for mutation-based fields like hasFired.
    this.#notify()

    const prevented: boolean = event.defaultPrevented
    try {
      registration.callback(event, context)
    } catch (error) {
      // Like separate listeners: report it uncaught and run the other hotkeys.
      reportError(error)
    }
    // A callback's own preventDefault counts as the hotkey's.
    if (!prevented && event.defaultPrevented) this.#prevented.add(event)
  }

  #callbackContext(registration: HotkeyRegistration): HotkeyCallbackContext {
    return registration.kind === 'chord'
      ? {
          kind: 'chord',
          hotkey: registration.hotkey,
          parsedChord: registration.parsedChord,
        }
      : {
          kind: 'sequence',
          hotkey: registration.hotkey,
          parsedSequence: registration.parsedSequence,
        }
  }

  /**
   * Finds an existing registration on the same target, scope, and event type whose steps
   * resolve to the same identity. Each side keeps its own platform, so `Mod+S` on macOS
   * and `Mod+S` on Windows are different bindings.
   */
  #findConflictingRegistration(
    candidate: HotkeyRegistration,
  ): HotkeyRegistration | null {
    const steps = resolvedSteps(candidate)
    for (const registration of this.registrations.state.values()) {
      if (
        registration.target === candidate.target &&
        registration.options.scope === candidate.options.scope &&
        registration.options.eventType === candidate.options.eventType &&
        parsedStepsEqual(resolvedSteps(registration), steps)
      ) {
        return registration
      }
    }
    return null
  }

  /**
   * Determines if a registration should be reset based on the keyup event.
   */
  #shouldResetRegistration(
    registration: HotkeyChordRegistration,
    event: KeyboardEvent,
  ): boolean {
    const parsed = registration.parsedChord
    const releasedKey = normalizeKeyName(event.key)

    const code = registration.activeMatch?.code
    if (code && event.code === code) {
      return true
    }

    // Compare the release against the identity this binding actually stores,
    // then reset if any required modifier is released.
    return (
      (parsed.code !== undefined
        ? event.code === parsed.code
        : keysEqual(releasedKey, parsed.key)) ||
      parsed.modifiers.includes(releasedKey as CanonicalModifier)
    )
  }

  /**
   * Runs a registration's callback without a key press, as for a command
   * palette entry or a devtools button. The callback gets the same context as
   * a key press. Without `event`, it gets a `keydown` (or the registration's
   * `eventType`) for the hotkey, or a sequence's last step, that is never
   * dispatched, so `event.isTrusted` is false.
   *
   * Only `enabled` is checked. Scopes, focus, `ignoreInputs`, and
   * `requireReset` don't apply, since the caller chose to run it, and
   * `preventDefault` and `stopPropagation` aren't applied to `event`. Counts
   * the call in `triggerCount`, ends a sequence's attempt in progress, and
   * notifies subscribers like a key press. An error the callback throws is
   * reported in a microtask, as for a key press, and `trigger` still returns
   * true.
   *
   * @param id - The registration id, such as a view's or a handle's `id`
   * @param event - The event to pass to the callback
   * @returns Whether the callback ran: false when the id isn't registered or
   *   the registration is disabled
   */
  trigger(id: string, event?: KeyboardEvent): boolean {
    const registration = this.registrations.state.get(id)
    if (!registration || !isEnabled(registration.options)) return false
    // Running a sequence ends any attempt in progress, as completing it does.
    if (registration.kind === 'sequence') this.#endAttempt(registration)
    this.#fire(registration, event ?? syntheticEvent(registration))
    return true
  }

  /**
   * Resets the progress of every in-progress sequence.
   */
  resetSequenceProgress(): void {
    for (const registration of this.registrations.state.values()) {
      if (registration.kind === 'sequence') {
        registration.currentIndex = 0
        registration.lastKeyTime = 0
      }
    }
    for (const timer of this.#sequenceResetTimers.values()) clearTimeout(timer)
    this.#sequenceResetTimers.clear()
    this.#notify()
  }

  /**
   * Gets the number of registered hotkeys, chords and sequences.
   */
  getRegistrationCount(): number {
    return this.registrations.state.size
  }

  /**
   * Checks if a specific hotkey is registered.
   *
   * @param hotkey - The chord, sequence, or hotkey object to check. An object
   *   matches by any of its hotkeys for the registration's platform.
   * @param target - Optional target element to match (if provided, both hotkey and target must match)
   * @returns True if a matching registration exists
   */
  isRegistered(hotkey: RegisterableHotkey, target?: Target): boolean {
    for (const registration of this.registrations.state.values()) {
      if (
        sameHotkey(registration, hotkey) &&
        (target === undefined || registration.target === target)
      ) {
        return true
      }
    }
    return false
  }

  /**
   * Checks whether a hotkey can fire now: at least one registration is
   * enabled, in an active scope, and listening where key presses go. A
   * registration on `document` or `window` always is; one on an element is
   * only while focus is inside that element. An app hotkey matches
   * registrations by id, so custom hotkeys apply.
   *
   * @param hotkey - A chord, sequence, hotkey object, or app hotkey. No hotkey
   *   (`undefined`, `null`, or `''`) returns false.
   * @param ofAppHotkey - Count only the registrations of this app hotkey, to
   *   ask whether one of its own registrations has the hotkey
   * @returns True if a registration that can fire exists
   */
  hasActiveRegistration(
    hotkey: RegisterableHotkey | AppHotkey | null | undefined,
    ofAppHotkey?: AppHotkey,
  ): boolean {
    if (!hotkey) return false
    // Checks the brand inline; importing `isAppHotkey` would bundle the app hotkeys store.
    const id =
      typeof hotkey === 'object' && '~appHotkey' in hotkey
        ? hotkey.id
        : undefined
    for (const registration of this.registrations.state.values()) {
      if (
        this.#isLive(registration) &&
        targetHasFocus(registration.target) &&
        (id === undefined
          ? sameHotkey(registration, hotkey as RegisterableHotkey)
          : registration.options.appHotkeyId === id) &&
        (!ofAppHotkey || registration.options.appHotkeyId === ofAppHotkey.id)
      ) {
        return true
      }
    }
    return false
  }

  /**
   * Destroys the manager and removes all listeners.
   */
  destroy(): void {
    for (const timer of this.#sequenceResetTimers.values()) clearTimeout(timer)
    this.#sequenceResetTimers.clear()
    this.#listeners.destroy()
    this.#listenerTargets.clear()
    for (const [target, { listener }] of this.#followers) {
      for (const type of FOLLOW_EVENTS) {
        target.removeEventListener(type, listener, true)
      }
    }
    this.#followers.clear()
    this.#pendingReleases.clear()
    this.registrations.setState(() => new Map())
    this.appHotkeys.setState(() => null)
  }
}

/**
 * Gets the singleton HotkeyManager instance.
 * Convenience function for accessing the manager.
 */
export function getHotkeyManager(): HotkeyManager {
  return HotkeyManager.getInstance()
}
