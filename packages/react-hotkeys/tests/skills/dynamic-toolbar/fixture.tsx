import React from 'react'
export function Feature({
  items,
  busy,
}: {
  items: Array<{ key: 'F2' | 'F3' | 'F4'; action: () => void }>
  busy: boolean
}) {
  void busy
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
