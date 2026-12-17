import {
  HotkeyManager,
  KeyStateTracker,
  detectPlatform,
  findAppHotkeyConflicts,
  getKeyboardLayoutStore,
  loadKeyboardLayout,
  toHotkeyRegistrationView,
} from '@tanstack/hotkeys'
import {
  createContext,
  createEffect,
  createMemo,
  createSignal,
  onSettled,
  useContext,
} from 'solid-js'
import {
  groupAppHotkeyConflicts,
  indexAppHotkeyConflicts,
} from './_app-hotkeys'
import { needsSequenceProgressClock } from './sequence-progress'
import type {
  AppHotkeyListItem,
  AppHotkeysStore,
  HotkeyPlatform,
  HotkeyRegistrationView,
  HotkeyScopesState,
  KeyStateTrackerState,
  KeyboardLayoutMap,
} from '@tanstack/hotkeys'
import type { Accessor } from 'solid-js'
import type {
  AppHotkeyConflictEntry,
  AppHotkeyConflictPair,
} from './_app-hotkeys'

interface HotkeysDevtoolsContextType {
  /** Every registration, chords and sequences. */
  registrations: Accessor<Array<HotkeyRegistrationView>>
  /** Declared app hotkeys from a framework provider, with live status. Empty without one. */
  appHotkeys: Accessor<Array<AppHotkeyListItem>>
  /** `appHotkeys` by app hotkey id. */
  appHotkeyById: Accessor<ReadonlyMap<string, AppHotkeyListItem>>
  /** The platform the app hotkeys store resolves hotkeys on. */
  appHotkeysPlatform: Accessor<HotkeyPlatform>
  /** Pairs of app hotkeys that collide, on every platform, custom hotkeys included. */
  appHotkeyConflicts: Accessor<Array<AppHotkeyConflictPair>>
  /** The conflicts of each app hotkey, by its id. Absent for one without conflicts. */
  appHotkeyConflictsById: Accessor<
    ReadonlyMap<string, Array<AppHotkeyConflictEntry>>
  >
  /** Active hotkey scopes. */
  scopes: Accessor<HotkeyScopesState>
  heldKeys: Accessor<Array<string>>
  heldCodes: Accessor<Record<string, string>>
  /** Whether each lock key is on, or null while the browser hasn't reported it. */
  keyLocks: Accessor<KeyStateTrackerState['locks']>
  /** Monotonic clock for sequence in-progress UI (updates while a sequence match is active). */
  sequenceProgressNow: Accessor<number>
  /** The browser's keyboard layout, or null where it reports none. */
  keyboardLayout: Accessor<KeyboardLayoutMap | null>
}

const HotkeysDevtoolsContext = createContext<HotkeysDevtoolsContextType>({
  registrations: () => [],
  appHotkeys: () => [],
  appHotkeyById: () => new Map(),
  appHotkeysPlatform: detectPlatform,
  appHotkeyConflicts: () => [],
  appHotkeyConflictsById: () => new Map(),
  scopes: () => ({
    active: [],
    exclusive: null,
    allowed: [],
    suspended: [],
    characterKeysSuspended: false,
  }),
  heldKeys: () => [],
  heldCodes: () => ({}),
  keyLocks: () => ({ CapsLock: null, NumLock: null, ScrollLock: null }),
  sequenceProgressNow: () => Date.now(),
  keyboardLayout: () => null,
})

function readRegistrations(
  manager: HotkeyManager,
): Array<HotkeyRegistrationView> {
  return Array.from(manager.registrations.state.values()).map(
    toHotkeyRegistrationView,
  )
}

