import React from 'react'
import { useHotkey } from '../../../src'
export function Feature({
  config,
  run,
}: {
  config: { key: 'S' | 'D'; shift: boolean }
  run: () => void
}) {
  useHotkey({ key: config.key, mod: true, shift: config.shift }, run)
  return <button onClick={run}>Save</button>
}
