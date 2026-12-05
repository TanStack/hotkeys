import { createContext, createRoot, useCallback, useContext, useState } from 'octane'

import {
  HotkeysProvider,
  useFormatForDisplay,
  useHotkey,
} from '@tanstack/octane-hotkeys'

import type { HotkeysProviderProps } from '@tanstack/octane-hotkeys'

import './index.css'

// Every hotkey below is a plain `useHotkey` call with no `scope` option. It
// registers in the scope of the nearest `HotkeysProvider` that sets one.

interface Entry {
  id: number
  scope: string
  message: string
}

interface Activity {
  entries: Array<Entry>
  log: (scope: string, message: string) => void
  clear: () => void
}

const ActivityContext = createContext<Activity>({
  entries: [],
  log: () => {},
  clear: () => {},
})

let nextEntryId = 0

function App() @{
  const [entries, setEntries] = useState<Array<Entry>>([])
  const log = useCallback((scope: string, message: string) => {
    setEntries((prev) =>
      [{ id: nextEntryId++, scope, message }, ...prev].slice(0, 20),
    )
  }, [])
  const clear = useCallback(() => setEntries([]), [])
  <HotkeysProvider>
    <ActivityContext value={{ entries, log, clear }}>
      <div className="app">
        <header>
          <h1>Hotkey scopes</h1>
          <p>
            Each nested <code>HotkeysProvider</code> with a <code>scope</code>{' '}
            is a scope. Its hotkeys fire while it is mounted and enabled. Open
            the hotkeys devtools to see which scopes are active, suspended, or
            allowed.
          </p>
        </header>
        <ScopeFrame>
          <HotkeysProvider scope="palette">
            <ScopeFrame scope="palette"><Palette /></ScopeFrame>
          </HotkeysProvider>
          <HotkeysProvider scope="document">
            <ScopeFrame scope="document"><NestedDemo /></ScopeFrame>
          </HotkeysProvider>
          <HotkeysProvider scope="mail">
            <ScopeFrame scope="mail"><TabsDemo /></ScopeFrame>
          </HotkeysProvider>
          <HotkeysProvider scope="settings">
            <ScopeFrame scope="settings"><DialogDemo /></ScopeFrame>
          </HotkeysProvider>
          <ActivityLog />
        </ScopeFrame>
      </div>
    </ActivityContext>
  </HotkeysProvider>
}

// ---------------------------------------------------------------------------
// Providers drawn as boxes
// ---------------------------------------------------------------------------

/** A box labeled with its provider's props. Render it inside the provider. */
function ScopeFrame({
  scope = 'global',
  exclusive,
  enabled,
  children,
}: Pick<HotkeysProviderProps, 'scope' | 'exclusive' | 'enabled'> & {
  children?: unknown
}) @{
  const attributes = [
    scope !== 'global' && `scope="${scope}"`,
    exclusive &&
      `exclusive${exclusive === true ? '' : `={{ allow: [${exclusive.allow.map((s) => `'${s}'`).join(', ')}] }}`}`,
    enabled !== undefined && `enabled={${enabled}}`,
  ].filter(Boolean)
  <fieldset
    className="scope-frame"
    data-exclusive={String(!!exclusive)}
    data-enabled={String(enabled !== false)}
  >
    <legend>
      <code>{`<HotkeysProvider${attributes.map((a) => ` ${a}`).join('')}>`}</code>
    </legend>
    {children}
  </fieldset>
}

// ---------------------------------------------------------------------------
// A hotkey in its own scope, so a dialog can allow just this one
// ---------------------------------------------------------------------------

function Palette() @{
  const formatForDisplay = useFormatForDisplay()
  const { log } = useContext(ActivityContext)
  const [opened, setOpened] = useState(0)
  useHotkey('Mod+K', () => {
    setOpened((n) => n + 1)
    log('palette', 'Command palette opened')
  })
  <section className="demo-section">
    <h2>Command palette</h2>
    <p>
      <kbd>{formatForDisplay('Mod+K')}</kbd> lives in its own <code>palette</code> scope, so an
      exclusive dialog can allow it without allowing everything else.
    </p>
    <div className="counter">
      Opened {opened} {opened === 1 ? 'time' : 'times'}
    </div>
  </section>
}

// ---------------------------------------------------------------------------
// Nested scopes beat their ancestors
// ---------------------------------------------------------------------------

