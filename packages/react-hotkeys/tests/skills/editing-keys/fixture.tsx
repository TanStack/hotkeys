import React from 'react'

export function Console({
  run,
}: {
  run: (
    action: 'commands' | 'undo' | 'next' | 'open' | 'send' | 'cancel',
  ) => void
}) {
  return (
    <main>
      <input aria-label="Search" />
      <textarea aria-label="Message" />
      <div contentEditable aria-label="Notes" />
      <button onClick={() => run('cancel')}>Cancel</button>
      <div role="grid" aria-label="Results" tabIndex={0} />
    </main>
  )
}
