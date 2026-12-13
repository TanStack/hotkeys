import React from 'react'
export function Feature({ run }: { run: () => void }) {
  return (
    <>
      <input aria-label="Title" />
      <button onClick={run}>Play</button>
    </>
  )
}
