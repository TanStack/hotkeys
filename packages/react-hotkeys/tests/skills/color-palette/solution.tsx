import React from 'react'
export function Feature({
  colors,
}: {
  colors: Array<{ name: string; hex: string }>
}) {
  const label = colors.map((c) => (
    <li key={c.name} style={{ backgroundColor: c.hex }}>
      {c.name}
    </li>
  ))
  return <ul>{label}</ul>
}
