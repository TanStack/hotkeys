import React from 'react'

export function Sheet({
  name,
  close: _close,
  apply,
}: {
  name: string
  close: () => void
  apply: () => void
}) {
  return (
    <section role="dialog" aria-label={name}>
      <input aria-label={name} />
      <button onClick={apply}>Apply</button>
    </section>
  )
}
