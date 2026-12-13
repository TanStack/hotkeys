import React from 'react'
export function Feature({ run }: { run: () => void }) {
  void run
  return (
    <form>
      <input />
      <button type="submit">Submit</button>
    </form>
  )
}
