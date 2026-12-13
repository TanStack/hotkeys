import React from 'react'
import { useFormatForDisplay, useHotkey } from '../../../src'

export function Tools({
  pan,
  mask,
  layoutMap,
}: {
  pan: () => void
  mask: () => void
  layoutMap: Map<string, string>
}) {
  const surfaceRef = React.useRef<HTMLElement>(null)
  useHotkey('[KeyW]', pan, { target: surfaceRef })
  useHotkey('Shift+[Slash]', mask, { target: surfaceRef })
  const display = useFormatForDisplay()
  return (
    <section ref={surfaceRef} aria-label="Surface" tabIndex={0}>
      <button onClick={pan}>
        Pan <kbd>{display('[KeyW]', { layoutMap })}</kbd>
      </button>
      <button onClick={mask}>
        Mask{' '}
        {display('Shift+[Slash]', { layoutMap, parts: true }).map((part) => (
          <kbd key={part}>{part}</kbd>
        ))}
      </button>
    </section>
  )
}
