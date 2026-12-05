import { TanStackDevtools } from '@tanstack/preact-devtools'
import {
  HotkeysProvider,
  useFormatForDisplay,
  useHotkey,
  useKeyboardLayout,
} from '@tanstack/preact-hotkeys'
import { hotkeysDevtoolsPlugin } from '@tanstack/preact-hotkeys-devtools'
import { Fragment, render } from 'preact'
import { useState } from 'preact/hooks'
import type { GermanKeys, UsKeys } from '@tanstack/preact-hotkeys'
import './index.css'

// Hotkey strings accept the keys that US and German keyboards type. Without
// this, only US keys type-check, and `Mod+Ö` is an error. This changes types
// only: matching works the same with or without it.
declare module '@tanstack/preact-hotkeys' {
  interface Register {
    keys: UsKeys | GermanKeys
  }
}

function App() {
  // Labels physical keys such as `[KeyW]` with the character the user's
  // keyboard layout types there, once the browser reports the layout.
  const formatForDisplay = useFormatForDisplay()
  // The browser's layout as a map from physical code to character, such as
  // KeyQ to 'a' on French AZERTY. `null` until it loads, and always `null`
  // in Firefox and Safari, which don't report a layout.
  const layoutMap = useKeyboardLayout()
  const [germanFired, setGermanFired] = useState('none')
  const [everyLayoutFired, setEveryLayoutFired] = useState('none')
  const [physicalFired, setPhysicalFired] = useState('none')

  // These type-check because German keys are registered above.
  useHotkey('Mod+Ö', () => setGermanFired('Toggle comment'))
  useHotkey('Mod+Shift+Ä', () => setGermanFired('Add annotation'))
  useHotkey('ß', () => setGermanFired('Toggle sidebar'))
  useHotkey('§', () => setGermanFired('Show sections'))

  // A to Z, 0 to 9, named keys, and physical codes type-check under every
  // registration. Letters match by the character typed, so Mod+K fires on
  // the key labeled K on any Latin layout.
  useHotkey('Mod+K', () => setEveryLayoutFired('Open command palette'))
  useHotkey('Mod+Enter', () => setEveryLayoutFired('Send'))
  useHotkey('Escape', () => setEveryLayoutFired('Dismiss'))

  // A physical code in brackets matches a key position, not a character.
  // `[KeyW]` is the key at the US W position, which types Z on French
  // AZERTY, so WASD movement stays in the same place on every keyboard.
  useHotkey('[KeyW]', () => setPhysicalFired('Move up'))
  useHotkey('[KeyA]', () => setPhysicalFired('Move left'))
  useHotkey('[KeyS]', () => setPhysicalFired('Move down'))
  useHotkey('[KeyD]', () => setPhysicalFired('Move right'))
  // Mod+Z would undo in a focused text field. The US Z position types Y on
  // German QWERTZ, so the label reads Ctrl+Y there.
  useHotkey('Mod+[KeyZ]', () => setPhysicalFired('Undo'))

  return (
    <div className="app">
      <header>
        <h1>Keyboard Layouts</h1>
        <p>
          Type hotkeys with keys from other layouts, match keys by position, and
          label them with the characters on the user&apos;s keyboard.
        </p>
      </header>

      <main>
        <section className="demo-section">
          <h2>German keys</h2>
          <p className="note">
            Switch your keyboard layout to German to press these.
          </p>
          <div className="hotkey-list">
            <div className="hotkey-row">
              <kbd>{formatForDisplay('Mod+Ö')}</kbd> Toggle comment
            </div>
            <div className="hotkey-row">
              <kbd>{formatForDisplay('Mod+Shift+Ä')}</kbd> Add annotation
            </div>
            <div className="hotkey-row">
              <kbd>{formatForDisplay('ß')}</kbd> Toggle sidebar
            </div>
            <div className="hotkey-row">
              <kbd>{formatForDisplay('§')}</kbd> Show sections
            </div>
          </div>
          <p role="status">Last fired: {germanFired}</p>
        </section>

        <section className="demo-section">
          <h2>Keys on every layout</h2>
          <div className="hotkey-list">
            <div className="hotkey-row">
              <kbd>{formatForDisplay('Mod+K')}</kbd> Open command palette
            </div>
            <div className="hotkey-row">
              <kbd>{formatForDisplay('Mod+Enter')}</kbd> Send
            </div>
            <div className="hotkey-row">
              <kbd>{formatForDisplay('Escape')}</kbd> Dismiss
            </div>
          </div>
          <p role="status">Last fired: {everyLayoutFired}</p>
        </section>

        <section className="demo-section">
          <h2>Physical keys</h2>
          <p className="note">
            These labels show the characters on your keyboard. On French AZERTY,
            the movement keys read Z Q S D.
          </p>
          <div className="hotkey-list">
            <div className="hotkey-row">
              <kbd>{formatForDisplay('[KeyW]')}</kbd> Move up
            </div>
            <div className="hotkey-row">
              <kbd>{formatForDisplay('[KeyA]')}</kbd> Move left
            </div>
            <div className="hotkey-row">
              <kbd>{formatForDisplay('[KeyS]')}</kbd> Move down
            </div>
            <div className="hotkey-row">
              <kbd>{formatForDisplay('[KeyD]')}</kbd> Move right
            </div>
            <div className="hotkey-row">
              <kbd>{formatForDisplay('Mod+[KeyZ]')}</kbd> Undo
            </div>
          </div>
          <p role="status">Last fired: {physicalFired}</p>
        </section>

        <section className="demo-section">
          <h2>On-screen keyboard</h2>
          <p className="note">
            {layoutMap
              ? 'The top letter row of your keyboard layout.'
              : 'No layout from the browser, so this is the US top row.'}
          </p>
          <p role="status">
            Top row:{' '}
            {[
              'KeyQ',
              'KeyW',
              'KeyE',
              'KeyR',
              'KeyT',
              'KeyY',
              'KeyU',
              'KeyI',
              'KeyO',
              'KeyP',
            ].map((code) => (
              // Falls back to the US letter, the code without `Key`.
              <Fragment key={code}>
                <kbd>
                  {(layoutMap?.get(code) ?? code.slice(3)).toUpperCase()}
                </kbd>{' '}
              </Fragment>
            ))}
          </p>
        </section>

        {/* `keyboardLayout: false` stops labels in this provider from asking
            the browser for the layout. Without it, a label with no
            `layoutMap` shows the browser's layout, as above. */}
        <HotkeysProvider defaultOptions={{ keyboardLayout: false }}>
          <OwnLayout />
        </HotkeysProvider>
      </main>
    </div>
  )
}

