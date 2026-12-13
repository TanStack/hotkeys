import React from 'react'
import { useHotkey } from '../../../src'
export function Feature({ run }: { run: () => void }) {
  useHotkey({ default: 'Mod+Y', mac: 'Mod+Shift+Z' }, run)
  return <button onClick={run}>Redo</button>
}
