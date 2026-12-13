import React from 'react'
import { useFormatForAria, useFormatForDisplay, useHotkey } from '../../../src'

export function Actions({
  search,
  help,
}: {
  search: () => void
  help: () => void
}) {
  useHotkey('/', search)
  useHotkey('?', help)
  const display = useFormatForDisplay()
  const aria = useFormatForAria()
  return (
    <nav>
      <button onClick={search} aria-keyshortcuts={aria('/')}>
        Search <kbd>{display('/')}</kbd>
      </button>
      <button onClick={help} aria-keyshortcuts={aria('?')}>
        Help <kbd>{display('?')}</kbd>
      </button>
    </nav>
  )
}
