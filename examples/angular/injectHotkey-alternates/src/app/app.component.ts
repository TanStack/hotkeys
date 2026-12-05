import { Component, Injectable, inject, signal } from '@angular/core'
import {
  defineAppHotkeys,
  detectPlatform,
  injectAppHotkeys,
  injectCustomHotkeys,
  injectFormatForDisplay,
  injectHotkey,
  injectHotkeys,
  provideHotkeys,
  resolveHotkeyAlternates,
} from '@tanstack/angular-hotkeys'
import type { Hotkey } from '@tanstack/angular-hotkeys'

const appHotkeys = defineAppHotkeys({
  'help.open': {
    hotkey: { default: '?', alternates: ['F1'] },
    meta: { name: 'Open help' },
  },
})

/** The platform that the macOS, Windows, and Linux buttons select. */
@Injectable({ providedIn: 'root' })
export class PlatformSetting {
  readonly platform = signal(detectPlatform())
}

@Component({
  selector: 'app-root',
  standalone: true,
  // The getter reads the signal, so a new platform registers every hotkey
  // again and formats every label for it.
  providers: [
    provideHotkeys({
      appHotkeys,
      defaultOptions: () => ({ platform: inject(PlatformSetting).platform() }),
    }),
  ],
  template: `
    <div class="app">
      <header>
        <h1>Platform hotkeys and alternates</h1>
        <p>
          Pass an object to <code>injectHotkey</code> to give each platform its
          own hotkey, or to give one action more than one hotkey.
        </p>
        <div>
          <button
            [attr.aria-pressed]="platform() === 'mac'"
            (click)="platform.set('mac')"
          >
            macOS
          </button>
          <button
            [attr.aria-pressed]="platform() === 'windows'"
            (click)="platform.set('windows')"
          >
            Windows
          </button>
          <button
            [attr.aria-pressed]="platform() === 'linux'"
            (click)="platform.set('linux')"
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

      <main>
        <div role="status" class="info-box" [class.success]="lastFired()">
          {{ lastFired() ?? 'Press any hotkey from the tables below.' }}
        </div>

        <section class="demo-section">
          <h2>A hotkey per platform</h2>
          <p>
            <code>default</code> is the hotkey. <code>mac</code>,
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
                  <kbd>{{
                    formatForDisplay({
                      default: 'Delete',
                      mac: 'Mod+Backspace',
                    })
                  }}</kbd>
                </td>
                <td class="source">
                  {{ "{ default: 'Delete', mac: 'Mod+Backspace' }" }}
                </td>
              </tr>
              <tr>
                <td>Find next</td>
                <td>
                  <kbd>{{
                    formatForDisplay({ default: 'F3', mac: 'Mod+G' })
                  }}</kbd>
                </td>
                <td class="source">{{ "{ default: 'F3', mac: 'Mod+G' }" }}</td>
              </tr>
            </tbody>
          </table>
        </section>

        <section class="demo-section">
          <h2>A hotkey on some platforms only</h2>
          <p>
            <code>null</code> leaves a platform without a hotkey, and nothing
            registers there. <code>formatForDisplay</code> returns an empty
            string for it. <code>default</code> is required, so a platform is
            never left out by accident.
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
                  <kbd>{{
                    formatForDisplay({ default: null, mac: 'Mod+,' }) || 'None'
                  }}</kbd>
                </td>
                <td class="source">{{ "{ default: null, mac: 'Mod+,' }" }}</td>
              </tr>
              <tr>
                <td>Properties</td>
                <td>
                  <kbd>{{
                    formatForDisplay({ default: 'Alt+Enter', mac: null }) ||
                      'None'
                  }}</kbd>
                </td>
                <td class="source">
                  {{ "{ default: 'Alt+Enter', mac: null }" }}
                </td>
              </tr>
            </tbody>
          </table>
        </section>

        <section class="demo-section">
          <h2>Alternates</h2>
          <p>
            <code>alternates</code> lists more hotkeys for the same action. Each
            one is a chord string, a chord object, or a sequence.
            <code>formatForDisplay</code> shows the first hotkey, or every
            hotkey when you pass <code>alternatesSeparator</code>.
            <code>resolveHotkeyAlternates</code> returns the alternates, to
            format each one yourself.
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
                  <kbd>{{
                    formatForDisplay({
                      default: 'Space',
                      alternates: ['K', 'MediaPlayPause'],
                    })
                  }}</kbd>
                </td>
                <td>
                  @for (
                    alternate of resolveHotkeyAlternates(
                      { default: 'Space', alternates: ['K', 'MediaPlayPause'] },
                      platform()
                    );
                    track alternate
                  ) {
                    <kbd>{{ formatForDisplay(alternate) }}</kbd>
                  }
                </td>
                <td class="source">
                  {{
                    "{ default: 'Space', alternates: ['K', 'MediaPlayPause'] }"
                  }}
                </td>
              </tr>
              <tr>
                <td>Open search</td>
                <td>
                  <kbd>{{
                    formatForDisplay({
                      default: 'Mod+K',
                      alternates: [
                        '/',
                        { key: 'F', mod: true, shift: true },
                        ['G', 'S'],
                      ],
                    })
                  }}</kbd>
                </td>
                <td>
                  @for (
                    alternate of resolveHotkeyAlternates(
                      {
                        default: 'Mod+K',
                        alternates: [
                          '/',
                          { key: 'F', mod: true, shift: true },
                          ['G', 'S'],
                        ],
                      },
                      platform()
                    );
                    track $index
                  ) {
                    <kbd>{{
                      formatForDisplay(alternate, {
                        sequenceSeparator: ' then ',
                      })
                    }}</kbd>
                  }
                </td>
                <td class="source">
                  {{
                    "{
  default: 'Mod+K',
  alternates: [
    '/',
    { key: 'F', mod: true, shift: true },
    ['G', 'S'],
  ],
}"
                  }}
                </td>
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
                  <kbd>{{
                    formatForDisplay({ default: 'Mod+Y', mac: 'Mod+Shift+Z' })
                  }}</kbd>
                </td>
                <td>
                  @for (
                    alternate of resolveHotkeyAlternates(
                      {
                        default: 'Mod+Y',
                        mac: 'Mod+Shift+Z',
                        alternates: [{ default: 'Mod+Shift+Z', mac: null }],
                      },
                      platform()
                    );
                    track alternate
                  ) {
                    <kbd>{{ formatForDisplay(alternate) }}</kbd>
                  }
                </td>
                <td class="source">
                  {{
                    "{
  default: 'Mod+Y',
  mac: 'Mod+Shift+Z',
  alternates: [{ default: 'Mod+Shift+Z', mac: null }],
}"
                  }}
                </td>
              </tr>
            </tbody>
          </table>
        </section>

        <section class="demo-section">
          <h2>Two alternates or one sequence</h2>
          <p>
            An array in <code>alternates</code> is a sequence. The first row
            fires from <kbd>X</kbd>, <kbd>Q</kbd>, or <kbd>W</kbd>. The second
            fires from <kbd>Z</kbd>, or from <kbd>Q</kbd> then <kbd>E</kbd>.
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
                <td class="source">
                  {{ "{ default: 'X', alternates: ['Q', 'W'] }" }}
                </td>
              </tr>
              <tr>
                <td>One sequence</td>
                <td class="source">
                  {{ "{ default: 'Z', alternates: [['Q', 'E']] }" }}
                </td>
              </tr>
            </tbody>
          </table>
        </section>

        <section class="demo-section">
          <h2>With injectHotkeys</h2>
          <p>
            Each item's <code>hotkey</code> accepts the same objects. The
            alternates here name the numpad keys by position, and the labels use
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
                  <kbd>{{
                    formatForDisplay(
                      { default: 'Mod+=', alternates: ['Mod+[NumpadAdd]'] },
                      { alternatesSeparator: ' or ' }
                    )
                  }}</kbd>
                </td>
                <td class="source">
                  {{ "{ default: 'Mod+=', alternates: ['Mod+[NumpadAdd]'] }" }}
                </td>
              </tr>
              <tr>
                <td>Zoom out</td>
                <td>
                  <kbd>{{
                    formatForDisplay(
                      {
                        default: 'Mod+-',
                        alternates: ['Mod+[NumpadSubtract]'],
                      },
                      { alternatesSeparator: ' or ' }
                    )
                  }}</kbd>
                </td>
                <td class="source">
                  {{
                    "{ default: 'Mod+-', alternates: ['Mod+[NumpadSubtract]'] }"
                  }}
                </td>
              </tr>
            </tbody>
          </table>
        </section>

        <section class="demo-section">
          <h2>With app hotkeys</h2>
          <p>
            <code>defineAppHotkeys</code> accepts the same objects. A custom
            hotkey replaces the first hotkey and the alternates, so after you
            set one, <kbd>?</kbd> and <kbd>F1</kbd> stop working.
          </p>
          @let helpHotkey = appHotkeys()['help.open'];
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
                  <kbd>{{
                    (helpHotkey.hotkey &&
                      formatForDisplay(helpHotkey.hotkey)) ||
                      'Unassigned'
                  }}</kbd>
                </td>
                <td>
                  @for (
                    alternate of resolveHotkeyAlternates(
                      helpHotkey.hotkey,
                      platform()
                    );
                    track $index
                  ) {
                    <kbd>{{ formatForDisplay(alternate) }}</kbd>
                  }
                </td>
              </tr>
            </tbody>
          </table>
          <p>
            <button (click)="custom.setCustomHotkey('help.open', 'H')">
              Set the custom hotkey to H
            </button>
            <button (click)="custom.resetCustomHotkey('help.open')">
              Restore the default
            </button>
          </p>
        </section>

        <section class="demo-section">
          <h2>Usage</h2>
          <pre class="code-block">{{
            "import { injectHotkey } from '@tanstack/angular-hotkeys'

// In a constructor or another injection context.
// A platform replaces the default
injectHotkey({ default: 'Mod+Y', mac: 'Mod+Shift+Z' }, () => this.redo())

// macOS only
injectHotkey({ default: null, mac: 'Mod+,' }, () => this.openPreferences())

// Alternates fire the same callback
injectHotkey({ default: 'Space', alternates: ['K', 'MediaPlayPause'] }, () =>
  this.togglePlay(),
)

// An alternate can be a sequence
injectHotkey({ default: 'Mod+K', alternates: ['/', ['G', 'S']] }, () =>
  this.openSearch(),
)

// An alternate can differ by platform
injectHotkey(
  {
    default: 'Mod+Y',
    mac: 'Mod+Shift+Z',
    alternates: [{ default: 'Mod+Shift+Z', mac: null }],
  },
  () => this.redo(),
)"
          }}</pre>
        </section>
      </main>
    </div>
  `,
})
export class AppComponent {
  readonly platform = inject(PlatformSetting).platform
  // Formats for the provider's platform.
  readonly formatForDisplay = injectFormatForDisplay()
  readonly resolveHotkeyAlternates = resolveHotkeyAlternates
  readonly appHotkeys = injectAppHotkeys()
  readonly custom = injectCustomHotkeys()
  readonly lastFired = signal<string | null>(null)

