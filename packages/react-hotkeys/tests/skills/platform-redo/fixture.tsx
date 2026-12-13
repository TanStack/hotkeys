import React from 'react'
export function Feature({ run }: { run: () => void }) {
  return <button onClick={run}>Redo</button>
}
