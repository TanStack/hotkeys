<script lang="ts">
  import { setHotkeysContextSource } from './HotkeysCtx.js'
  import type { HotkeysProviderProps } from './HotkeysCtx.js'

  let {
    children,
    defaultOptions,
    appHotkeys,
    customHotkeys,
    onCustomHotkeysChange,
    scope,
    exclusive,
    enabled,
    hotkeyHintMode,
    onHotkeyHintModeChange,
    suspendCharacterKeys,
    onSuspendCharacterKeysChange,
  }: HotkeysProviderProps = $props()

  setHotkeysContextSource(() => ({
    defaultOptions,
    appHotkeys,
    customHotkeys,
    onCustomHotkeysChange,
    scope,
    exclusive,
    enabled,
    hotkeyHintMode,
    onHotkeyHintModeChange,
    suspendCharacterKeys,
    onSuspendCharacterKeysChange,
  }))
</script>

<!--
@component
Provides shortcut defaults and an optional app catalog to descendants.
Give stacked dialogs distinct scopes and use `exclusive` to pause background shortcuts.
-->
{@render children()}
