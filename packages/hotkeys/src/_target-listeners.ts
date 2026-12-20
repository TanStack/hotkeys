import { getEscapeLayers, getTargetDocument } from './_event-target'
import { listen } from './_listen'
import type { HotkeyEventType, Target } from './hotkey.types'

/** A node a registration's listener can attach to. */
export type ListenerTarget = Target | ShadowRoot
type ListenerGroup = {
  shared?: boolean
  ids: Set<string>
  /** Added for both `keydown` and `keyup`. */
  listener: EventListener
  /** The window counted for this group, kept in case the target moves. */
  view: Window | null
}

type Dispatch = (
  event: KeyboardEvent,
  target: ListenerTarget,
  eventType: HotkeyEventType,
  capture: boolean,
  ids: Set<string>,
  first: boolean,
) => void

const KEY_EVENTS = ['keydown', 'keyup'] as const

/** Copy only on the first membership change after a dispatch. */
function mutableIds(group: ListenerGroup) {
  if (group.shared) {
    group.ids = new Set(group.ids)
    group.shared = false
  }
  return group.ids
}

/** Shares keyboard listeners within each target and capture phase. */
export class TargetListeners {
  #targets = [
    new Map<ListenerTarget, ListenerGroup>(),
    new Map<ListenerTarget, ListenerGroup>(),
  ] as const
  /** Listener groups per window, and its Escape listener while any exist. */
  #windows = new Map<Window, { count: number; listener: EventListener }>()
  /** Per event, the registrations each listener group it reached has processed. */
  #processed = new WeakMap<KeyboardEvent, Map<ListenerGroup, Set<string>>>()

  #dispatch: Dispatch
  /** Sees each keydown in a window with listeners, before other listeners there. */
  #startPress: (event: KeyboardEvent) => void

  constructor(dispatch: Dispatch, startPress: (event: KeyboardEvent) => void) {
    this.#dispatch = dispatch
    this.#startPress = startPress
  }

  /**
   * Adds a registration to the target's shared listener. With `last`, an
   * existing listener moves after listeners added since it, such as one a
   * framework attached later to delegate key events.
   */
  add(
    target: ListenerTarget,
    capture: boolean,
    id: string,
    last = false,
  ): void {
    if (typeof document === 'undefined') return
    const phase = this.#targets[capture ? 1 : 0]
    let group = phase.get(target)
    if (group && last) {
      for (const type of KEY_EVENTS) {
        target.removeEventListener(type, group.listener, capture)
        listen(target, type, group.listener, capture)
      }
    }
    if (!group) {
      const current: ListenerGroup = {
        ids: new Set(),
        listener: (rawEvent) => {
          const event = rawEvent as KeyboardEvent
          const earlier = this.#processed.get(event)
          // The same event object can be dispatched again. Seeing the same
          // group twice starts a new dispatch rather than suppressing it.
          const first = !earlier || earlier.has(current)
          const processed = first
            ? new Map<ListenerGroup, Set<string>>()
            : earlier
          this.#processed.set(event, processed)
          // Snapshot before callbacks can move registrations between phases.
          // A moved registration must not process this event a second time.
          current.shared = true
          let pending = current.ids
          for (const [previous, seen] of processed) {
            // An id can only move to this group if it left an earlier one.
            if (previous.ids !== seen) {
              pending = new Set(pending)
              for (const seenId of seen) pending.delete(seenId)
            }
          }
          processed.set(current, pending)
          this.#dispatch(
            event,
            target,
            event.type as HotkeyEventType,
            capture,
            pending,
            first,
          )
        },
        view: getTargetDocument(target as Target).defaultView,
      }
      group = current
      // The window's press listener goes first, so it sees each keydown
      // before a capture listener on the window itself. A target that can't
      // listen leaves nothing behind.
      this.#countWindow(current.view, 1)
      try {
        for (const type of KEY_EVENTS) {
          listen(target, type, current.listener, capture)
        }
      } catch (error) {
        this.#detach(target, capture, current)
        throw error
      }
      phase.set(target, group)
    }
    mutableIds(group).add(id)
  }

  remove(target: ListenerTarget, capture: boolean, id: string): void {
    const phase = this.#targets[capture ? 1 : 0]
    const group = phase.get(target)
    if (!group) return
    mutableIds(group).delete(id)
    if (group.ids.size === 0) {
      this.#detach(target, capture, group)
      phase.delete(target)
    }
  }

  /** Removes a group's listeners and its count in its window. */
  #detach(target: ListenerTarget, capture: boolean, group: ListenerGroup) {
    for (const type of KEY_EVENTS) {
      target.removeEventListener(type, group.listener, capture)
    }
    this.#countWindow(group.view, -1)
  }

  destroy(): void {
    this.#targets.forEach((phase, capture) => {
      for (const [target, group] of phase) {
        this.#detach(target, !!capture, group)
      }
      phase.clear()
    })
    this.#processed = new WeakMap()
  }

  /** Moves a target's groups to the window it is in now. */
  recount(target: ListenerTarget): void {
    const view = getTargetDocument(target as Target).defaultView
    for (const phase of this.#targets) {
      const group = phase.get(target)
      if (!group || group.view === view) continue
      this.#countWindow(view, 1)
      this.#countWindow(group.view, -1)
      group.view = view
    }
  }

  /**
   * Counts a group added to or removed from a window. While the window has
   * groups, a capture listener there reads what an Escape press closes before
   * listeners on the document and its elements run. So a library that closes
   * its dialog first, such as from a document capture listener, doesn't hide
   * the dialog from the hotkeys after it.
   */
  #countWindow(view: Window | null, change: 1 | -1): void {
    if (!view) return
    let entry = this.#windows.get(view)
    if (!entry) {
      // Brave reports another `currentTarget`, so the listener keeps its window.
      const listener: EventListener = (event) => {
        this.#startPress(event as KeyboardEvent)
        if ((event as KeyboardEvent).key === 'Escape') {
          getEscapeLayers(event as KeyboardEvent, view.document)
        }
      }
      view.addEventListener('keydown', listener, true)
      entry = { count: 0, listener }
      this.#windows.set(view, entry)
    }
    entry.count += change
    if (entry.count === 0) {
      view.removeEventListener('keydown', entry.listener, true)
      this.#windows.delete(view)
    }
  }
}
