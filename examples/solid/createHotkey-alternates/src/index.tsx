import { render } from '@solidjs/web'
import { TanStackDevtools } from '@tanstack/solid-devtools'
import {
  HotkeysProvider,
  createFormatForDisplay,
  createHotkey,
  createHotkeys,
  defineAppHotkeys,
  detectPlatform,
  resolveHotkeyAlternates,
  useAppHotkeys,
  useCustomHotkeys,
} from '@tanstack/solid-hotkeys'
import { hotkeysDevtoolsPlugin } from '@tanstack/solid-hotkeys-devtools'
import { For, Show, createSignal } from 'solid-js'
import './index.css'
import type { Hotkey, HotkeyPlatform } from '@tanstack/solid-hotkeys'

const devtoolsPlugins = [hotkeysDevtoolsPlugin()]

const appHotkeys = defineAppHotkeys({
  'help.open': {
    hotkey: { default: '?', alternates: ['F1'] },
    meta: { name: 'Open help' },
  },
})

function App(props: { platform: HotkeyPlatform }) {
  // Formats for the provider's platform.
  const formatForDisplay = createFormatForDisplay()
  const [lastFired, setLastFired] = createSignal<string | null>(null)

  // `context.hotkey` is the hotkey that fired: the first one or an alternate.
  const fire = (action: string, hotkey: Hotkey) =>
    setLastFired(
      `${action} fired from ${formatForDisplay(hotkey, { sequenceSeparator: ' then ' })}`,
    )

  // A platform replaces `default`.
  createHotkey({ default: 'Delete', mac: 'Mod+Backspace' }, (_event, context) =>
    fire('Delete item', context.hotkey),
  )
  createHotkey({ default: 'F3', mac: 'Mod+G' }, (_event, context) =>
    fire('Find next', context.hotkey),
  )

  // `null` leaves a platform without a hotkey.
  createHotkey({ default: null, mac: 'Mod+,' }, (_event, context) =>
    fire('Preferences', context.hotkey),
  )
  createHotkey({ default: 'Alt+Enter', mac: null }, (_event, context) =>
    fire('Properties', context.hotkey),
  )

  // `alternates` adds hotkeys. All of them fire the callback.
  createHotkey(
    { default: 'Space', alternates: ['K', 'MediaPlayPause'] },
    (_event, context) => fire('Play or pause', context.hotkey),
  )

  // An alternate can be a chord string, a chord object, or a sequence. The
  // hotkeys mix chords and a sequence, so both kinds' options are accepted.
  createHotkey(
    {
      default: 'Mod+K',
      alternates: ['/', { key: 'F', mod: true, shift: true }, ['G', 'S']],
    },
    (_event, context) => fire('Open search', context.hotkey),
    { timeout: 800, requireReset: true },
  )

  // An alternate can differ by platform. Windows and Linux take either
  // hotkey, and macOS takes only Mod+Shift+Z.
  createHotkey(
    {
      default: 'Mod+Y',
      mac: 'Mod+Shift+Z',
      alternates: [{ default: 'Mod+Shift+Z', mac: null }],
    },
    (_event, context) => fire('Redo', context.hotkey),
  )

  // An array in `alternates` is a sequence, so these two differ.
  createHotkey({ default: 'X', alternates: ['Q', 'W'] }, (_event, context) =>
    fire('Two alternates', context.hotkey),
  )
  createHotkey({ default: 'Z', alternates: [['Q', 'E']] }, (_event, context) =>
    fire('One sequence', context.hotkey),
  )

  // `createHotkeys` takes the same objects.
  createHotkeys([
    {
      hotkey: { default: 'Mod+=', alternates: ['Mod+[NumpadAdd]'] },
      callback: (_event, context) => fire('Zoom in', context.hotkey),
    },
    {
      hotkey: { default: 'Mod+-', alternates: ['Mod+[NumpadSubtract]'] },
      callback: (_event, context) => fire('Zoom out', context.hotkey),
    },
  ])

  // App hotkeys take them too. A custom hotkey replaces the whole object.
  const currentAppHotkeys = useAppHotkeys()
  const helpHotkey = () => currentAppHotkeys()['help.open']
  const { setCustomHotkey, resetCustomHotkey } = useCustomHotkeys()
  createHotkey(helpHotkey, (_event, context) =>
    fire('Open help', context.hotkey),
  )

  return (
    <main>
      <div role="status" class={lastFired() ? 'info-box success' : 'info-box'}>
        {lastFired() ?? 'Press any hotkey from the tables below.'}
      </div>

      <section class="demo-section">
        <h2>A hotkey per platform</h2>
        <p>
          <code>default</code> is the hotkey. <code>mac</code>,{' '}
          <code>windows</code>, and <code>linux</code> replace it on that
          platform, so the default does not fire there.
        </p>
        <table class="shortcut-table">
          <thead>
            <tr>
              <th>Action</th>
              <th>Hotkey</th>
              <th>Written as</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Delete item</td>
              <td>
                <kbd>
                  {formatForDisplay({
                    default: 'Delete',
                    mac: 'Mod+Backspace',
                  })}
                </kbd>
              </td>
              <td class="source">{`{ default: 'Delete', mac: 'Mod+Backspace' }`}</td>
            </tr>
            <tr>
              <td>Find next</td>
              <td>
                <kbd>{formatForDisplay({ default: 'F3', mac: 'Mod+G' })}</kbd>
              </td>
              <td class="source">{`{ default: 'F3', mac: 'Mod+G' }`}</td>
            </tr>
          </tbody>
        </table>
      </section>

      <section class="demo-section">
        <h2>A hotkey on some platforms only</h2>
        <p>
          <code>null</code> leaves a platform without a hotkey, and nothing
          registers there. <code>formatForDisplay</code> returns an empty string
          for it. <code>default</code> is required, so a platform is never left
          out by accident.
        </p>
        <table class="shortcut-table">
          <thead>
            <tr>
              <th>Action</th>
              <th>Hotkey</th>
              <th>Written as</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Preferences</td>
              <td>
                <kbd>
                  {formatForDisplay({ default: null, mac: 'Mod+,' }) || 'None'}
                </kbd>
              </td>
              <td class="source">{`{ default: null, mac: 'Mod+,' }`}</td>
            </tr>
            <tr>
              <td>Properties</td>
              <td>
                <kbd>
                  {formatForDisplay({ default: 'Alt+Enter', mac: null }) ||
                    'None'}
                </kbd>
              </td>
              <td class="source">{`{ default: 'Alt+Enter', mac: null }`}</td>
            </tr>
          </tbody>
        </table>
      </section>

      <section class="demo-section">
        <h2>Alternates</h2>
        <p>
          <code>alternates</code> lists more hotkeys for the same action. Each
          one is a chord string, a chord object, or a sequence.{' '}
          <code>formatForDisplay</code> shows the first hotkey, or every hotkey
          when you pass <code>alternatesSeparator</code>.{' '}
          <code>resolveHotkeyAlternates</code> returns the alternates, to format
          each one yourself.
        </p>
        <table class="shortcut-table">
          <thead>
            <tr>
              <th>Action</th>
              <th>Hotkey</th>
              <th>Alternates</th>
              <th>Written as</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Play or pause</td>
              <td>
                <kbd>
                  {formatForDisplay({
                    default: 'Space',
                    alternates: ['K', 'MediaPlayPause'],
                  })}
                </kbd>
              </td>
              <td>
                <For
                  each={resolveHotkeyAlternates(
                    { default: 'Space', alternates: ['K', 'MediaPlayPause'] },
                    props.platform,
                  )}
                >
                  {(alternate) => <kbd>{formatForDisplay(alternate)}</kbd>}
                </For>
              </td>
              <td class="source">{`{ default: 'Space', alternates: ['K', 'MediaPlayPause'] }`}</td>
            </tr>
            <tr>
              <td>Open search</td>
              <td>
                <kbd>
                  {formatForDisplay({
                    default: 'Mod+K',
                    alternates: [
                      '/',
                      { key: 'F', mod: true, shift: true },
                      ['G', 'S'],
                    ],
                  })}
                </kbd>
              </td>
              <td>
                <For
                  each={resolveHotkeyAlternates(
                    {
                      default: 'Mod+K',
                      alternates: [
                        '/',
                        { key: 'F', mod: true, shift: true },
                        ['G', 'S'],
                      ],
                    },
                    props.platform,
                  )}
                >
                  {(alternate) => (
                    <kbd>
                      {formatForDisplay(alternate, {
                        sequenceSeparator: ' then ',
                      })}
                    </kbd>
                  )}
                </For>
              </td>
              <td class="source">{`{
  default: 'Mod+K',
  alternates: [
    '/',
    { key: 'F', mod: true, shift: true },
    ['G', 'S'],
  ],
}`}</td>
            </tr>
          </tbody>
        </table>
      </section>

      <section class="demo-section">
        <h2>Alternates per platform</h2>
        <p>
          An alternate can be an object with a <code>default</code> and
          platforms. It resolves the same way as the first hotkey. Switch the
          platform above to see the alternate come and go.
        </p>
        <table class="shortcut-table">
          <thead>
            <tr>
              <th>Action</th>
              <th>Hotkey</th>
              <th>Alternates</th>
              <th>Written as</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Redo</td>
              <td>
                <kbd>
                  {formatForDisplay({ default: 'Mod+Y', mac: 'Mod+Shift+Z' })}
                </kbd>
              </td>
              <td>
                <For
                  each={resolveHotkeyAlternates(
                    {
                      default: 'Mod+Y',
                      mac: 'Mod+Shift+Z',
                      alternates: [{ default: 'Mod+Shift+Z', mac: null }],
                    },
                    props.platform,
                  )}
                >
                  {(alternate) => <kbd>{formatForDisplay(alternate)}</kbd>}
                </For>
              </td>
              <td class="source">{`{
  default: 'Mod+Y',
  mac: 'Mod+Shift+Z',
  alternates: [{ default: 'Mod+Shift+Z', mac: null }],
}`}</td>
            </tr>
          </tbody>
        </table>
      </section>

      <section class="demo-section">
        <h2>Two alternates or one sequence</h2>
        <p>
          An array in <code>alternates</code> is a sequence. The first row fires
          from <kbd>X</kbd>, <kbd>Q</kbd>, or <kbd>W</kbd>. The second fires
          from <kbd>Z</kbd>, or from <kbd>Q</kbd> then <kbd>E</kbd>.
        </p>
        <table class="shortcut-table">
          <thead>
            <tr>
              <th>Action</th>
              <th>Written as</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Two alternates</td>
              <td class="source">{`{ default: 'X', alternates: ['Q', 'W'] }`}</td>
            </tr>
            <tr>
              <td>One sequence</td>
              <td class="source">{`{ default: 'Z', alternates: [['Q', 'E']] }`}</td>
            </tr>
          </tbody>
        </table>
      </section>

      <section class="demo-section">
        <h2>With createHotkeys</h2>
        <p>
          Each item's <code>hotkey</code> accepts the same objects. The
          alternates here name the numpad keys by position, and the labels use{' '}
          <code>alternatesSeparator</code> to list every hotkey.
        </p>
        <table class="shortcut-table">
          <thead>
            <tr>
              <th>Action</th>
              <th>Hotkey</th>
              <th>Written as</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Zoom in</td>
              <td>
                <kbd>
                  {formatForDisplay(
                    { default: 'Mod+=', alternates: ['Mod+[NumpadAdd]'] },
                    { alternatesSeparator: ' or ' },
                  )}
                </kbd>
              </td>
              <td class="source">{`{ default: 'Mod+=', alternates: ['Mod+[NumpadAdd]'] }`}</td>
            </tr>
            <tr>
              <td>Zoom out</td>
              <td>
                <kbd>
                  {formatForDisplay(
                    { default: 'Mod+-', alternates: ['Mod+[NumpadSubtract]'] },
                    { alternatesSeparator: ' or ' },
                  )}
                </kbd>
              </td>
              <td class="source">{`{ default: 'Mod+-', alternates: ['Mod+[NumpadSubtract]'] }`}</td>
            </tr>
          </tbody>
        </table>
      </section>

      <section class="demo-section">
        <h2>With app hotkeys</h2>
        <p>
          <code>defineAppHotkeys</code> accepts the same objects. A custom
          hotkey replaces the first hotkey and the alternates, so after you set
          one, <kbd>?</kbd> and <kbd>F1</kbd> stop working.
        </p>
        <table class="shortcut-table">
          <thead>
            <tr>
              <th>Action</th>
              <th>Hotkey</th>
              <th>Alternates</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Open help</td>
              <td>
                <kbd>
                  <Show when={helpHotkey().hotkey} fallback="Unassigned">
                    {(hotkey) => (
                      <>{formatForDisplay(hotkey()) || 'Unassigned'}</>
                    )}
                  </Show>
                </kbd>
              </td>
              <td>
                <For
                  each={resolveHotkeyAlternates(
                    helpHotkey().hotkey,
                    props.platform,
                  )}
                >
                  {(alternate) => <kbd>{formatForDisplay(alternate)}</kbd>}
                </For>
              </td>
            </tr>
          </tbody>
        </table>
        <p>
          <button onClick={() => setCustomHotkey('help.open', 'H')}>
            Set the custom hotkey to H
          </button>
          <button onClick={() => resetCustomHotkey('help.open')}>
            Restore the default
          </button>
        </p>
      </section>

      <section class="demo-section">
        <h2>Usage</h2>
        <pre class="code-block">{`import { createHotkey } from '@tanstack/solid-hotkeys'

// A platform replaces the default
createHotkey({ default: 'Mod+Y', mac: 'Mod+Shift+Z' }, redo)

// macOS only
createHotkey({ default: null, mac: 'Mod+,' }, openPreferences)

// Alternates fire the same callback
createHotkey({ default: 'Space', alternates: ['K', 'MediaPlayPause'] }, togglePlay)

// An alternate can be a sequence
createHotkey({ default: 'Mod+K', alternates: ['/', ['G', 'S']] }, openSearch)

// An alternate can differ by platform
createHotkey(
  {
    default: 'Mod+Y',
    mac: 'Mod+Shift+Z',
    alternates: [{ default: 'Mod+Shift+Z', mac: null }],
  },
  redo,
)`}</pre>
      </section>
    </main>
  )
}

