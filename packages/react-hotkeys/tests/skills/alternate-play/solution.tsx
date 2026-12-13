import React from 'react'
import { useHotkey } from '../../../src'
export function Feature({ run }: { run: () => void }) {
  useHotkey({ default: 'Space', alternates: ['K'] }, run)
  return (
    <>
      <input aria-label="Title" />
      <button onClick={run}>Play</button>
    </>
  )
}
