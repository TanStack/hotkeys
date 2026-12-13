import React from 'react'
export function Feature({ run }: { run: () => void }) {
  React.useEffect(() => {
    function handler(e: KeyboardEvent) {
      if (e.ctrlKey && e.key === 's') run()
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])
  return <button onClick={run}>Save</button>
}
