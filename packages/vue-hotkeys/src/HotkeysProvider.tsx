import { defineComponent } from 'vue'
import { provideHotkeysContext } from './HotkeysProviderContext'
import type {
  AppHotkeys,
  CustomHotkeys,
  HotkeyHintMode,
} from '@tanstack/hotkeys'
import type { HotkeysProviderScopeProps } from '@tanstack/hotkeys/adapter'
import type {
  ComponentOptionsMixin,
  DefineComponent,
  PropType,
  VNode,
} from 'vue'
import type { HotkeysProviderOptions } from './HotkeysProviderContext'

const providerProps = {
  defaultOptions: {
    type: Object as PropType<HotkeysProviderOptions>,
    default: undefined,
  },
  appHotkeys: {
    type: Object as PropType<AppHotkeys>,
    default: undefined,
  },
  customHotkeys: {
    type: Object as PropType<CustomHotkeys | null>,
    default: undefined,
  },
  /** See `HotkeysProviderScopeProps['scope']`. */
  scope: { type: String, default: undefined },
  /** See `HotkeysProviderScopeProps['exclusive']`. */
  exclusive: {
    type: [Boolean, Object] as PropType<HotkeysProviderScopeProps['exclusive']>,
    default: false,
  },
  /** See `HotkeysProviderScopeProps['enabled']`. */
  enabled: { type: Boolean, default: true },
  /** See `HotkeysProviderScopeProps['hotkeyHintMode']`. */
  hotkeyHintMode: {
    type: String as PropType<HotkeyHintMode>,
    default: undefined,
  },
  /** See `HotkeysProviderScopeProps['suspendCharacterKeys']`. */
  suspendCharacterKeys: { type: Boolean, default: undefined },
}

const providerEmits = {
  customHotkeysChange: (_customHotkeys: CustomHotkeys) => true as const,
  hotkeyHintModeChange: (_mode: HotkeyHintMode) => true as const,
  suspendCharacterKeysChange: (_suspended: boolean) => true as const,
}

const component = defineComponent({
  name: 'HotkeysProvider',
  props: providerProps,
  emits: providerEmits,
  setup(props, { slots, emit }) {
    provideHotkeysContext({
      defaultOptions: () => props.defaultOptions,
      appHotkeys: () => props.appHotkeys,
      customHotkeys: () => props.customHotkeys,
      scope: () => props.scope,
      exclusive: () => props.exclusive,
      enabled: () => props.enabled,
      hotkeyHintMode: () => props.hotkeyHintMode,
      onHotkeyHintModeChange: (mode) => emit('hotkeyHintModeChange', mode),
      suspendCharacterKeys: () => props.suspendCharacterKeys,
      onSuspendCharacterKeysChange: (suspended) =>
        emit('suspendCharacterKeysChange', suspended),
      onCustomHotkeysChange: (custom) => emit('customHotkeysChange', custom),
    })
    return () => slots.default?.()
  },
})

/**
 * Vue component that provides default options, app hotkeys, and the user's
 * custom hotkeys. A new `customHotkeys` value replaces the current custom
 * hotkeys, `undefined` leaves them unchanged, and `null` clears them. Listen
 * to `custom-hotkeys-change` to save changes.
 *
 * Nest providers to create hotkey scopes. A nested provider inherits app
 * hotkeys and merges default options. With `scope`, its hotkeys fire only
 * while it is mounted, enabled, and not hidden by `<KeepAlive>`. An
 * `exclusive` scope suspends other scopes except nested scopes and those
 * listed in `allow`. Give stacked dialogs distinct scope names.
 *
 * Props: `defaultOptions` (a `HotkeysProviderOptions`), `appHotkeys`,
 * `customHotkeys`, and the `scope`, `exclusive`, `enabled`,
 * `hotkeyHintMode`, and `suspendCharacterKeys` props of
 * `HotkeysProviderScopeProps`. Events: `custom-hotkeys-change`,
 * `hotkey-hint-mode-change`, and `suspend-character-keys-change`.
 *
 * @example
 * ```vue
 * <template>
 *   <HotkeysProvider
 *     :app-hotkeys="appHotkeys"
 *     :custom-hotkeys="saved"
 *     @custom-hotkeys-change="save"
 *   >
 *     <App />
 *   </HotkeysProvider>
 * </template>
 * ```
 *
 * @example
 * ```vue
 * <HotkeysProvider scope="edit-dialog" :exclusive="{ allow: ['global'] }">
 *   <DialogBody />
 * </HotkeysProvider>
 * ```
 */
// The type is written out because an inferred one names every type argument
// of the Vue version this package is built with. `DefineComponent` takes 13
// in Vue 3.3 and 20 in Vue 3.5.2, so older versions reject the longer list.
// These eight exist in every supported version.
export const HotkeysProvider: DefineComponent<
  typeof providerProps,
  () => Array<VNode> | undefined,
  {},
  {},
  {},
  ComponentOptionsMixin,
  ComponentOptionsMixin,
  typeof providerEmits
> = component
