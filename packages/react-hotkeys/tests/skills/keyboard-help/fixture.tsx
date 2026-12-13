import React from 'react'

export function Toolbar({ onHelp }: { onHelp: () => void }) {
  return (
    <header>
      <input aria-label="Search" />
      <button onClick={onHelp}>Keyboard help</button>
    </header>
  )
}
