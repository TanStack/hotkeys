import React from 'react'
import { useCustomHotkeys, useHotkeyRecorder } from '../../../src'

export function ChangeBrush() {
  const [error, setError] = React.useState('')
  const { findConflicts, setCustomHotkey } = useCustomHotkeys()
  const recorder = useHotkeyRecorder({
    recordBy: 'code',
    validate: (chord, context) => {
      const [conflict] = findConflicts('brush', chord, context)
      return conflict ? 'Used by ' + (conflict.meta?.name ?? conflict.id) : true
    },
    onReject: ({ message }) => setError(message ?? 'Invalid binding'),
    onRecord: (chord, context) => {
      setCustomHotkey('brush', chord, context)
      setError('')
    },
    onCancel: () => setError(''),
  })
  return (
    <>
      <button onClick={recorder.startRecording}>Change brush</button>
      {error && <span role="alert">{error}</span>}
    </>
  )
}
