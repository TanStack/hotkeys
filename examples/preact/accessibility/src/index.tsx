import { TanStackDevtools } from '@tanstack/preact-devtools'
import {
  useFormatForAria,
  useFormatForDisplay,
  useHotkey,
  useHotkeyHint,
  useHotkeyHintMode,
  useSuspendCharacterKeys,
} from '@tanstack/preact-hotkeys'
import { hotkeysDevtoolsPlugin } from '@tanstack/preact-hotkeys-devtools'
import { render } from 'preact'
import { useRef, useState } from 'preact/hooks'
import type { HotkeyHintMode } from '@tanstack/preact-hotkeys'
import './index.css'

function App() {
  return (
    <div className="app">
      <header>
        <h1>Accessibility</h1>
        <p>
          Announce shortcuts to screen readers, let users turn off single-key
          shortcuts, and leave Escape to an open dialog.
        </p>
      </header>

      <main>
        <AnnounceSection />
        <CharacterKeysSection />
        <TargetSection />
        <HintSection />
        <RightToLeftSection />
        <DialogSection />
      </main>
    </div>
  )
}

function AnnounceSection() {
  const formatForAria = useFormatForAria()
  const formatForDisplay = useFormatForDisplay()
  const [lastAction, setLastAction] = useState('none')

  // Mod+S would open the browser's Save dialog. A matched hotkey calls
  // `preventDefault` by default.
  useHotkey('Mod+S', () => setLastAction('Save'))
  useHotkey(['G', 'I'], () => setLastAction('Go to inbox'))

  return (
    <section className="demo-section">
      <h2>Announce shortcuts to screen readers</h2>
      <p>
        A screen reader reads a button&apos;s shortcut from its{' '}
        <code>aria-keyshortcuts</code> attribute, not from the visible label.
        ARIA has no syntax for sequences, so a sequence gets no attribute.
      </p>
      <div className="hotkey-list">
        <div className="hotkey-row">
          {/* formatForAria gives `Meta+S` on macOS and `Control+S` elsewhere.
              Render the visible label from the same hotkey. */}
          <button
            onClick={() => setLastAction('Save')}
            aria-keyshortcuts={formatForAria('Mod+S')}
          >
            Save <kbd>{formatForDisplay('Mod+S')}</kbd>
          </button>
          <code>aria-keyshortcuts: {formatForAria('Mod+S') ?? 'none'}</code>
        </div>
        <div className="hotkey-row">
          {/* formatForAria returns undefined for a sequence, so Preact leaves
              the attribute off. List sequences in visible text instead. */}
          <button
            onClick={() => setLastAction('Go to inbox')}
            aria-keyshortcuts={formatForAria(['G', 'I'])}
          >
            Go to inbox <kbd>{formatForDisplay(['G', 'I'])}</kbd>
          </button>
          <code>aria-keyshortcuts: {formatForAria(['G', 'I']) ?? 'none'}</code>
        </div>
      </div>
      <p role="status">Last action: {lastAction}</p>
    </section>
  )
}

function CharacterKeysSection() {
  const formatForAria = useFormatForAria()
  const formatForDisplay = useFormatForDisplay()
  // While character keys are suspended, document-level shortcuts made only of
  // keys that type a character, such as `L` or `['G', 'I']`, stop firing across
  // the whole app. Shortcuts with Control, Alt, or Meta, keys that type
  // nothing, such as Escape, and hotkeys with an element `target` keep working.
  // To save the setting, pass `suspendCharacterKeys` and
  // `onSuspendCharacterKeysChange` to HotkeysProvider.
  const [suspended, setSuspended] = useSuspendCharacterKeys()
  const [likes, setLikes] = useState(0)
  const [bookmarks, setBookmarks] = useState(0)

  // L types a character, so it stops while character keys are suspended.
  useHotkey('L', () => setLikes((n) => n + 1))
  // Alt keeps this one working. The physical code `[KeyB]` matches the key,
  // because Alt+B types a character such as ∫ on macOS.
  useHotkey('Alt+[KeyB]', () => setBookmarks((n) => n + 1))

  return (
    <section className="demo-section">
      <h2>Turn off character key shortcuts</h2>
      <p>
        Speech input and accidental key presses can fire single-key shortcuts.
        WCAG 2.1.4 asks for a way to turn them off. Clear the checkbox, then
        press both shortcuts.
      </p>
      <label>
        <input
          type="checkbox"
          checked={!suspended}
          onChange={(e) => setSuspended(!e.currentTarget.checked)}
        />{' '}
        Single-key shortcuts
      </label>
      <div className="hotkey-list">
        <div className="hotkey-row">
          {/* The ARIA formatter returns undefined while L can't fire, so the
              attribute goes away while character keys are suspended. */}
          <button
            onClick={() => setLikes((n) => n + 1)}
            aria-keyshortcuts={formatForAria('L')}
          >
            Like <kbd>{formatForDisplay('L')}</kbd>
          </button>
          <code>aria-keyshortcuts: {formatForAria('L') ?? 'none'}</code>
        </div>
        <div className="hotkey-row">
          <button
            onClick={() => setBookmarks((n) => n + 1)}
            aria-keyshortcuts={formatForAria('Alt+[KeyB]')}
          >
            Bookmark <kbd>{formatForDisplay('Alt+[KeyB]')}</kbd>
          </button>
          <code>
            aria-keyshortcuts: {formatForAria('Alt+[KeyB]') ?? 'none'}
          </code>
        </div>
      </div>
      <p role="status">
        Character keys {suspended ? 'off' : 'on'}. Likes: {likes}. Bookmarks:{' '}
        {bookmarks}
      </p>
    </section>
  )
}

