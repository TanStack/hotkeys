import React from 'react'

export function Workspace({
  clearSelection: _clearSelection,
}: {
  clearSelection: () => void
}) {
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
  return (
    <section role="dialog" aria-label="Inspector">
      <input aria-label="Inspector field" />
      <button onClick={closeInspector}>Close</button>
    </section>
  )
}
