import React from 'react'
import { useHotkeyRegistrations, useFormatForDisplay } from '../../../src'
export function Feature() {
  const fmt = useFormatForDisplay()
  const label = useHotkeyRegistrations()
    .filter((r) => r.options.meta?.name && r.status !== 'disabled')
    .map((r) => (
      <li key={r.id}>
        {r.options.meta?.name} {fmt(r.hotkey)}
      </li>
    ))
  return <ul aria-label="Shortcuts">{label}</ul>
}
