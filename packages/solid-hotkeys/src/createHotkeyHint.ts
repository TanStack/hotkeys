import { getHotkeyHintStore, getHotkeyManager } from '@tanstack/hotkeys'
import {
  definedOptions,
  isHotkeyHintVisible,
  resolveMaybeGetter,
} from '@tanstack/hotkeys/adapter'
import { createMemo, untrack } from 'solid-js'
import { useSelector } from './_useSelector'
import {
  useAppHotkeysStoreSource,
  useDefaultHotkeysOptionsSource,
} from './defaultOptions'
import type {
  AppHotkey,
  HotkeyHintOptions,
  IfTypeParameter,
  KnownHotkey,
  MaybeGetter,
  RegisterableHotkey,
} from '@tanstack/hotkeys'
import type { AdapterHotkeyInput } from '@tanstack/hotkeys/adapter'

/**
 * Returns an accessor for whether this shortcut's hint shows. By default it
 * shows while the user holds one of its modifiers, or after they start its
 * sequence until the sequence's `timeout` ends, and only while the hotkey can
 * fire: some registration of it is enabled, in an active scope, and has focus
 * inside its `target`. `delay` (default `250`) is how long it waits first, so
 * a shortcut the user already knows shows none. The hint mode, from
 * `createHotkeyHintMode`, can show hints at all times or never.
 *
 * An app hotkey matches its registrations by id and uses its effective hotkey
 * (false while unbound). No hotkey (`undefined`, `null`, or `''`) returns
 * false. Options default to the provider's `defaultOptions.hotkeyHint`.
 * `delay` is read once, when the primitive is created. This helper does not
 * register a shortcut.
 *
 * @example
 * ```tsx
 * const showHint = createHotkeyHint('Mod+S')
 * const showAtOnce = createHotkeyHint('Mod+S', { delay: 0 })
 * ```
 */
export function createHotkeyHint<const T extends AdapterHotkeyInput>(
  hotkey: IfTypeParameter<
    T,
    MaybeGetter<T | null | undefined>,
    KnownHotkey<T, MaybeGetter<T | null | undefined>>
  >,
  options?: MaybeGetter<HotkeyHintOptions>,
): () => boolean
export function createHotkeyHint(
  hotkey: MaybeGetter<RegisterableHotkey | AppHotkey | null | undefined>,
  options?: MaybeGetter<HotkeyHintOptions>,
): () => boolean {
  const appHotkeys = useAppHotkeysStoreSource()
  const defaultOptions = useDefaultHotkeysOptionsSource()
  const getOptions = () =>
    definedOptions<HotkeyHintOptions>(
      defaultOptions().hotkeyHint,
      resolveMaybeGetter(options),
    )
  // Tracks registration, enabled, and scope changes.
  const registrations = useSelector(
    getHotkeyManager().registrations,
    (state) => state,
  )
  const hints = useSelector(
    getHotkeyHintStore(untrack(getOptions).delay),
    (state) => state,
  )
  return createMemo(() => {
    appHotkeys.state()
    registrations()
    return isHotkeyHintVisible(
      resolveMaybeGetter(hotkey),
      hints(),
      getOptions(),
      appHotkeys.store,
    )
  })
}
