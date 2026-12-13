import { getHotkeyHintStore, getHotkeyManager } from '@tanstack/hotkeys'
import {
  definedOptions,
  getVisibleHotkeyHints,
  resolveMaybeGetter,
} from '@tanstack/hotkeys/adapter'
import { createMemo, createProjection, untrack } from 'solid-js'
import { useSelector } from './_useSelector'
import { useDefaultHotkeysOptionsSource } from './defaultOptions'
import type {
  HotkeyHintOptions,
  HotkeyRegistrationView,
  MaybeGetter,
} from '@tanstack/hotkeys'

/**
 * Returns an accessor for the registrations whose hints show right now, app
 * hotkeys and one-off hotkeys alike, such as to list what the user can press
 * next. It follows the rules of `createHotkeyHint` and the hint mode.
 * Alternates are left out, so each action appears once. A sequence's
 * `matchedStepCount` is the number of steps already pressed. `delay` is read
 * once, when the primitive is created.
 *
 * @example
 * ```tsx
 * const hints = createHotkeyHints()
 * const formatForDisplay = createFormatForDisplay()
 * <For each={hints()}>
 *   {(hint) => <li>{formatForDisplay(hint.hotkey)}: {hint.options.meta?.name}</li>}
 * </For>
 * ```
 */
export function createHotkeyHints(
  options?: MaybeGetter<Omit<HotkeyHintOptions, 'platform'>>,
): () => Array<HotkeyRegistrationView> {
  const defaultOptions = useDefaultHotkeysOptionsSource()
  const getOptions = () =>
    definedOptions<HotkeyHintOptions>(
      defaultOptions().hotkeyHint,
      resolveMaybeGetter(options),
    )
  const registrations = useSelector(
    getHotkeyManager().registrations,
    (state) => state,
  )
  const state = useSelector(
    getHotkeyHintStore(untrack(getOptions).delay),
    (value) => value,
  )
  // The same empty array while no hint shows, so it updates nothing.
  const visible = createMemo(() => {
    registrations()
    return getVisibleHotkeyHints(state(), getOptions())
  })
  // Reconciling by id keeps each hint's identity, so `<For>` rows update in
  // place.
  const hints = createProjection<Array<HotkeyRegistrationView>>(
    () => visible(),
    [],
    { key: 'id' },
  )
  return () => hints
}
