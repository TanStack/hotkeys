import { getHotkeyHint } from '../src/getHotkeyHint.svelte'
import { getHotkeyHints } from '../src/getHotkeyHints.svelte'
import type { Hotkey } from '@tanstack/hotkeys'

export function harness(onValue: (value: boolean) => void) {
  let binding = $state<Hotkey>('Alt+[KeyS]')
  const hint = getHotkeyHint(() => binding, { delay: 0 })
  const destroy = $effect.root(() => {
    $effect(() => onValue(hint.visible))
  })
  return {
    setBinding: (value: Hotkey) => {
      binding = value
    },
    destroy,
  }
}

export function hintsHarness(onValue: (count: number) => void) {
  let exact = $state(true)
  const destroy = $effect.root(() => {
    const hints = getHotkeyHints(() => ({ delay: 0, exact }))
    $effect(() => onValue(hints.hotkeys.length))
  })
  return {
    setExact: (value: boolean) => {
      exact = value
    },
    destroy,
  }
}