function OwnLayout() {
  // Under the provider above, so it never reads the browser's layout.
  const formatForDisplay = useFormatForDisplay()
  const [layout, setLayout] = useState('us')

  // Any `{ get(code) }` object works as a layout map. Codes it leaves out
  // keep their US label.
  const layoutMap =
    layout === 'fr'
      ? new Map([
          ['KeyQ', 'a'],
          ['KeyA', 'q'],
          ['KeyW', 'z'],
          ['KeyZ', 'w'],
        ])
      : layout === 'de'
        ? new Map([
            ['KeyY', 'z'],
            ['KeyZ', 'y'],
          ])
        : undefined

  return (
    <section className="demo-section">
      <h2>Supply your own layout</h2>
      <p className="note">
        When your app stores the user&apos;s layout, pass it as{' '}
        <code>layoutMap</code>. These are the physical keys from above. This
        section&apos;s provider sets <code>keyboardLayout: false</code>, so US
        QWERTY shows US keys whatever your keyboard is.
      </p>
      <label>
        Keyboard layout{' '}
        <select
          value={layout}
          onChange={(e) => setLayout(e.currentTarget.value)}
        >
          <option value="us">US QWERTY</option>
          <option value="fr">French AZERTY</option>
          <option value="de">German QWERTZ</option>
        </select>
      </label>
      <p role="status">
        Move: {formatForDisplay('[KeyW]', { layoutMap })}{' '}
        {formatForDisplay('[KeyA]', { layoutMap })}{' '}
        {formatForDisplay('[KeyS]', { layoutMap })}{' '}
        {formatForDisplay('[KeyD]', { layoutMap })}. Undo:{' '}
        {formatForDisplay('Mod+[KeyZ]', { layoutMap })}
      </p>
    </section>
  )
}

// TanStackDevtools as sibling of App to avoid Preact hook errors when hotkeys update state
const devtoolsPlugins = [hotkeysDevtoolsPlugin()]

render(
  <HotkeysProvider>
    <App />
    <TanStackDevtools plugins={devtoolsPlugins} />
  </HotkeysProvider>,
  document.getElementById('root')!,
)
