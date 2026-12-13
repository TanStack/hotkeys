import React from 'react'
import { useHotkey } from '../../../src'
export function Feature({ run }: { run: () => void }) {
  useHotkey('Mod+S', run)
  return <button onClick={run}>Save</button>
}
