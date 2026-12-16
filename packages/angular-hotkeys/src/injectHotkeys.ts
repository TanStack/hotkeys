import {
  DestroyRef,
  ElementRef,
  NgZone,
  effect,
  inject,
  untracked,
} from '@angular/core'
import {
  createHotkeyBindings,
  prepareHotkeyDefinitions,
  resolveMaybeGetter,
} from '@tanstack/hotkeys/adapter'
import { injectWrapCallback } from './_zone'
import { injectHotkeysContext } from './hotkeys-provider'
import type { MaybeGetter } from '@tanstack/hotkeys'
import type {
  AdapterHotkeyDefinition,
  AdapterHotkeyDefinitionInput,
  AdapterHotkeyInput,
} from '@tanstack/hotkeys/adapter'
import type {
  InjectHotkeyCommonOptions,
  InjectHotkeyTarget,
} from './injectHotkey'

/**
 * One hotkey for `injectHotkeys`. Chords accept `requireReset`; sequences
 * accept `timeout`; hotkeys of unknown kind accept only shared options.
 */
export type InjectHotkeyDefinition = AdapterHotkeyDefinition<InjectHotkeyTarget>

/**
 * Checks one hotkey for `injectHotkeys` as `injectHotkey` checks its arguments, and
 * returns it unchanged. In an array, a hotkey object is checked only when it
 * is written inline, and it takes the options of both kinds. Here the hotkey
 * can be a variable, a key no hotkey object has is a type error, and the
 * callback context and the options follow the kind of the hotkey. The hotkey
 * and the options are values, as in the array, not getters.
 *
 * To define only the hotkey, use `defineHotkey`.
 *
 * @example
 * ```ts
 * const play = defineHotkeyEntry({
 *   hotkey: { default: 'Space', alternates: ['K'] },
 *   callback: () => togglePlay(),
 *   options: { requireReset: true },
 * })
 *
 * injectHotkeys([play])
 * ```
 */
export function defineHotkeyEntry<const T extends AdapterHotkeyInput>(
  definition: AdapterHotkeyDefinitionInput<T, InjectHotkeyTarget>,
): Readonly<InjectHotkeyDefinition> {
  return definition as never
}

/**
 * Angular inject-based API for registering several hotkeys at once: chords,
 * sequences, and app hotkeys. Pass a getter for a reactive list.
 *
 * Options merge in this order: provider defaults, app hotkey declaration,
 * commonOptions, per-hotkey options. Each option applies only to the kinds
 * that support it. Unbound app hotkeys and empty sequences register nothing.
 * A target may be an element, an `ElementRef`, or a signal of either, such
 * as `viewChild('panel')`. A `null` or `undefined` target, or a signal of
 * either, skips registration until the element exists. Omit `target` for the
 * document.
 *
 * @example
 * ```ts
 * injectHotkeys([
 *   { hotkey: 'Mod+S', callback: () => this.save() },
 *   { hotkey: ['G', 'G'], callback: () => this.scrollToTop(), options: { timeout: 500 } },
 * ])
 * ```
 */
export function injectHotkeys(
  hotkeys: MaybeGetter<ReadonlyArray<InjectHotkeyDefinition>>,
  commonOptions: MaybeGetter<InjectHotkeyCommonOptions> = {},
): void {
  const context = injectHotkeysContext()
  const zone = inject(NgZone)
  const wrapCallback = injectWrapCallback()
  const bindings = createHotkeyBindings()
  inject(DestroyRef).onDestroy(() => bindings.destroy())

  effect(() => {
    // Track app hotkeys so registrations move with custom hotkeys.
    context.appHotkeysState()
    const definitions = prepareHotkeyDefinitions(resolveMaybeGetter(hotkeys), {
      appHotkeysStore: context.appHotkeysStore,
      defaults: context.defaultOptions.hotkey,
      commonOptions: resolveMaybeGetter(commonOptions),
      // Reading a signal here tracks it. A missing target skips
      // registration until the element exists.
      resolveTarget: (target) => {
        const value = typeof target === 'function' ? target() : target
        return value instanceof ElementRef ? value.nativeElement : value
      },
    })
    // Callbacks run in the zone and mark the component for check, so their
    // changes update the view.
    for (const definition of definitions) {
      definition.callback = wrapCallback(definition.callback)
    }
    // Listeners attached outside the zone don't run change detection on
    // every keystroke.
    untracked(() => zone.runOutsideAngular(() => bindings.update(definitions)))
  })
}
