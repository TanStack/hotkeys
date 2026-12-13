import React, { useState } from 'react'
import { useFormatForAria, useFormatForDisplay, useHotkey } from '../../../src'

export function Toolbar({ onHelp }: { onHelp: () => void }) {
  const [enabled, setEnabled] = useState(true)
  useHotkey('?', onHelp, { enabled })
  const display = useFormatForDisplay()
  const aria = useFormatForAria()
  return (
    <header>
      <input aria-label="Search" />
      <button onClick={onHelp} aria-keyshortcuts={aria('?')}>
        Keyboard help {enabled && <kbd>{display('?')}</kbd>}
      </button>
      <label>
        <input
          type="checkbox"
          checked={enabled}
          onChange={(event) => setEnabled(event.currentTarget.checked)}
        />
        Enable keyboard help shortcut
      </label>
    </header>
  )
}
