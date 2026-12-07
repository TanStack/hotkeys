import { createFormatForDisplay } from '@tanstack/hotkeys/adapter'
import { useMemo, useRef } from 'preact/hooks'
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
 * function win.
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
  // The latest defaults, read when the function is called, so an inline
  // `defaultOptions` object doesn't replace the function on every render.
  const defaults = useRef<FormatDisplayDefaults | undefined>(undefined)
  defaults.current = displayDefaults
  return useMemo(
    () =>
      createFormatForDisplay(
        () => platform,
        () => layoutMap,
        () => defaults.current,
      ),
    [platform, layoutMap],
  )
}
