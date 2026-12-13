import React from 'react'
import { HotkeysProvider, useHotkey } from '../../../src'

export function Sheet({
  name,
  close,
  apply,
}: {
  name: string
  close: () => void
  apply: () => void
}) {
  return (
    <HotkeysProvider scope={React.useId()} exclusive>
      <Body name={name} close={close} apply={apply} />
    </HotkeysProvider>
  )
}
function Body({ name, close, apply }: React.ComponentProps<typeof Sheet>) {
  useHotkey('Escape', close)
  useHotkey('Mod+Enter', apply)
  return (
    <section role="dialog" aria-label={name}>
      <input aria-label={name} />
      <button onClick={apply}>Apply</button>
    </section>
  )
}
