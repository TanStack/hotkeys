import React from 'react'

export function Logs({ refresh: _refresh }: { refresh: () => void }) {
  return <main>Logs</main>
}
export function Tables({
  refresh: _refresh,
  fetching,
}: {
  refresh: () => void
  fetching: boolean
}) {
  return <main aria-busy={fetching}>Tables</main>
}
