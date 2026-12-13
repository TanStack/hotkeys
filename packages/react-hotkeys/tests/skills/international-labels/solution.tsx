import React from 'react'
import { useHotkey, useFormatForDisplay, useFormatForAria } from '../../../src'
export function Feature({ run }: { run: () => void }) {
  const format = useFormatForDisplay()
  const aria = useFormatForAria()
  useHotkey('Mod+S', run)
  const label = <kbd>{format('Mod+S')}</kbd>
  return (
    <button aria-keyshortcuts={aria('Mod+S')} onClick={run}>
      Save {label}
    </button>
  )
}
