import { computed } from '@angular/core'
import { injectSelector } from './_injectSelector'
import { injectHotkeysContext } from './hotkeys-provider'
import type { WritableSignal } from '@angular/core'
import type { HotkeySetting } from '@tanstack/hotkeys'

/** A writable signal that reads and sets an app-wide setting. */
export function injectSetting<T extends string | boolean>(
  setting: HotkeySetting<T>,
): WritableSignal<T> {
  // Angular creates a provider when something under it injects it. Without
  // this, a settings page with no hotkeys would miss the provider's value.
  injectHotkeysContext()
  const value = injectSelector(setting.store, (state) => state)
  const { set } = setting
  // Cast: `WritableSignal` has a type-only brand.
  return Object.assign(
    computed(() => value()),
    { set, update: set, asReadonly: () => value },
  ) as unknown as WritableSignal<T>
}