function TargetSection() {
  const formatForDisplay = useFormatForDisplay()
  const listRef = useRef<HTMLUListElement>(null)
  const [selected, setSelected] = useState(1)

  // With an element `target`, J and K fire only while focus is inside the
  // list, which WCAG 2.1.4 allows for single-key shortcuts. They keep working
  // while single-key shortcuts are off. Without `target`, they would fire
  // anywhere on the page.
  useHotkey('J', () => setSelected((n) => Math.min(n + 1, 3)), {
    target: listRef,
  })
  useHotkey('K', () => setSelected((n) => Math.max(n - 1, 1)), {
    target: listRef,
  })

  return (
    <section className="demo-section">
      <h2>Scope character keys to an element</h2>
      <p>
        Focus the list, then press <kbd>{formatForDisplay('J')}</kbd> and{' '}
        <kbd>{formatForDisplay('K')}</kbd> to move the selection.
      </p>
      {/* An element only receives key events while it or a descendant has
          focus, so the list needs tabIndex. */}
      <ul ref={listRef} tabIndex={0} aria-label="Messages" className="list">
        <li className={selected === 1 ? 'selected' : undefined}>Message 1</li>
        <li className={selected === 2 ? 'selected' : undefined}>Message 2</li>
        <li className={selected === 3 ? 'selected' : undefined}>Message 3</li>
      </ul>
      <p role="status">Selected: Message {selected}</p>
    </section>
  )
}

function HintSection() {
  const formatForAria = useFormatForAria()
  const formatForDisplay = useFormatForDisplay()
  const [archived, setArchived] = useState(0)
  const [opened, setOpened] = useState(0)

  // The physical codes `[KeyA]` and `[KeyR]` match the keys, because Alt+A
  // and Alt+R type other characters on macOS.
  useHotkey('Alt+[KeyA]', () => setArchived((n) => n + 1))
  useHotkey('Alt+[KeyR]', () => setArchived((n) => n - 1), {
    enabled: archived > 0,
  })
  useHotkey(['G', 'A'], () => setOpened((n) => n + 1))

  // True while the user holds Alt, the modifier of an active Alt+A hotkey.
  // A hint only reports state and registers nothing.
  const showArchiveHint = useHotkeyHint('Alt+[KeyA]')
  const showRestoreHint = useHotkeyHint('Alt+[KeyR]')
  // True once the user presses G and pauses, until the sequence times out.
  const showOpenHint = useHotkeyHint(['G', 'A'])

  // Applies to every hint in the app. To save the setting, pass
  // `hotkeyHintMode` and `onHotkeyHintModeChange` to HotkeysProvider.
  const [hintMode, setHintMode] = useHotkeyHintMode()

  return (
    <section className="demo-section">
      <h2>Show hints when they help</h2>
      <p>
        Hold <kbd>{formatForDisplay('Alt')}</kbd>, or press{' '}
        <kbd>{formatForDisplay('G')}</kbd> and pause, to show the shortcuts on
        the buttons. The <code>aria-keyshortcuts</code> attribute doesn&apos;t
        change with the hint.
      </p>
      <label>
        Show hints{' '}
        <select
          value={hintMode}
          onChange={(e) => setHintMode(e.currentTarget.value as HotkeyHintMode)}
        >
          <option value="off">Never</option>
          <option value="matching">While I use a shortcut</option>
          <option value="active">Always, for shortcuts that work now</option>
          <option value="all">Always, for every shortcut</option>
        </select>
      </label>
      <div className="button-row">
        <button
          onClick={() => setArchived((n) => n + 1)}
          aria-keyshortcuts={formatForAria('Alt+[KeyA]')}
        >
          Archive{' '}
          {showArchiveHint && <kbd>{formatForDisplay('Alt+[KeyA]')}</kbd>}
        </button>
        <button
          disabled={archived === 0}
          onClick={() => setArchived((n) => n - 1)}
          aria-keyshortcuts={formatForAria('Alt+[KeyR]')}
        >
          Restore{' '}
          {showRestoreHint && <kbd>{formatForDisplay('Alt+[KeyR]')}</kbd>}
        </button>
        <button onClick={() => setOpened((n) => n + 1)}>
          Open archive{' '}
          {showOpenHint && <kbd>{formatForDisplay(['G', 'A'])}</kbd>}
        </button>
      </div>
      <p role="status">
        Archived: {archived}. Opened: {opened}
      </p>
    </section>
  )
}

