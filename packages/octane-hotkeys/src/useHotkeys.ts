import {
  createHotkeyBindings,
  prepareHotkeyDefinitions,
  resolveRefTarget,
} from '@tanstack/hotkeys/adapter'
import { useLayoutEffect, useRef } from 'octane'
import { useHotkeysContext } from './HotkeysProvider'
import { splitSlot, subSlot, useAppHotkeysStore } from './internal'
import type {
  AdapterHotkeyDefinition,
  AdapterHotkeyDefinitionInput,
  AdapterHotkeyInput,
} from '@tanstack/hotkeys/adapter'
import type { UseHotkeyCommonOptions, UseHotkeyTarget } from './useHotkey'

/**
 * One hotkey for `useHotkeys`. Chords accept `requireReset`; sequences accept
 * `timeout`; hotkeys of unknown kind accept only shared options.
 */
export type UseHotkeyDefinition = AdapterHotkeyDefinition<UseHotkeyTarget>

/**
 * Checks one hotkey for `useHotkeys` as `useHotkey` checks its arguments, and
 * returns it unchanged. In an array, a hotkey object is checked only when it
 * is written inline, and it takes the options of both kinds. Here the hotkey
 * can be a variable, a key no hotkey object has is a type error, and the
 * callback context and the options follow the kind of the hotkey.
 *
 * To define only the hotkey, use `defineHotkey`.
 *
 * @example
 * ```tsx
 * const play = defineHotkeyEntry({
 *   hotkey: { default: 'Space', alternates: ['K'] },
 *   callback: () => togglePlay(),
 *   options: { requireReset: true },
 * })
 *
 * useHotkeys([play])
 * ```
 */
export function defineHotkeyEntry<const T extends AdapterHotkeyInput>(
  definition: AdapterHotkeyDefinitionInput<T, UseHotkeyTarget>,
): Readonly<UseHotkeyDefinition> {
  return definition as never
}

/**
 * Registers a changing list of hotkeys (chords, sequences, and app hotkeys)
 * after commit and releases it on unmount. Options merge in this order:
 * provider defaults, app hotkey declaration, common options, per-hotkey
 * options. Unbound app hotkeys and empty sequences register nothing.
 */
export function useHotkeys(
  definitions: ReadonlyArray<UseHotkeyDefinition>,
  options?: UseHotkeyCommonOptions,
): void
export function useHotkeys(
  definitions: ReadonlyArray<UseHotkeyDefinition>,
  ...rest: [options?: UseHotkeyCommonOptions, slot?: symbol]
): void {
  const [args, slot] = splitSlot(rest)
  const context = useHotkeysContext()
  // Re-render when custom hotkeys change so registrations move with them.
  const appHotkeysStore = useAppHotkeysStore(
    context?.appHotkeysStore ?? null,
    subSlot(slot, 'app-hotkeys'),
  )
  const commonOptions = args[0] as UseHotkeyCommonOptions | undefined
  const ref = useRef<ReturnType<typeof createHotkeyBindings> | null>(
    null,
    subSlot(slot, 'bindings'),
  )
  ref.current ??= createHotkeyBindings({ afterDelegatedHandlers: true })
  const bindings = ref.current
  useLayoutEffect(
    () => {
      bindings.update(
        prepareHotkeyDefinitions(definitions, {
          appHotkeysStore,
          defaults: context?.defaultOptions.hotkey,
          commonOptions,
          // Reads a ref object after each render. An unset target skips
          // registration until it is set.
          resolveTarget: resolveRefTarget,
        }),
      )
    },
    null,
    subSlot(slot, 'update'),
  )
  useLayoutEffect(() => () => bindings.destroy(), [], subSlot(slot, 'cleanup'))
}
