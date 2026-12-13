import { isDocumentLevel } from './_event-target'
import { createSetting } from './_setting'
import { createStore } from './_store'
import { MODIFIER_KEYS } from './constants'
import { getHotkeyManager } from './hotkey-manager'
import { getKeyStateTracker } from './key-state-tracker'
import type { HotkeySetting } from './_setting'
import type { Store } from './_store'
import type { HeldModifierOptions } from './hint'

/**
 * When hints show, for the whole app:
 * - `'off'`: never
 * - `'matching'`: while the user holds one of the hotkey's modifiers or has
 *   started its sequence, and the hotkey can fire
 * - `'active'`: always, for every hotkey that can fire
 * - `'all'`: always, for every registered hotkey, including hotkeys that are
 *   disabled, suspended, or on an element without focus
 *
 * A hotkey can fire when it is enabled, its scope is active, and focus is
 * inside its `target`. Focus in a text field doesn't hide hints, even for
 * hotkeys that don't fire there.
 */
export type HotkeyHintMode = 'off' | 'matching' | 'active' | 'all'

/** How long a modifier is held, or a sequence is in progress, before hints show. */
export const DEFAULT_HOTKEY_HINT_DELAY = 250

/** Options for one hint. `delay` and `exact` apply to the `'matching'` mode. */
export interface HotkeyHintOptions extends HeldModifierOptions {
  /**
   * Milliseconds to wait before the hint shows, after the user holds a modifier
   * or starts the sequence. Pass `0` to show it at once. Default: `250`.
   */
  delay?: number
}

/** What hints can show right now, from `getHotkeyHintStore`. */
export interface HotkeyHintState {
  mode: HotkeyHintMode
  /** The held keys once the delay has passed, or empty before that. */
  heldKeys: ReadonlyArray<string>
  /** Ids of the sequence registrations in progress once the delay has passed. */
  startedSequences: ReadonlyArray<string>
  /**
   * Counts focus changes that can change the result, because a hotkey on an
   * element can fire only while focus is inside it.
   */
  focusChanges: number
}

const modeSetting: HotkeySetting<HotkeyHintMode> =
  /* @__PURE__ */ createSetting<HotkeyHintMode>('matching')

/** The setting behind `setHotkeyHintMode`, for framework adapters and providers. */
export function getHotkeyHintModeSetting(): HotkeySetting<HotkeyHintMode> {
  return modeSetting
}

/**
 * Sets when hints show, for every hint in the app. Pass a mode, or a function
 * that returns the next mode from the current one. The last write wins,
 * including writes from a provider's `hotkeyHintMode`. See `HotkeyHintMode`.
 *
 * @example
 * ```ts
 * setHotkeyHintMode('all')
 * setHotkeyHintMode((mode) => (mode === 'all' ? 'matching' : 'all'))
 * ```
 */
export function setHotkeyHintMode(
  mode: HotkeyHintMode | ((current: HotkeyHintMode) => HotkeyHintMode),
): void {
  modeSetting.set(mode)
}

const NONE: ReadonlyArray<string> = []

/**
 * - `idle`: nothing is held or in progress
 * - `waiting`: the delay is running
 * - `shown`: the delay passed
 * - `cancelled`: another key was pressed first, so the user knows the hotkey
 */
type Phase = 'idle' | 'waiting' | 'shown' | 'cancelled'

type ReadableStore<T> = Pick<Store<T>, 'state' | 'get' | 'subscribe'>

// Hints with the same delay share one store, so they show together and start
// one timer, not one each.
const stores = /* @__PURE__ */ new Map<number, ReadableStore<HotkeyHintState>>()

/**
 * The store that decides what hints can show, after `delay` milliseconds. It
 * follows the hint mode, held modifiers, and sequences in progress while
 * something subscribes to it. Framework adapters select from it. Every call
 * with the same delay returns the same store.
 */
export function getHotkeyHintStore(
  delay: number = DEFAULT_HOTKEY_HINT_DELAY,
): ReadableStore<HotkeyHintState> {
  let store = stores.get(delay)
  if (!store) stores.set(delay, (store = createHintStore(delay)))
  return store
}

