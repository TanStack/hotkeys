import React from 'react'
export function Feature({ run }: { run: () => void }) {
  return (
    <button onClick={run} type="button">
      Refresh
    </button>
  )
}
