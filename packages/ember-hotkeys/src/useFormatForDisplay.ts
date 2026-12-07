import { formatForDisplay } from '@tanstack/hotkeys'
import { withFormatDisplayDefaults } from '@tanstack/hotkeys/adapter'
import { bindFormatter } from './_formatter'
import { scopeDefaults } from './utils'
import type { EmberHotkeysScope } from './createHotkeysScope'

/**
 * Returns `formatForDisplay` with the scope's `platform` as the default, so
 * labels match the user's platform. The returned function works anywhere,
 * including templates, and reads the scope's defaults when called, so
 * templates update when they change. An explicit `platform` option wins.
 *
 * The scope's `formatForDisplay` defaults, such as `useSymbols` or
 * `keyLabels`, apply to every label. Options passed to the returned
 * function win, and its `keyLabels` merge over the defaults.
 *
 * Physical bindings such as `[KeyQ]` are labeled with the character the key
 * types for this user in Chromium browsers, once the keyboard layout has
 * loaded. The returned function reads the layout from the browser after the
 * render in which it first formats a label. It has no owner, so it doesn't read
 * the layout again when the window regains focus: see `useKeyboardLayout` for
 * that. A `layoutMap` passed to the returned function wins. To never ask the
 * browser for the layout, set `keyboardLayout: false` in the scope's default
 * options. Firefox and Safari report no layout, so labels there keep the key's
 * US character.
 *
 * Server-rendered apps should set the scope's default `platform` from the
 * request user agent, such as
 * `detectPlatform(fastboot.request.headers.get('user-agent'))` with the
 * FastBoot service.
 *
 * @example
 * ```gts
 * class SaveButton extends Component<{ Args: { hotkeys: EmberHotkeysScope } }> {
 *   formatForDisplay = useFormatForDisplay(this.args.hotkeys)
 *
 *   <template><kbd>{{this.formatForDisplay "Mod+S"}}</kbd></template>
 * }
 * ```
 */
export function useFormatForDisplay(
  scope?: EmberHotkeysScope,
): typeof formatForDisplay {
  return withFormatDisplayDefaults(
    bindFormatter(formatForDisplay, scope),
    () => scope && scopeDefaults.get(scope)!().formatForDisplay,
  )
}
