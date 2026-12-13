import type { HotkeySetting } from '@tanstack/hotkeys'
import type { HotkeysScope } from './scope'
import type { AlpineHotkeySetting } from './types'

/** A reactive `value` that reads and sets an app-wide setting. */
export function createSetting<T>(
  scope: HotkeysScope,
  setting: HotkeySetting<T>,
): AlpineHotkeySetting<T> {
  const state = scope.select(setting.store, (value) => value)
  return {
    get value() {
      return state.value
    },
    set value(next) {
      setting.set(() => next)
    },
  }
}