function createHintStore(delay: number): ReadableStore<HotkeyHintState> {
  const store = createStore<HotkeyHintState>({
    mode: modeSetting.store.state,
    heldKeys: NONE,
    startedSequences: NONE,
    focusChanges: 0,
  })
  let subscribers = 0
  let stop = () => {}
  let hold: Phase = 'idle'
  let sequence: Phase = 'idle'
  let holdTimer: ReturnType<typeof setTimeout> | undefined
  let sequenceTimer: ReturnType<typeof setTimeout> | undefined
  /** When the key that started the current sequence attempt was pressed. */
  let startedAt = 0

  const reset = () => {
    clearTimeout(holdTimer)
    clearTimeout(sequenceTimer)
    hold = sequence = 'idle'
  }

  /** Moves both phases forward and publishes what changed. */
  const update = () => {
    const mode = modeSetting.store.state
    let heldKeys = NONE
    let startedSequences = NONE
    // The other modes don't depend on keys.
    if (mode === 'off' || mode === 'active' || mode === 'all') reset()
    else {
      heldKeys = updateHold()
      startedSequences = updateSequence()
    }
    const previous = store.state
    // Keep the array of unchanged ids, so a key press that changes nothing
    // publishes nothing.
    if (startedSequences.join() === previous.startedSequences.join()) {
      startedSequences = previous.startedSequences
    }
    if (
      mode !== previous.mode ||
      heldKeys !== previous.heldKeys ||
      startedSequences !== previous.startedSequences
    ) {
      store.setState((state) => ({
        ...state,
        mode,
        heldKeys,
        startedSequences,
      }))
    }
  }

  const updateHold = (): ReadonlyArray<string> => {
    const { heldKeys } = getKeyStateTracker().store.state
    const pressed = heldKeys.some(
      (key) => !MODIFIER_KEYS.has(key) && key !== 'AltGraph',
    )
    if (!heldKeys.some((key) => MODIFIER_KEYS.has(key))) {
      clearTimeout(holdTimer)
      hold = 'idle'
    } else if (delay <= 0) {
      hold = 'shown'
    } else if (hold !== 'shown' && pressed) {
      // A key pressed this soon means the user knows the hotkey, or types
      // capitals. Wait until they release every modifier.
      clearTimeout(holdTimer)
      hold = 'cancelled'
    } else if (hold === 'idle' && subscribers) {
      hold = 'waiting'
      holdTimer = setTimeout(() => {
        hold = 'shown'
        update()
      }, delay)
    }
    return hold === 'shown' ? heldKeys : NONE
  }

  const updateSequence = (): ReadonlyArray<string> => {
    const ids: Array<string> = []
    let firstStepAt = 0
    let pastFirstStep = false
    for (const registration of getHotkeyManager().registrations.state.values()) {
      if (registration.kind === 'sequence' && registration.currentIndex > 0) {
        ids.push(registration.id)
        if (registration.currentIndex > 1) pastFirstStep = true
        else firstStepAt = registration.lastKeyTime
      }
    }
    if (ids.length && !pastFirstStep && firstStepAt !== startedAt) {
      // This key started a new attempt, such as X after G, so wait again.
      startedAt = firstStepAt
      clearTimeout(sequenceTimer)
      sequence = 'idle'
    }
    if (!ids.length) {
      clearTimeout(sequenceTimer)
      sequence = 'idle'
    } else if (delay <= 0 || hold === 'shown') {
      // Hints already show, so the sequence's hint stays when the user
      // releases the modifier of its first step.
      clearTimeout(sequenceTimer)
      sequence = 'shown'
    } else if (sequence === 'idle' && subscribers) {
      sequence = 'waiting'
      sequenceTimer = setTimeout(() => {
        sequence = 'shown'
        update()
      }, delay)
    }
    return sequence === 'shown' ? ids : NONE
  }

  const onFocus = (event: Event) => {
    const { relatedTarget, currentTarget } = event as FocusEvent
    // Focus that moves within the target changes nothing.
    if ((currentTarget as Node).contains(relatedTarget as Node | null)) return
    const { mode, heldKeys, startedSequences } = store.state
    if (
      subscribers &&
      (mode === 'active' || heldKeys.length || startedSequences.length)
    ) {
      store.setState((state) => ({
        ...state,
        focusChanges: state.focusChanges + 1,
      }))
    }
  }

  // Listens on each target, because the document never sees focus that moves
  // within a shadow root. Adding a listener twice does nothing.
  const followTargets = () => {
    for (const { target } of getHotkeyManager().registrations.state.values()) {
      if (isDocumentLevel(target)) continue
      target.addEventListener('focusin', onFocus)
      target.addEventListener('focusout', onFocus)
    }
  }

  const start = () => {
    const subscriptions = [
      modeSetting.store.subscribe(update),
      getKeyStateTracker().store.subscribe(update),
      getHotkeyManager().registrations.subscribe(update),
      getHotkeyManager().registrations.subscribe(followTargets),
    ]
    stop = () => {
      for (const { unsubscribe } of subscriptions) unsubscribe()
      reset()
    }
    // Drop what a read without subscribers left behind.
    reset()
    followTargets()
    update()
  }

  const getState = () => {
    // Without subscribers nothing keeps the state current, so read it now.
    if (!subscribers) update()
    return store.state
  }

  return {
    get state() {
      return getState()
    },
    get: getState,
    subscribe(observer: Parameters<typeof store.subscribe>[0]) {
      if (subscribers++ === 0) start()
      const { unsubscribe } = store.subscribe(observer)
      let subscribed = true
      return {
        unsubscribe() {
          if (!subscribed) return
          subscribed = false
          unsubscribe()
          if (--subscribers === 0) stop()
        },
      }
    },
  }
}
