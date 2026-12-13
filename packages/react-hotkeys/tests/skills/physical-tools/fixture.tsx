import React from 'react'

export function Tools({
  pan,
  mask,
  layoutMap: _layoutMap,
}: {
  pan: () => void
  mask: () => void
  layoutMap: Map<string, string>
}) {
  return (
    <section aria-label="Surface" tabIndex={0}>
      <button onClick={pan}>Pan</button>
      <button onClick={mask}>Mask</button>
    </section>
  )
}
