import {
  createFormatForDisplay,
  getFormatDisplayDefaultsKey,
} from '@tanstack/hotkeys/adapter'
import { useMemo } from 'preact/hooks'
import { useDefaultHotkeysOptions } from './HotkeysProvider'
import { useKeyboardLayout } from './useKeyboardLayout'
import type { formatForDisplay } from '@tanstack/hotkeys'
import type { FormatDisplayDefaults } from '@tanstack/hotkeys/adapter'

/**
 * Returns `formatForDisplay` with the platform from `HotkeysProvider`, or the
 * detected platform without one. A `platform` passed to the returned function
 * wins.
 *
 * The provider's `formatForDisplay` defaults, such as `useSymbols` or
 * `keyLabels`, apply to every label. Options passed to the returned
 * function win, and its `keyLabels` merge over the defaults.
 *
 * Physical bindings such as `[KeyQ]` are labeled with the character the key
 * types for this user in Chromium browsers, once the keyboard layout has
 * loaded. See `useKeyboardLayout`. A `layoutMap` passed to the returned
 * function wins. Firefox and Safari report no layout, so labels there keep the
 * key's US character.
 *
 * Call the hook once at the top of the component; the returned function can
 * be called anywhere, such as in a loop or a condition. Server-rendered apps
 * should set the provider's `defaultOptions.platform` from the request with
 * `detectPlatform(userAgent)`, so the server HTML matches the user's platform.
 *
 * @example
 * ```tsx
 * function SaveButton() {
 *   const formatForDisplay = useFormatForDisplay()
 *
 *   return (
 *     <button>
 *       Save <kbd>{formatForDisplay('Mod+S')}</kbd>
 *     </button>
 *   )
 * }
 * ```
 */
export function useFormatForDisplay(): typeof formatForDisplay {
  // Without a provider platform, formatForDisplay detects it.
  const { platform, formatForDisplay: displayDefaults } =
    useDefaultHotkeysOptions()
  const layoutMap = useKeyboardLayout()
  // Compared by value, so inline provider defaults keep the function stable.
  const defaultsKey = getFormatDisplayDefaultsKey(displayDefaults)
  return useMemo(() => {
    const defaults = JSON.parse(defaultsKey) as FormatDisplayDefaults
    return createFormatForDisplay(
      () => platform,
      () => layoutMap,
      () => defaults,
    )
  }, [platform, layoutMap, defaultsKey])
}
