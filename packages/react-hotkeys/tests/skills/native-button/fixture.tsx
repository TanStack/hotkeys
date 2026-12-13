import React from 'react'
export function Feature({ run }: { run: () => void }) {
  void run
  return <button type="button">Refresh</button>
}
