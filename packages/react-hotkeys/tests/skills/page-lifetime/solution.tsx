import React from 'react'
import { useHotkey } from '../../../src'

export function Logs({ refresh }: { refresh: () => void }) {
  useHotkey('Shift+R', refresh)
  return <main>Logs</main>
}
export function Tables({
  refresh,
  fetching,
}: {
  refresh: () => void
  fetching: boolean
}) {
  useHotkey('Shift+R', refresh, { enabled: !fetching })
  return <main aria-busy={fetching}>Tables</main>
}