function NestedDemo() @{
  const formatForDisplay = useFormatForDisplay()
  const { log } = useContext(ActivityContext)
  const [showComments, setShowComments] = useState(true)
  useHotkey('Mod+S', () => log('document', 'Document saved'))
  <section className="demo-section">
    <h2>Nested scopes</h2>
    <p>
      The document and its comment box both register <kbd>{formatForDisplay('Mod+S')}</kbd>.
      The comment box is nested, so it wins while it is mounted. Hide it and
      the document handles the key again.
    </p>
    <label>
      <input
        type="checkbox"
        checked={showComments}
        onInput={(e) => setShowComments(e.currentTarget.checked)}
      />{' '}
      Show comment box
    </label>
    @if (showComments) {
      <HotkeysProvider scope="comments">
        <ScopeFrame scope="comments"><CommentBox /></ScopeFrame>
      </HotkeysProvider>
    }
  </section>
}

function CommentBox() @{
  const { log } = useContext(ActivityContext)
  const [comments, setComments] = useState(0)
  useHotkey('Mod+S', () => {
    setComments((n) => n + 1)
    log('comments', 'Comment posted')
  })
  <div className="panel">
    <strong>Comments</strong>
    <p>{comments} posted</p>
  </div>
}

// ---------------------------------------------------------------------------
// enabled turns a scope off without unmounting it
// ---------------------------------------------------------------------------

function TabsDemo() @{
  const formatForDisplay = useFormatForDisplay()
  const [current, setCurrent] = useState('Inbox')
  useHotkey('Alt+[Digit1]', () => setCurrent('Inbox'))
  useHotkey('Alt+[Digit2]', () => setCurrent('Archive'))
  useHotkey('Alt+[Digit3]', () => setCurrent('Spam'))
  <section className="demo-section">
    <h2>Enabled scopes</h2>
    <p>
      All three folders stay mounted and register <kbd>{formatForDisplay('Alt+N')}</kbd>. Only
      the selected folder's provider is <code>enabled</code>, so the key adds
      to that one. Switch with <kbd>{formatForDisplay('Alt+1')}</kbd>, <kbd>{formatForDisplay('Alt+2')}</kbd>,
      and <kbd>{formatForDisplay('Alt+3')}</kbd>.
    </p>
    <div className="folders">
      <HotkeysProvider scope="inbox" enabled={current === 'Inbox'}>
        <ScopeFrame scope="inbox" enabled={current === 'Inbox'}>
          <FolderPane
            name="Inbox"
            current={current === 'Inbox'}
            onSelect={() => setCurrent('Inbox')}
          />
        </ScopeFrame>
      </HotkeysProvider>
      <HotkeysProvider scope="archive" enabled={current === 'Archive'}>
        <ScopeFrame scope="archive" enabled={current === 'Archive'}>
          <FolderPane
            name="Archive"
            current={current === 'Archive'}
            onSelect={() => setCurrent('Archive')}
          />
        </ScopeFrame>
      </HotkeysProvider>
      <HotkeysProvider scope="spam" enabled={current === 'Spam'}>
        <ScopeFrame scope="spam" enabled={current === 'Spam'}>
          <FolderPane
            name="Spam"
            current={current === 'Spam'}
            onSelect={() => setCurrent('Spam')}
          />
        </ScopeFrame>
      </HotkeysProvider>
    </div>
  </section>
}

function FolderPane({
  name,
  current,
  onSelect,
}: {
  name: string
  current: boolean
  onSelect: () => void
}) @{
  const { log } = useContext(ActivityContext)
  const [items, setItems] = useState(0)
  useHotkey('Alt+[KeyN]', () => {
    setItems((n) => n + 1)
    log(name.toLowerCase(), `Added to ${name}`)
  })
  <button className="panel folder" data-current={String(current)} onClick={onSelect}>
    <strong>{name}</strong>
    <span>{items} items</span>
  </button>
}

// ---------------------------------------------------------------------------
// exclusive suspends every other scope, except the ones it allows
// ---------------------------------------------------------------------------

const allowOptions = ['global', 'palette'] as const

