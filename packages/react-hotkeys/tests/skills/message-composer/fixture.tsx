import React from 'react'
export function Feature({
  run,
}: {
  run: (name: 'send' | 'undo' | 'commands') => void
}) {
  void run
  return (
    <>
      <textarea aria-label="Message" />
      <input aria-label="Subject" />
      <div contentEditable aria-label="Notes" />
      <button>Cancel</button>
    </>
  )
}
