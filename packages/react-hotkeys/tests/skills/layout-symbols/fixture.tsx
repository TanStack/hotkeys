import React from 'react'

export function Actions({
  search,
  help,
}: {
  search: () => void
  help: () => void
}) {
  return (
    <nav>
      <button onClick={search}>Search</button>
      <button onClick={help}>Help</button>
    </nav>
  )
}
