import React from 'react'
import { useHotkeys } from '../../../src'
export function Feature({
  items,
  busy,
}: {
  items: Array<{ key: 'F2' | 'F3' | 'F4'; action: () => void }>
  busy: boolean
}) {
  useHotkeys(
    items.map((i) => ({ hotkey: i.key, callback: i.action })),
    { enabled: !busy },
  )
  return (
    <div>
      {items.map((i) => (
        <button key={i.key} onClick={i.action}>
          {i.key}
        </button>
      ))}
    </div>
  )
}
