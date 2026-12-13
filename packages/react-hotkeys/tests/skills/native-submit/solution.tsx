import React from 'react'
export function Feature({ run }: { run: () => void }) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        run()
      }}
    >
      <input />
      <button type="submit">Submit</button>
    </form>
  )
}
