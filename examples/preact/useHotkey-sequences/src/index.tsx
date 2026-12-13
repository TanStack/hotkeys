import { TanStackDevtools } from '@tanstack/preact-devtools'
import {
  HotkeysProvider,
  getHotkeyManager,
  useFormatForDisplay,
  useHotkey,
  useHotkeyHints,
  useHotkeyRegistrations,
} from '@tanstack/preact-hotkeys'
import { hotkeysDevtoolsPlugin } from '@tanstack/preact-hotkeys-devtools'
import { render } from 'preact'
import { useState } from 'preact/hooks'
import './index.css'

function App() {
  const formatForDisplay = useFormatForDisplay()
  const [lastCommand, setLastCommand] = useState('none')
  const [konamiCount, setKonamiCount] = useState(0)
  const [helloEnabled, setHelloEnabled] = useState(true)
  const [helloCount, setHelloCount] = useState(0)
  const [saveCount, setSaveCount] = useState(0)
  const [renameCount, setRenameCount] = useState(0)
  const [runTestsCount, setRunTestsCount] = useState(0)

  // An array is a sequence: press each step in order, within 1 second of the
  // step before it. `['D', 'D']` and `['D', 'W']` share a first step, and the
  // second key decides which one fires.
  // `meta.name` labels the hotkey in the list of next keys.
  useHotkey(['G', 'G'], () => setLastCommand('Go to top'), {
    meta: { name: 'Go to top' },
  })
  // A one-step array is a plain chord, the same as `'Shift+G'`.
  useHotkey(['Shift+G'], () => setLastCommand('Go to bottom'), {
    meta: { name: 'Go to bottom' },
  })
  useHotkey(['D', 'D'], () => setLastCommand('Delete line'), {
    meta: { name: 'Delete line' },
  })
  useHotkey(['Y', 'Y'], () => setLastCommand('Yank line'), {
    meta: { name: 'Yank line' },
  })
  useHotkey(['D', 'W'], () => setLastCommand('Delete word'), {
    meta: { name: 'Delete word' },
  })
  useHotkey(['C', 'I', 'W'], () => setLastCommand('Change inner word'), {
    meta: { name: 'Change inner word' },
  })

  // Sequences only: allow 1.5 seconds between steps instead of the default
  // 1 second. A longer gap clears the progress, and the next ArrowUp starts
  // over.
  useHotkey(
    ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown'],
    () => setKonamiCount((c) => c + 1),
    { meta: { name: 'Konami code' }, timeout: 1500 },
  )

  // While `enabled` is false, the sequence stays registered but doesn't
  // advance or fire, and H E L L O reach the page as plain keys. A sequence
  // of letters counts as a character-key shortcut, so give users a way to
  // turn it off.
  useHotkey(['H', 'E', 'L', 'L', 'O'], () => setHelloCount((c) => c + 1), {
    meta: { name: 'Hello' },
    enabled: helloEnabled,
  })

  // A 5 second timeout leaves time to click Reset progress between the two
  // presses of Z.
  useHotkey(['Z', 'Z'], () => setSaveCount((c) => c + 1), {
    meta: { name: 'Save and quit' },
    timeout: 5000,
  })

  // By default, a sequence whose first step types a character, such as
  // `['G', 'G']`, doesn't advance while focus is in a text field.
  // A sequence that starts with F2 still fires there, and the R that
  // finishes it doesn't type into the field.
  useHotkey(['F2', 'R'], () => setRenameCount((c) => c + 1), {
    meta: { name: 'Rename' },
  })

  // Each step is a chord. Shift can stay held between steps, and a Shift
  // press on its own doesn't reset progress. `[KeyR]` and `[KeyT]` name
  // physical keys, so the sequence fires on those positions on any layout.
  useHotkey(
    ['Shift+[KeyR]', 'Shift+[KeyT]'],
    () => setRunTestsCount((c) => c + 1),
    { meta: { name: 'Run tests' } },
  )

  // Every sequence's progress, from its registration. Show the one with the
  // most steps matched. matchedStepCount is 0 when a sequence is idle, and
  // resets on completion, a wrong key, or a timeout.
  const pending = useHotkeyRegistrations()
    .filter((reg) => reg.kind === 'sequence')
    .sort((a, b) => b.matchedStepCount - a.matchedStepCount)
    .at(0)
  const pendingKeys = pending?.matchedStepCount
    ? formatForDisplay(pending.hotkey.slice(0, pending.matchedStepCount))
    : 'none'

  // The hotkeys that the keys pressed so far can still finish. They show after
  // a pause, so a sequence typed at full speed shows nothing.
  const nextKeys = useHotkeyHints()

  return (
    <div className="app">
      <header>
        <h1>Sequences with useHotkey</h1>
        <p>
          Pass an array of chords to useHotkey to register a sequence, such as G
          then G in Vim. Each key must follow the previous one within the
          timeout.
        </p>
      </header>

      <main>
        <section className="demo-section">
          <h2>Vim-style commands</h2>
          <table className="sequence-table">
            <thead>
              <tr>
                <th>Keys</th>
                <th>Command</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  <kbd>{formatForDisplay(['G', 'G'])}</kbd>
                </td>
                <td>Go to top</td>
              </tr>
              <tr>
                <td>
                  <kbd>{formatForDisplay('Shift+G')}</kbd>
                </td>
                <td>Go to bottom</td>
              </tr>
              <tr>
                <td>
                  <kbd>{formatForDisplay(['D', 'D'])}</kbd>
                </td>
                <td>Delete line</td>
              </tr>
              <tr>
                <td>
                  <kbd>{formatForDisplay(['Y', 'Y'])}</kbd>
                </td>
                <td>Yank line</td>
              </tr>
              <tr>
                <td>
                  <kbd>{formatForDisplay(['D', 'W'])}</kbd>
                </td>
                <td>Delete word</td>
              </tr>
              <tr>
                <td>
                  <kbd>{formatForDisplay(['C', 'I', 'W'])}</kbd>
                </td>
                <td>Change inner word</td>
              </tr>
            </tbody>
          </table>
          <p role="status">Last command: {lastCommand}</p>
        </section>

        <section className="demo-section">
          <h2>Set the time between steps</h2>
          <p>
            Press{' '}
            <kbd>
              {formatForDisplay([
                'ArrowUp',
                'ArrowUp',
                'ArrowDown',
                'ArrowDown',
              ])}
            </kbd>{' '}
            with up to 1.5 seconds between keys.
          </p>
          <p role="status">Konami code: {konamiCount}</p>
        </section>

        <section className="demo-section">
          <h2>Turn a sequence on and off</h2>
          <label>
            <input
              type="checkbox"
              checked={helloEnabled}
              onChange={(e) => setHelloEnabled(e.currentTarget.checked)}
            />{' '}
            Enable the hello sequence
          </label>
          <p>
            Type <kbd>{formatForDisplay(['H', 'E', 'L', 'L', 'O'])}</kbd>.
          </p>
          <p role="status">Hello: {helloCount}</p>
        </section>

        <section className="demo-section">
          <h2>Show and reset progress</h2>
          <p>
            Press <kbd>{formatForDisplay('Z')}</kbd> once, then reset before the
            second <kbd>{formatForDisplay('Z')}</kbd>. Any other sequence in
            progress shows here too.
          </p>
          {/* A click isn't a key press, so it can't cancel a sequence the way
              a wrong key does. resetSequenceProgress clears every sequence
              in progress. */}
          <button
            type="button"
            onClick={() => getHotkeyManager().resetSequenceProgress()}
          >
            Reset progress
          </button>
          <p role="status">
            Pending: {pendingKeys}, Save and quit: {saveCount}
          </p>
        </section>

        <section className="demo-section">
          <h2>Show what to press next</h2>
          <p>
            Press <kbd>{formatForDisplay('G')}</kbd>,{' '}
            <kbd>{formatForDisplay('D')}</kbd>, or{' '}
            <kbd>{formatForDisplay('C')}</kbd>, then pause. The list shows the
            shortcuts that can follow, until the sequence times out.
          </p>
          <ul aria-label="Next keys">
            {nextKeys.map((hint) => (
              <li key={hint.id}>
                <kbd>{formatForDisplay(hint.hotkey)}</kbd>{' '}
                {hint.options.meta?.name}
              </li>
            ))}
          </ul>
        </section>

        <section className="demo-section">
          <h2>Typing in a text field</h2>
          <p>
            Type <kbd>{formatForDisplay(['G', 'G'])}</kbd> in the field: it
            types text and doesn't go to top. Press{' '}
            <kbd>{formatForDisplay(['F2', 'R'])}</kbd> in the field to rename.
          </p>
          <label>
            Notes <input type="text" className="demo-input" />
          </label>
          <p role="status">Rename: {renameCount}</p>
        </section>

        <section className="demo-section">
          <h2>Hold Shift between steps</h2>
          <p>
            Press{' '}
            <kbd>{formatForDisplay(['Shift+[KeyR]', 'Shift+[KeyT]'])}</kbd>.
            Shift can stay down between the two keys.
          </p>
          <p role="status">Run tests: {runTestsCount}</p>
        </section>
      </main>
    </div>
  )
}

// TanStackDevtools as sibling of App to avoid Preact hook errors when hotkeys update state
const devtoolsPlugins = [hotkeysDevtoolsPlugin()]

// To change the default timeout for every sequence, pass
// `defaultOptions={{ hotkey: { timeout: 1500 } }}` to HotkeysProvider.
render(
  <HotkeysProvider>
    <App />
    <TanStackDevtools plugins={devtoolsPlugins} />
  </HotkeysProvider>,
  document.getElementById('root')!,
)