  constructor() {
    // `context.hotkey` is the hotkey that fired: the first one or an alternate.
    const fire = (action: string, hotkey: Hotkey) =>
      this.lastFired.set(
        `${action} fired from ${this.formatForDisplay(hotkey, { sequenceSeparator: ' then ' })}`,
      )

    // A platform replaces `default`.
    injectHotkey(
      { default: 'Delete', mac: 'Mod+Backspace' },
      (_event, context) => fire('Delete item', context.hotkey),
    )
    injectHotkey({ default: 'F3', mac: 'Mod+G' }, (_event, context) =>
      fire('Find next', context.hotkey),
    )

    // `null` leaves a platform without a hotkey.
    injectHotkey({ default: null, mac: 'Mod+,' }, (_event, context) =>
      fire('Preferences', context.hotkey),
    )
    injectHotkey({ default: 'Alt+Enter', mac: null }, (_event, context) =>
      fire('Properties', context.hotkey),
    )

    // `alternates` adds hotkeys. All of them fire the callback.
    injectHotkey(
      { default: 'Space', alternates: ['K', 'MediaPlayPause'] },
      (_event, context) => fire('Play or pause', context.hotkey),
    )

    // An alternate can be a chord string, a chord object, or a sequence. The
    // hotkeys mix chords and a sequence, so both kinds' options are accepted.
    injectHotkey(
      {
        default: 'Mod+K',
        alternates: ['/', { key: 'F', mod: true, shift: true }, ['G', 'S']],
      },
      (_event, context) => fire('Open search', context.hotkey),
      { timeout: 800, requireReset: true },
    )

    // An alternate can differ by platform. Windows and Linux take either
    // hotkey, and macOS takes only Mod+Shift+Z.
    injectHotkey(
      {
        default: 'Mod+Y',
        mac: 'Mod+Shift+Z',
        alternates: [{ default: 'Mod+Shift+Z', mac: null }],
      },
      (_event, context) => fire('Redo', context.hotkey),
    )

    // An array in `alternates` is a sequence, so these two differ.
    injectHotkey({ default: 'X', alternates: ['Q', 'W'] }, (_event, context) =>
      fire('Two alternates', context.hotkey),
    )
    injectHotkey(
      { default: 'Z', alternates: [['Q', 'E']] },
      (_event, context) => fire('One sequence', context.hotkey),
    )

    // `injectHotkeys` takes the same objects.
    injectHotkeys([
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
    injectHotkey(
      () => this.appHotkeys()['help.open'],
      (_event, context) => fire('Open help', context.hotkey),
    )
  }
}