function RightToLeftSection() {
  const formatForDisplay = useFormatForDisplay()
  const [previousPage, setPreviousPage] = useState(0)

  // A bracket shows the mirroring. The physical code `[BracketLeft]` matches
  // the key, because Alt+[ types a quote mark on macOS.
  useHotkey('Alt+[BracketLeft]', () => setPreviousPage((n) => n + 1))

  return (
    <section className="demo-section">
      <h2>Keep labels in order on right-to-left pages</h2>
      <p>
        Each row shows &quot;Previous page&quot; in Hebrew with the shortcut{' '}
        <kbd>{formatForDisplay('Alt+[BracketLeft]')}</kbd>. Without a fix, the
        browser reverses the label and mirrors the bracket.
      </p>
      <div className="hotkey-list">
        <div className="hotkey-row">
          <span className="caption">kbd without dir</span>
          <span dir="rtl" lang="he">
            הדף הקודם <kbd>{formatForDisplay('Alt+[BracketLeft]')}</kbd>
          </span>
        </div>
        <div className="hotkey-row">
          {/* dir="ltr" keeps the label in order where it has its own element. */}
          <span className="caption">kbd with dir=&quot;ltr&quot;</span>
          <span dir="rtl" lang="he">
            הדף הקודם{' '}
            <kbd dir="ltr">{formatForDisplay('Alt+[BracketLeft]')}</kbd>
          </span>
        </div>
        <div className="hotkey-row">
          <span className="caption">String without isolate</span>
          <span dir="rtl" lang="he">
            {`הדף הקודם ${formatForDisplay('Alt+[BracketLeft]')}`}
          </span>
        </div>
        <div className="hotkey-row">
          {/* A string, such as a placeholder or a translated message, can't
              hold a dir attribute. `isolate: true` wraps the label in the
              invisible characters U+2066 and U+2069, so the text around it
              can't reorder it. */}
          <span className="caption">String with isolate</span>
          <span dir="rtl" lang="he">
            {`הדף הקודם ${formatForDisplay('Alt+[BracketLeft]', { isolate: true })}`}
          </span>
        </div>
      </div>
      <p role="status">Previous page: {previousPage}</p>
    </section>
  )
}

function DialogSection() {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [escapes, setEscapes] = useState(0)

  // A page-level Escape hotkey. While focus is inside an open modal
  // `<dialog>`, the library skips it, so Escape closes the dialog and this
  // callback doesn't run. Escape types no character, so it keeps working
  // while single-key shortcuts are off.
  useHotkey('Escape', () => setEscapes((n) => n + 1))

  return (
    <section className="demo-section">
      <h2>Let an open dialog handle Escape</h2>
      <p>
        Press Escape on the page, then open the dialog and press Escape again.
        The dialog closes and the page hotkey stays quiet.
      </p>
      <button
        onClick={() => {
          dialogRef.current?.showModal()
          setDialogOpen(true)
        }}
      >
        Open dialog
      </button>
      {/* The browser closes a modal dialog on Escape and fires `close`. */}
      <dialog
        ref={dialogRef}
        aria-labelledby="dialog-title"
        onClose={() => setDialogOpen(false)}
      >
        <h3 id="dialog-title">Dialog</h3>
        <p>Press Escape to close this dialog.</p>
        <button onClick={() => dialogRef.current?.close()}>Close</button>
      </dialog>
      <p role="status">
        Dialog {dialogOpen ? 'open' : 'closed'}. Page Escape: {escapes}
      </p>
    </section>
  )
}

// TanStackDevtools as sibling of App to avoid Preact hook errors when hotkeys update state
const devtoolsPlugins = [hotkeysDevtoolsPlugin()]

render(
  <>
    <App />
    <TanStackDevtools plugins={devtoolsPlugins} />
  </>,
  document.getElementById('root')!,
)