export function HotkeysContextProvider(props: { children: any }) {
  const manager = HotkeyManager.getInstance()
  const tracker = KeyStateTracker.getInstance()

  // Create local signals that will be updated by subscriptions. The stores
  // notify synchronously, so a Solid app that writes one from a component
  // body or memo runs these setters there. `ownedWrite` lets them mirror that
  // write instead of throwing in the app's code.
  const [registrations, setRegistrations] = createSignal(
    readRegistrations(manager),
    { ownedWrite: true },
  )
  const [appHotkeysStore, setAppHotkeysStore] =
    createSignal<AppHotkeysStore | null>(manager.appHotkeys.state, {
      ownedWrite: true,
    })
  const [appHotkeysVersion, setAppHotkeysVersion] = createSignal(0, {
    ownedWrite: true,
  })
  const [scopes, setScopes] = createSignal<HotkeyScopesState>(
    manager.scopes.state,
    { ownedWrite: true },
  )
  const [heldKeys, setHeldKeys] = createSignal<Array<string>>(
    tracker.store.state.heldKeys,
  )
  const [heldCodes, setHeldCodes] = createSignal<Record<string, string>>(
    tracker.store.state.heldCodes,
  )
  const [keyLocks, setKeyLocks] = createSignal(tracker.store.state.locks)

  // Subscribe to HotkeyManager registrations store
  onSettled(
    () =>
      manager.registrations.subscribe(() => {
        setRegistrations(readRegistrations(manager))
      }).unsubscribe,
  )

  onSettled(
    () =>
      manager.scopes.subscribe(() => {
        setScopes(manager.scopes.state)
      }).unsubscribe,
  )

  // Load the keyboard layout, as labels in the app do, so the panel shows it
  // even when no label is on screen. An app that turned the layout off for
  // its labels ignores the store.
  const layoutStore = getKeyboardLayoutStore()
  const [keyboardLayout, setKeyboardLayout] = createSignal(layoutStore.state)
  onSettled(() => {
    const unsubscribe = layoutStore.subscribe(() => {
      setKeyboardLayout(() => layoutStore.state)
    }).unsubscribe
    const stop = loadKeyboardLayout()
    return () => {
      unsubscribe()
      stop()
    }
  })

  // Follow the app hotkeys store a provider publishes, and its changes
  onSettled(
    () =>
      manager.appHotkeys.subscribe(() => {
        setAppHotkeysStore(manager.appHotkeys.state)
      }).unsubscribe,
  )
  createEffect(
    () => appHotkeysStore(),
    (store) => {
      if (!store) return
      return store.store.subscribe(() => {
        setAppHotkeysVersion((version) => version + 1)
      }).unsubscribe
    },
  )
  const appHotkeys = createMemo(() => {
    appHotkeysVersion()
    return appHotkeysStore()?.getList(registrations()) ?? []
  })
  const appHotkeyById = createMemo(
    () => new Map(appHotkeys().map((item) => [item.appHotkey.id, item])),
  )
  const appHotkeysPlatform = createMemo(() => {
    appHotkeysVersion()
    return appHotkeysStore()?.platform ?? detectPlatform()
  })
  // Reads declarations only, so registrations coming and going don't rerun it.
  const appHotkeyConflicts = createMemo(() => {
    appHotkeysVersion()
    const store = appHotkeysStore()
    return store
      ? groupAppHotkeyConflicts(findAppHotkeyConflicts(store.appHotkeys))
      : []
  })
  const appHotkeyConflictsById = createMemo(() =>
    indexAppHotkeyConflicts(appHotkeyConflicts()),
  )

  // Subscribe to KeyStateTracker store
  onSettled(
    () =>
      tracker.store.subscribe(() => {
        setHeldKeys(tracker.store.state.heldKeys)
        setHeldCodes(tracker.store.state.heldCodes)
        setKeyLocks(tracker.store.state.locks)
      }).unsubscribe,
  )

  // The time that sequence progress is measured at. Derived, so a
  // registration change and the time it is measured at land in the same
  // flush. The interval only ticks it while a sequence is in progress.
  const [clock, setClock] = createSignal(0)
  const sequenceProgressNow = createMemo(() => {
    registrations()
    clock()
    return Date.now()
  })

  createEffect(
    () => registrations(),
    (regs) => {
      if (!needsSequenceProgressClock(regs, Date.now())) return
      const id = setInterval(() => {
        setClock((tick) => tick + 1)
        if (!needsSequenceProgressClock(regs, Date.now())) clearInterval(id)
      }, 50)
      return () => clearInterval(id)
    },
  )

  return (
    <HotkeysDevtoolsContext
      value={{
        registrations,
        appHotkeys,
        appHotkeyById,
        appHotkeysPlatform,
        appHotkeyConflicts,
        appHotkeyConflictsById,
        scopes,
        heldKeys,
        heldCodes,
        keyLocks,
        sequenceProgressNow,
        keyboardLayout,
      }}
    >
      {props.children}
    </HotkeysDevtoolsContext>
  )
}

export function useHotkeysDevtoolsState() {
  return useContext(HotkeysDevtoolsContext)
}