function Root() {
  const [platform, setPlatform] = createSignal(detectPlatform())

  return (
    <div class="app">
      <header>
        <h1>Platform hotkeys and alternates</h1>
        <p>
          Pass an object to <code>createHotkey</code> to give each platform its
          own hotkey, or to give one action more than one hotkey.
        </p>
        <div>
          <button
            aria-pressed={platform() === 'mac' ? 'true' : 'false'}
            onClick={() => setPlatform('mac')}
          >
            macOS
          </button>
          <button
            aria-pressed={platform() === 'windows' ? 'true' : 'false'}
            onClick={() => setPlatform('windows')}
          >
            Windows
          </button>
          <button
            aria-pressed={platform() === 'linux' ? 'true' : 'false'}
            onClick={() => setPlatform('linux')}
          >
            Linux
          </button>
        </div>
        <p>
          These buttons set the provider's platform, which resolves every hotkey
          object and label. <code>Mod</code> then means that platform's key:
          Command for macOS, Control for the others.
        </p>
      </header>

      {/* The provider's platform is reactive. A change registers every hotkey
          again and updates every label. */}
      <HotkeysProvider
        appHotkeys={appHotkeys}
        defaultOptions={{ platform: platform() }}
      >
        <App platform={platform()} />
      </HotkeysProvider>

      <TanStackDevtools plugins={devtoolsPlugins} />
    </div>
  )
}

render(() => <Root />, document.getElementById('root')!)
