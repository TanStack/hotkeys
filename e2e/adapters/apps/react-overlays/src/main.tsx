// A page-level `Escape` hotkey next to dialogs from two component libraries,
// for `../../../overlays.spec.ts`. The two close on Escape in different ways:
// - Radix UI closes from a capture listener on `document`, before the
//   hotkey's listener runs, and unmounts the dialog.
// - Headless UI closes from a listener on `window`, after the hotkey's
//   listener, and skips an event that was already prevented.
import {
  DialogPanel,
  DialogTitle,
  Dialog as HeadlessDialog,
} from '@headlessui/react'
import * as RadixDialog from '@radix-ui/react-dialog'
import { useHotkey } from '@tanstack/react-hotkeys'
import { useState } from 'react'
import { createRoot } from 'react-dom/client'

function App() {
  const [open, setOpen] = useState<'radix' | 'headless' | null>(null)
  const [fired, setFired] = useState(0)
  useHotkey('Escape', () => setFired((count) => count + 1))
  const close = () => setOpen(null)

  return (
    <>
      <button id="open-radix" onClick={() => setOpen('radix')}>
        Open the Radix UI dialog
      </button>
      <button id="open-headless" onClick={() => setOpen('headless')}>
        Open the Headless UI dialog
      </button>
      <output id="fired">{fired}</output>

      <RadixDialog.Root
        open={open === 'radix'}
        onOpenChange={(next) => {
          if (!next) close()
        }}
      >
        <RadixDialog.Portal>
          <RadixDialog.Overlay />
          <RadixDialog.Content aria-describedby={undefined}>
            <RadixDialog.Title>Radix UI dialog</RadixDialog.Title>
            <input id="radix-field" />
          </RadixDialog.Content>
        </RadixDialog.Portal>
      </RadixDialog.Root>

      <HeadlessDialog open={open === 'headless'} onClose={close}>
        <DialogPanel>
          <DialogTitle>Headless UI dialog</DialogTitle>
          <input id="headless-field" />
        </DialogPanel>
      </HeadlessDialog>
    </>
  )
}

createRoot(document.getElementById('root')!).render(<App />)
