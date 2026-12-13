<script lang="ts">
  import { getHotkeyHint } from '../../src/getHotkeyHint.svelte'
  import { getHotkeyHintMode } from '../../src/getHotkeyHintMode.svelte'
  import { getHotkeyHints } from '../../src/getHotkeyHints.svelte'
  import { getSuspendCharacterKeys } from '../../src/getSuspendCharacterKeys.svelte'
  import type { HotkeyHintOptions, RegisterableHotkey } from '@tanstack/hotkeys'
  import type { HintHandle } from '@tanstack/hotkeys-test-utils/conformance'

  let {
    hotkey,
    options,
    ready,
  }: {
    hotkey: RegisterableHotkey | null | undefined
    options?: HotkeyHintOptions
    ready?: (settings: Pick<HintHandle, 'setMode' | 'setSuspended'>) => void
  } = $props()
  const hint = getHotkeyHint(
    () => hotkey,
    () => options ?? {},
  )
  const hints = getHotkeyHints(() => options ?? {})
  const mode = getHotkeyHintMode()
  const suspended = getSuspendCharacterKeys()
  ready?.({
    setMode: (next) => void (mode.value = next),
    setSuspended: (next) => void (suspended.value = next),
  })
</script>

<output data-testid="hint">{String(hint.visible)}</output>
<output data-testid="hints">
  {JSON.stringify(hints.hotkeys.map((item) => item.hotkey))}
</output>
<output data-testid="mode">{mode.value}</output>
<output data-testid="suspended">{String(suspended.value)}</output>
