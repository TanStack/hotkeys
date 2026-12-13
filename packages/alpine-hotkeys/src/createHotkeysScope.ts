import { getHotkeyHintModeSetting, getHotkeyManager } from '@tanstack/hotkeys'
import {
  createAppHotkeyList,
  createAppHotkeys,
  createCustomHotkeys,
} from './createAppHotkeys'
import { createFormatForAria } from './createFormatForAria'
import { createFormatForDisplay } from './createFormatForDisplay'
import { createHeldKeyCodes } from './createHeldKeyCodes'
import { createHeldKeys } from './createHeldKeys'
import { createHotkey } from './createHotkey'
import { createHotkeyHint } from './createHotkeyHint'
import { createHotkeyHints } from './createHotkeyHints'
import { createHotkeyRegistrations } from './createHotkeyRegistrations'
import { createHotkeyScopesState } from './createHotkeyScopesState'
import { createHotkeys } from './createHotkeys'
import { createKeyHold } from './createKeyHold'
import { createKeyLockState } from './createKeyLockState'
import { createKeyboardLayout } from './createKeyboardLayout'
import { createSetting } from './createSetting'
import { createScope, ownerScopes } from './scope'
import type { MaybeGetter } from '@tanstack/hotkeys'
import type {
  AlpineCreateHotkey,
  AlpineHotkeys,
  DefaultHotkeysOptions,
} from './types'

export type { AlpineHotkeys, DefaultHotkeysOptions } from './types'

/**
 * Owns Alpine effects and Store subscriptions, with optional shared defaults.
 * App hotkeys come from `provideAppHotkeys`. Call destroy from x-data's
 * destroy hook.
 */
export function createHotkeysScope(
  defaultOptions: MaybeGetter<DefaultHotkeysOptions> = {},
): AlpineHotkeys {
  const scope = createScope(defaultOptions)
  const owner: AlpineHotkeys = {
    // Cast: comparing the implementation with the generic signature is too
    // complex for TypeScript to finish.
    createHotkey: ((
      ...args: Parameters<typeof createHotkey> extends [unknown, ...infer TArgs]
        ? TArgs
        : never
    ) => createHotkey(scope, ...args)) as AlpineCreateHotkey,
    createHotkeys: (...args) => createHotkeys(scope, ...args),
    createHeldKeys: (...args) => createHeldKeys(scope, ...args),
    createHeldKeyCodes: (...args) => createHeldKeyCodes(scope, ...args),
    createKeyHold: (...args) => createKeyHold(scope, ...args),
    createKeyLockState: (...args) => createKeyLockState(scope, ...args),
    // Cast: as for `createHotkey` above.
    createHotkeyHint: ((
      ...args: Parameters<typeof createHotkeyHint> extends [
        unknown,
        ...infer TArgs,
      ]
        ? TArgs
        : never
    ) => createHotkeyHint(scope, ...args)) as AlpineHotkeys['createHotkeyHint'],
    createHotkeyHints: (...args) => createHotkeyHints(scope, ...args),
    createHotkeyHintMode: () =>
      createSetting(scope, getHotkeyHintModeSetting()),
    createSuspendCharacterKeys: () =>
      createSetting(scope, getHotkeyManager().characterKeySetting),
    createHotkeyRegistrations: (...args) =>
      createHotkeyRegistrations(scope, ...args),
    createHotkeyScopesState: () => createHotkeyScopesState(scope),
    createFormatForDisplay: () => createFormatForDisplay(scope),
    createFormatForAria: () => createFormatForAria(scope),
    createKeyboardLayout: () => createKeyboardLayout(scope),
    createAppHotkeys: () => createAppHotkeys(scope),
    createAppHotkeyList: () => createAppHotkeyList(scope),
    createCustomHotkeys: () => createCustomHotkeys(scope),
    destroy: scope.destroy,
  }
  ownerScopes.set(owner, scope)
  return owner
}