function DialogDemo() @{
  const formatForDisplay = useFormatForDisplay()
  const { log } = useContext(ActivityContext)
  const [open, setOpen] = useState(false)
  const [allow, setAllow] = useState<Array<string>>(['palette'])
  useHotkey('Alt+[KeyD]', () => setOpen(true))
  const exclusive = allow.length > 0 ? { allow } : true
  <section className="demo-section">
    <h2>Exclusive scopes</h2>
    <p>
      An exclusive provider suspends every other scope while it is mounted,
      including <code>global</code>. Scopes nested inside it keep working. List
      scopes in <code>allow</code> to keep them working too.
    </p>
    <fieldset>
      <legend>Allow while the dialog is open</legend>
      @for (const scope of allowOptions; key scope) {
        <label>
          <input
            type="checkbox"
            checked={allow.includes(scope)}
            onInput={(e) => {
              const checked = e.currentTarget.checked
              setAllow((prev) =>
                checked ? [...prev, scope] : prev.filter((s) => s !== scope),
              )
            }}
          />{' '}
          <code>{scope}</code>
        </label>
      }
    </fieldset>
    <button onClick={() => setOpen(true)}>
      Open dialog <kbd>{formatForDisplay('Alt+D')}</kbd>
    </button>
    @if (open) {
      <HotkeysProvider scope="dialog" exclusive={exclusive}>
        <Dialog
          exclusive={exclusive}
          onClose={() => setOpen(false)}
          onSave={() => {
            log('dialog', 'Dialog saved')
            setOpen(false)
          }}
        />
      </HotkeysProvider>
    }
  </section>
}

function Dialog({
  exclusive,
  onClose,
  onSave,
}: {
  exclusive: HotkeysProviderProps['exclusive']
  onClose: () => void
  onSave: () => void
}) @{
  const formatForDisplay = useFormatForDisplay()
  useHotkey('Escape', onClose)
  useHotkey('Mod+S', onSave)
  <div className="backdrop" onClick={onClose}>
    <div
      className="dialog"
      role="dialog"
      aria-modal="true"
      aria-label="Exclusive dialog"
      onClick={(e) => e.stopPropagation()}
    >
      <ScopeFrame scope="dialog" exclusive={exclusive}>
        <h2>Exclusive dialog</h2>
        <p>
          <kbd>{formatForDisplay('Mod+S')}</kbd> saves this dialog instead of the document.{' '}
          <kbd>{formatForDisplay('Escape')}</kbd> closes it. The folder hotkeys are suspended,
          and so is anything you did not allow above.
        </p>
        <HotkeysProvider scope="dialog-steps">
          <ScopeFrame scope="dialog-steps"><Steps /></ScopeFrame>
        </HotkeysProvider>
        <div className="actions">
          <button className="secondary" onClick={onClose}>Cancel</button>
          <button onClick={onSave}>Save</button>
        </div>
      </ScopeFrame>
    </div>
  </div>
}

/** Nested in the exclusive scope, so it stays active without being allowed. */
function Steps() @{
  const formatForDisplay = useFormatForDisplay()
  const { log } = useContext(ActivityContext)
  const [step, setStep] = useState(1)
  useHotkey('Alt+[KeyN]', () => {
    setStep((n) => (n % 3) + 1)
    log('dialog-steps', 'Next step')
  })
  <div className="panel">
    Step {step} of 3. <kbd>{formatForDisplay('Alt+N')}</kbd> moves to the next step. It is in
    the nested <code>dialog-steps</code> scope, so it still works, and it takes
    the key from the suspended folders.
  </div>
}

// ---------------------------------------------------------------------------
// Activity log
// ---------------------------------------------------------------------------

/** Registered under the root provider, so it is in the `global` scope. */
function ActivityLog() @{
  const formatForDisplay = useFormatForDisplay()
  const { entries, clear } = useContext(ActivityContext)
  useHotkey('Alt+[KeyL]', clear)
  <section className="demo-section">
    <h2>Activity</h2>
    <p>
      <kbd>{formatForDisplay('Alt+L')}</kbd> clears the log. It is registered under the root
      provider, so it is in the <code>global</code> scope.
    </p>
    <div className="log">
      @if (entries.length === 0) { <div className="hint">Press a hotkey above.</div> }
      @for (const entry of entries; key entry.id) {
        <div className="log-entry">
          <code className="log-scope">{entry.scope}</code>
          {entry.message}
        </div>
      }
    </div>
  </section>
}

const root = createRoot(document.getElementById('root')!)
root.render(App)
import.meta.hot?.dispose(() => root.unmount())
