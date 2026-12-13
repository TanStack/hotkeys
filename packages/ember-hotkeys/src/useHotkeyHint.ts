import {
  getHotkeyHintStore,
  getHotkeyManager,
  isAppHotkey,
} from '@tanstack/hotkeys'
import {
  isHotkeyHintVisible,
  resolveMaybeGetter,
} from '@tanstack/hotkeys/adapter'
import { select, trackPublishedAppHotkeys } from './utils'
import type {
  AppHotkey,
  HotkeyHintOptions,
  IfTypeParameter,
  KnownHotkey,
  MaybeGetter,
  RegisterableHotkey,
} from '@tanstack/hotkeys'
import type { AdapterHotkeyInput } from '@tanstack/hotkeys/adapter'
import type { EmberHotkeyState } from './types'

/**
 * Read `.value` for whether this shortcut's hint shows. By default it shows
 * while the user holds one of its modifiers, or after they start its sequence
 * until the sequence's `timeout` ends, and only while the hotkey can fire:
 * some registration of it is enabled, in an active scope, and has focus inside
 * its `target`. `delay` (default `250`) is how long it waits first, so a
 * shortcut the user already knows shows none. The hint mode, from
 * `useHotkeyHintMode`, can show hints at all times or never.
 *
 * Pass getters to track changes to the hotkey or options. `delay` is read
 * once, when the hint is created. An app hotkey matches its registrations by
 * id and uses its effective hotkey (false while unbound). No hotkey
 * (`undefined`, `null`, or `''`) returns false.
 *
 * @example
 * ```ts
 * export default class SaveButton extends Component {
 *   hint = useHotkeyHint(this, 'Mod+S')
 *   hintAtOnce = useHotkeyHint(this, 'Mod+S', { delay: 0 })
 * }
 * ```
 */
export function useHotkeyHint<const T extends AdapterHotkeyInput>(
  owner: object,
  hotkey: IfTypeParameter<
    T,
    MaybeGetter<T | null | undefined>,
    KnownHotkey<T, MaybeGetter<T | null | undefined>>
  >,
  options?: MaybeGetter<HotkeyHintOptions>,
): EmberHotkeyState<boolean>
export function useHotkeyHint(
  owner: object,
  hotkey: MaybeGetter<RegisterableHotkey | AppHotkey | null | undefined>,
  options: MaybeGetter<HotkeyHintOptions> = {},
): EmberHotkeyState<boolean> {
  const appHotkeys = trackPublishedAppHotkeys(owner)
  const hints = getHotkeyHintStore(resolveMaybeGetter(options).delay)
  const isVisible = () => {
    const value = resolveMaybeGetter(hotkey)
    return isHotkeyHintVisible(
      value,
      hints.state,
      resolveMaybeGetter(options),
      // Only app hotkeys read, and so track, the published store.
      isAppHotkey(value) ? appHotkeys() : null,
    )
  }
  // Tracks registration, enabled, and scope changes, but invalidates only
  // when this hint's result changes (firing any hotkey publishes too).
  const registered = select(owner, getHotkeyManager().registrations, isVisible)
  return select(owner, hints, () => {
    // Read it first, so a render that returns false still tracks it. A
    // hotkey registered while its modifier is held then shows.
    void registered.value
    return isVisible()
  })
}
