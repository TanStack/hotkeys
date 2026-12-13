import React from 'react'
import { useHotkey } from '../../../src'

export function Workspace({ clearSelection }: { clearSelection: () => void }) {
  useHotkey('Escape', clearSelection)
  return (
    <main>
      <input aria-label="Page" />
      <dialog aria-label="Native">
        <input aria-label="Native field" />
      </dialog>
    </main>
  )
}

export function Inspector({ closeInspector }: { closeInspector: () => void }) {
  const inspectorRef = React.useRef<HTMLElement>(null)
  useHotkey('Escape', closeInspector, {
    target: inspectorRef,
    ignoreDefaultPrevented: true,
  })
  return (
    <section ref={inspectorRef} role="dialog" aria-label="Inspector">
      <input aria-label="Inspector field" />
      <button onClick={closeInspector}>Close</button>
    </section>
  )
}
