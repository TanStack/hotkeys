import React from 'react'
import { useHotkey } from '../../../src'

export function Console({
  run,
}: {
  run: (
    action: 'commands' | 'undo' | 'next' | 'open' | 'send' | 'cancel',
  ) => void
}) {
  const messageRef = React.useRef<HTMLTextAreaElement>(null)
  useHotkey('Mod+K', () => run('commands'))
  useHotkey('Mod+Z', () => run('undo'), { ignoreInputs: true })
  useHotkey('ArrowDown', () => run('next'))
  useHotkey('Enter', () => run('open'))
  useHotkey('Enter', () => run('send'), { target: messageRef })
  return (
    <main>
      <input aria-label="Search" />
      <textarea ref={messageRef} aria-label="Message" />
      <div contentEditable aria-label="Notes" />
      <button onClick={() => run('cancel')}>Cancel</button>
      <div role="grid" aria-label="Results" tabIndex={0} />
    </main>
  )
}
