import React from 'react'
export function Feature({
  config,
  run,
}: {
  config: { key: 'S' | 'D'; shift: boolean }
  run: () => void
}) {
  void config
  return <button onClick={run}>Save</button>
}
