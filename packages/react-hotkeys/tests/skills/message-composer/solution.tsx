import React from 'react'
import { useHotkey } from '../../../src'
export function Feature({
  run,
}: {
  run: (name: 'send' | 'undo' | 'commands') => void
}) {
  const ref = React.useRef<HTMLTextAreaElement>(null)
  useHotkey('Mod+K', () => run('commands'))
  useHotkey('Mod+Z', () => run('undo'), { ignoreInputs: true })
  useHotkey('Enter', () => run('send'), { target: ref })
  return (
    <>
      <textarea ref={ref} aria-label="Message" />
      <input aria-label="Subject" />
      <div contentEditable aria-label="Notes" />
      <button>Cancel</button>
    </>
  )
}
