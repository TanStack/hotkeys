import React from 'react'
import { useHotkeyRegistrations } from '../../../src'

export function Palette() {
  const seen = new Set<string>()
  const commands = useHotkeyRegistrations().filter((reg) => {
    if (!reg.options.meta?.name || reg.status === 'disabled') return false
    const id = reg.alternateOf ?? reg.id
    if (seen.has(id)) return false
    seen.add(id)
    return true
  })
  return (
    <section aria-label="Commands">
      {commands.map((reg) => (
        <button key={reg.id} onClick={() => reg.trigger()}>
          {reg.options.meta?.name}
        </button>
      ))}
    </section>
  )
}
