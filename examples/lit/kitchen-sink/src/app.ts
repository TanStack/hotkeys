import {
  FormatForAriaController,
  FormatForDisplayController,
  HeldKeyCodesController,
  HeldKeysController,
  HotkeyController,
  HotkeyHintController,
  HotkeyRecorderController,
  HotkeyRegistrationsController,
  KeyHoldController,
  getHotkeyManager,
  hotkey,
  isHotkeySequence,
} from '@tanstack/lit-hotkeys'
import { LitElement, html } from 'lit'
import { customElement, property, state } from 'lit/decorators.js'
import { ifDefined } from 'lit/directives/if-defined.js'
import type {
  Hotkey,
  HotkeyPlatform,
  RecorderKeyMode,
  RecorderRejection,
  RegisterableHotkey,
} from '@tanstack/lit-hotkeys'
import './styles.css'

// The recorder sends a reason code, so the app writes the text
const rejectionText = ({ reason, message }: RecorderRejection) =>
  message ??
  {
    'alt-graph': 'AltGr with that key types nothing to record.',
    'missing-code': 'This key has no physical key code.',
    whitespace: "Whitespace keys can't be recorded.",
    validation: 'This hotkey is not allowed.',
    conflict: 'This hotkey is already in use.',
  }[reason]

const CHARACTER_KEYS_KEY = 'tanstack-hotkeys-kitchen-sink-character-keys'
let resumeCharacterKeys: (() => void) | undefined

// Applies the user's "Single-key shortcuts" setting (WCAG 2.1.4). While it is
// off, the manager suspends character key shortcuts app-wide, such as the G G
// sequence. Suspensions are counted, so this keeps one and resumes it once.
function setCharacterKeyShortcuts(on: boolean) {
  if (on) {
    resumeCharacterKeys?.()
    resumeCharacterKeys = undefined
  } else {
    resumeCharacterKeys ??= getHotkeyManager().suspendCharacterKeys()
  }
}

// Light DOM keeps the shared example CSS small and makes scoped targets easy to inspect.
class DemoElement extends LitElement {
  protected createRenderRoot() {
    return this
  }
  protected log(message: string) {
    this.dispatchEvent(
      new CustomEvent('activity', {
        detail: message,
        bubbles: true,
        composed: true,
      }),
    )
  }
}

/** A separate element lets each navigation link or button subscribe to its hint. */
@customElement('shortcut-hint')
class Hint extends DemoElement {
  @property() hotkey: RegisterableHotkey = 'Escape'
  private hint = new HotkeyHintController(this, () => this.hotkey)
  private formatForDisplay = new FormatForDisplayController(this)
  render() {
    return this.hint.value
      ? html`<kbd>${this.formatForDisplay.format(this.hotkey)}</kbd>`
      : null
  }
}

/** Single shortcuts share handlers with buttons and respect enabled/input policies. */
@customElement('ticket-demo')
class Tickets extends DemoElement {
  @state() private count = 0
  @state() private enabled = true
  private create = () => {
    this.count++
    this.log('Ticket created')
  }
  private save = () => this.log('Pending ticket saved')
  constructor() {
    super()
    this.addController(
      new HotkeyController(this, 'Alt+[KeyC]', this.create, () => ({
        enabled: this.enabled,
        requireReset: true,
        ignoreInputs: false,
        meta: {
          name: 'Create ticket',
          description: 'Also works while entering a ticket note',
          group: 'Tickets',
        },
      })),
    )
    this.addController(
      new HotkeyController(this, 'Alt+[KeyS]', this.save, () => ({
        enabled: this.enabled,
        requireReset: true,
        meta: { name: 'Save pending ticket', group: 'Tickets' },
      })),
    )
  }
  render() {
    return html`<section>
      <h2>Tickets</h2>
      <p>
        Created: ${this.count}. Hold Alt / Option for hints. Release and press
        again to create another ticket.
      </p>
      <label
        ><input
          type="checkbox"
          .checked=${this.enabled}
          @change=${(e: Event) => {
            this.enabled = (e.target as HTMLInputElement).checked
          }}
        />
        Enable ticket actions</label
      >
      <p>
        <button ?disabled=${!this.enabled} @click=${this.create}>
          Create ticket
          <shortcut-hint hotkey="Alt+[KeyC]"></shortcut-hint>
        </button>
        <button ?disabled=${!this.enabled} @click=${this.save}>
          Save pending
          <shortcut-hint hotkey="Alt+[KeyS]"></shortcut-hint>
        </button>
      </p>
      <label
        >Ticket note
        <input placeholder="Try Alt + the physical C key while typing"
      /></label>
      <p>
        Create uses <code>ignoreInputs: false</code>; Save uses the default
        input filtering. This example supplies <code>requireReset: true</code>.
      </p>
    </section>`
  }
}

/** Each editor is its own target, so the same shortcuts can be reused independently. */
@customElement('editor-pane')
class EditorPane extends DemoElement {
  @property() name = 'Editor'
  @state() private text = 'One shortcut, two independent editors.'
  @state() private saves = 0
  private formatForDisplay = new FormatForDisplayController(this)
  constructor() {
    super()
    this.addController(
      new HotkeyController(
        this,
        'Mod+[KeyS]',
        () => {
          this.saves++
          this.log(`${this.name} saved`)
        },
        () => ({
          target: this,
          ignoreInputs: false,
          requireReset: true,
          meta: {
            name: `Save ${this.name}`,
            group: 'Editor',
            description: 'Limited to this editor',
          },
        }),
      ),
    )
    this.addController(
      new HotkeyController(
        this,
        'Alt+[Backspace]',
        () => {
          this.text = ''
          this.log(`${this.name} cleared`)
        },
        () => ({
          target: this,
          ignoreInputs: false,
          requireReset: true,
          meta: { name: `Clear ${this.name}`, group: 'Editor' },
        }),
      ),
    )
  }
  render() {
    return html`<fieldset>
      <legend>${this.name} — ${this.saves} saves</legend>
      <label
        >Editor content<textarea
          rows="3"
          .value=${this.text}
          @input=${(e: Event) => {
            this.text = (e.target as HTMLTextAreaElement).value
          }}
        ></textarea>
      </label>
      <p>
        <kbd>${this.formatForDisplay.format('Mod+[KeyS]')}</kbd> Save;
        <kbd>${this.formatForDisplay.format('Alt+[Backspace]')}</kbd> Clear
      </p>
    </fieldset>`
  }
}

/** Exercises targets, repeat/reset, propagation, and keyup options. */
@customElement('editor-demo')
class Editor extends DemoElement {
  @state() private count = 0
  @state() private repeat = false
  @state() private bubble = false
  private formatForDisplay = new FormatForDisplayController(this)
  constructor() {
    super()
    this.addController(
      new HotkeyController(
        this,
        'Alt+[ArrowRight]',
        () => this.count++,
        () => ({
          requireReset: !this.repeat,
          meta: { name: 'Advance counter', group: 'Editor' },
        }),
      ),
    )
    this.addController(
      // A null target waits until #scope renders.
      new HotkeyController(
        this,
        'Alt+[KeyB]',
        () => this.log('Target B handler'),
        () => ({
          target: this.querySelector<HTMLElement>('#scope'),
          requireReset: true,
          stopPropagation: !this.bubble,
          preventDefault: !this.bubble,
          meta: { name: 'Target propagation demo', group: 'Editor' },
        }),
      ),
    )
  }
  @hotkey('Alt+[KeyB]', {
    requireReset: true,
    meta: { name: 'Document propagation demo', group: 'Editor' },
  })
  documentB() {
    this.log('Document B handler received the bubbled event')
  }
  @hotkey('Alt+[KeyU]', {
    eventType: 'keyup',
    requireReset: true,
    meta: { name: 'Run on release', group: 'Editor' },
  })
  released() {
    this.log('Key released: keyup handler')
  }
  render() {
    return html`<section>
      <h2>Editor targets</h2>
      <p>
        Save is registered in both editors. Focus a textarea to choose which
        handler receives it.
      </p>
      <editor-pane name="Draft"></editor-pane
      ><editor-pane name="Notes"></editor-pane>
      <h3>Repeat and keyup</h3>
      <label
        ><input
          type="checkbox"
          .checked=${this.repeat}
          @change=${(e: Event) => {
            this.repeat = (e.target as HTMLInputElement).checked
          }}
        />
        Allow key repeat</label
      >
      <p>
        Hold <kbd>${this.formatForDisplay.format('Alt+[ArrowRight]')}</kbd> to
        advance: ${this.count}. Release
        <kbd>${this.formatForDisplay.format('Alt+[KeyU]')}</kbd> to log a keyup
        event.
      </p>
      <fieldset id="scope" tabindex="0">
        <legend>Propagation</legend>
        <label
          ><input
            type="checkbox"
            .checked=${this.bubble}
            @change=${(e: Event) => {
              this.bubble = (e.target as HTMLInputElement).checked
            }}
          />
          Allow bubbling and browser defaults</label
        >
        <p>
          Focus this area and press
          <kbd>${this.formatForDisplay.format('Alt+[KeyB]')}</kbd>. Activity
          shows whether the document handler also receives the event.
        </p>
        <button
          @click=${() => this.querySelector<HTMLElement>('#scope')?.focus()}
        >
          Focus this area
        </button>
      </fieldset>
    </section>`
  }
}

/** Sequences register with HotkeyController and expose progress through the registry. */
@customElement('sequence-demo')
class Sequences extends DemoElement {
  @state() private timeout = 1000
  private registry = new HotkeyRegistrationsController(this)
  private formatForDisplay = new FormatForDisplayController(this)
  constructor() {
    super()
    // An array of chords registers a sequence.
    this.addController(
      new HotkeyController(
        this,
        ['[KeyG]', '[KeyG]'],
        () => this.log('Sequence: go to top'),
        () => ({
          timeout: this.timeout,
          meta: { name: 'Go to top', group: 'Sequences' },
        }),
      ),
    )
    this.addController(
      new HotkeyController(
        this,
        ['[KeyG]', '[KeyI]'],
        () => this.log('Sequence: inbox'),
        () => ({
          timeout: this.timeout,
          meta: { name: 'Open inbox', group: 'Sequences' },
        }),
      ),
    )
    this.addController(
      new HotkeyController(
        this,
        ['Shift+[KeyR]', 'Shift+[KeyT]'],
        () => this.log('Sequence: shifted chord chain'),
        () => ({
          timeout: this.timeout,
          meta: { name: 'Shifted chain', group: 'Sequences' },
        }),
      ),
    )
  }
  render() {
    return html`<section>
      <h2>Sequences</h2>
      <p>
        Try the physical G position twice, G then I, or hold Shift and press R
        then T. Every step is a key that types a character, so turning off
        Single-key shortcuts in the header suspends all three.
      </p>
      <label
        >Time between steps: ${this.timeout} ms
        <input
          type="range"
          min="300"
          max="2500"
          step="100"
          .value=${String(this.timeout)}
          @input=${(e: Event) => {
            this.timeout = Number((e.target as HTMLInputElement).value)
          }}
      /></label>
      <table>
        <thead>
          <tr>
            <th>Action</th>
            <th>Sequence</th>
            <th>Progress</th>
          </tr>
        </thead>
        <tbody>
          ${this.registry.hotkeys.map((reg) =>
            reg.kind !== 'sequence'
              ? null
              : html`<tr>
                  <td>${reg.options.meta?.name}</td>
                  <td>
                    ${this.formatForDisplay.format(reg.hotkey, {
                      sequenceSeparator: ' → ',
                    })}
                  </td>
                  <td>
                    ${reg.matchedStepCount}/${reg.hotkey.length} steps;
                    ${reg.triggerCount} fired
                  </td>
                </tr>`,
          )}
        </tbody>
      </table>
      <p>
        Wrong keys and timeouts reset progress. Modifier-only presses and
        automatic repeats do not advance a sequence.
      </p>
    </section>`
  }
}

/** Recorder output feeds local state; reset and validation are application policy. */
@customElement('recording-demo')
class Recording extends DemoElement {
  private initial: Hotkey = 'Alt+[KeyR]'
  @state() private binding: Hotkey = this.initial
  @state() private sequence: Hotkey = ['[KeyX]', '[KeyY]']
  @state() private mode: RecorderKeyMode = 'auto'
  @state() private problem = ''
  @state() private sequenceProblem = ''
  @state() private idle = false
  @state() private commitOnEnter = true
  private formatForDisplay = new FormatForDisplayController(this)
  private recorder = new HotkeyRecorderController(this, {
    ignoreInputs: false,
    detectConflicts: {
      exclude: (reg) => reg.options.meta?.name === 'Recorded action',
    },
    validate: (_, { parsedChord }) =>
      parsedChord.modifiers.length > 0 || 'Include a modifier for this action.',
    onReject: (rejection) => {
      this.problem = rejectionText(rejection)
    },
    onRecord: (value) => {
      this.binding = value
      this.problem = ''
      this.log(`Recorded ${value}`)
    },
    onClear: () => {
      this.binding = this.initial
      this.problem = ''
      this.log('Restored default shortcut')
    },
    onCancel: () => {
      this.problem = 'Recording cancelled. Binding unchanged.'
    },
  })
  // maxSteps above 1 records sequences; one step records a chord.
  private sequenceRecorder = new HotkeyRecorderController(this, {
    maxSteps: Infinity,
    ignoreInputs: false,
    commitKeys: 'enter',
    detectConflicts: {
      exclude: (reg) => reg.options.meta?.name === 'Recorded sequence',
    },
    validate: (value) =>
      (isHotkeySequence(value) && value.length >= 2) ||
      'Record at least two chords.',
    onRecord: (value) => {
      this.sequence = value
      this.sequenceProblem = ''
      this.log(
        `Recorded sequence ${this.formatForDisplay.format(value, { sequenceSeparator: ' → ' })}`,
      )
    },
    onReject: (rejection) => {
      this.sequenceProblem = rejectionText(rejection)
    },
    onClear: () => {
      this.sequence = ['[KeyX]', '[KeyY]']
      this.sequenceProblem = 'Restored default sequence.'
    },
    onCancel: () => {
      this.sequenceProblem = 'Recording cancelled.'
    },
  })
  constructor() {
    super()
    // Hotkey getters re-register when the recorded binding changes.
    this.addController(
      new HotkeyController(
        this,
        () => this.binding,
        () => this.log('Your recorded shortcut fired'),
        {
          requireReset: true,
          meta: { name: 'Recorded action', group: 'Recording' },
        },
      ),
    )
    this.addController(
      new HotkeyController(
        this,
        () => this.sequence,
        () => this.log('Your recorded sequence fired'),
        { meta: { name: 'Recorded sequence', group: 'Recording' } },
      ),
    )
  }
  render() {
    const recording =
      this.recorder.isRecording || this.sequenceRecorder.isRecording
    return html`<section>
      <h2>Recording</h2>
      <p>
        Recorded bindings go directly into registrations. Changes live in this
        route's local state.
      </p>
      <label
        >Record by
        <select
          .value=${this.mode}
          ?disabled=${recording}
          @change=${(e: Event) => {
            this.mode = (e.target as HTMLSelectElement).value as RecorderKeyMode
            this.recorder.setOptions({ recordBy: this.mode })
            this.sequenceRecorder.setOptions({ recordBy: this.mode })
          }}
        >
          <option value="auto">
            By name, or position where needed (default)
          </option>
          <option value="code">Physical code</option>
          <option value="key">Logical character</option>
        </select></label
      >
      <h3>Single shortcut</h3>
      <p>
        <kbd>${this.formatForDisplay.format(this.binding)}</kbd> — stored as
        <code>${this.binding}</code>
      </p>
      <button
        ?disabled=${recording}
        @click=${() => {
          this.problem = ''
          this.recorder.startRecording()
        }}
      >
        ${this.recorder.isRecording ? 'Listening…' : 'Record shortcut'}
      </button>
      <button
        @click=${() => {
          this.recorder.stopRecording()
          this.binding = this.initial
          this.problem = ''
        }}
      >
        Reset
      </button>
      ${
        this.recorder.isRecording
          ? html`<button @click=${() => this.recorder.cancelRecording()}>
              Cancel
            </button>`
          : null
      }
      <p>
        Include a modifier. Try Alt + 1 for a navigation conflict. Escape
        cancels; Backspace restores the initial shortcut.
      </p>
      <p role="status">${this.problem}</p>
      <h3>Sequence</h3>
      <p>
        ${
          this.sequenceRecorder.isRecording
            ? this.formatForDisplay.format(this.sequenceRecorder.steps, {
                sequenceSeparator: ' → ',
              }) || 'Waiting for the first chord…'
            : this.formatForDisplay.format(this.sequence, {
                sequenceSeparator: ' → ',
              })
        }
      </p>
      <label
        ><input
          type="checkbox"
          .checked=${this.idle}
          @change=${(e: Event) => {
            this.idle = (e.target as HTMLInputElement).checked
            this.sequenceRecorder.setOptions({
              idleTimeoutMs: this.idle ? 1500 : undefined,
            })
          }}
        />
        Commit after 1.5 seconds idle</label
      >
      <label
        ><input
          type="checkbox"
          .checked=${this.commitOnEnter}
          @change=${(e: Event) => {
            this.commitOnEnter = (e.target as HTMLInputElement).checked
            this.sequenceRecorder.setOptions({
              commitKeys: this.commitOnEnter ? 'enter' : 'none',
            })
          }}
        />
        Enter commits the sequence</label
      >
      <p>
        <button
          ?disabled=${recording}
          @click=${() => {
            this.sequenceProblem = ''
            this.sequenceRecorder.startRecording()
          }}
        >
          Record sequence
        </button>
        <button
          ?disabled=${
            !this.sequenceRecorder.isRecording ||
            !this.sequenceRecorder.steps.length
          }
          @click=${() => this.sequenceRecorder.commitRecording()}
        >
          Commit
        </button>
        ${
          this.sequenceRecorder.isRecording
            ? html`<button
                @click=${() => this.sequenceRecorder.cancelRecording()}
              >
                Cancel
              </button>`
            : null
        }
      </p>
      <p>
        Record at least two chords. Backspace removes a step; when empty it
        restores the initial sequence. Rejected steps remain editable.
      </p>
      <p role="status">${this.sequenceProblem}</p>
    </section>`
  }
}

/** Formatting changes labels, not the binding being registered. */
@customElement('format-demo')
class Formatting extends DemoElement {
  @state() private platform: HotkeyPlatform = 'mac'
  @state() private modifierSymbols = false
  @state() private keySymbols = true
  private formatForDisplay = new FormatForDisplayController(this)
  render() {
    const options = {
      platform: this.platform,
      useSymbols: { modifiers: this.modifierSymbols, keys: this.keySymbols },
    }
    return html`<section>
      <h2>Formatting</h2>
      <label
        >Platform
        <select
          .value=${this.platform}
          @change=${(e: Event) => {
            this.platform = (e.target as HTMLSelectElement)
              .value as typeof this.platform
          }}
        >
          <option value="mac">macOS</option>
          <option value="windows">Windows</option>
          <option value="linux">Linux</option>
        </select></label
      >
      <label
        ><input
          type="checkbox"
          .checked=${this.modifierSymbols}
          @change=${(e: Event) => {
            this.modifierSymbols = (e.target as HTMLInputElement).checked
          }}
        />
        Modifier symbols</label
      ><label
        ><input
          type="checkbox"
          .checked=${this.keySymbols}
          @change=${(e: Event) => {
            this.keySymbols = (e.target as HTMLInputElement).checked
          }}
        />
        Key symbols</label
      >
      <table>
        <thead>
          <tr>
            <th>Stored binding</th>
            <th>String</th>
            <th>Parts</th>
          </tr>
        </thead>
        <tbody>
          ${(
            [
              'Mod+Shift+ArrowUp',
              'Control++',
              'Alt+[KeyS]',
              'Mod+[NumpadAdd]',
            ] as const
          ).map(
            (binding) =>
              html`<tr>
                <td><code>${binding}</code></td>
                <td>${this.formatForDisplay.format(binding, options)}</td>
                <td>
                  ${this.formatForDisplay
                    .format(binding, { ...options, parts: true })
                    .map((part) => html`<kbd>${part}</kbd>`)}
                </td>
              </tr>`,
          )}
        </tbody>
      </table>
      <p>
        Physical codes use readable fallback labels. Supply a resolved
        <code>layoutMap</code> or explicit <code>keyLabels</code> for
        layout-specific labels.
      </p>
    </section>`
  }
}

/** Global shortcuts remain registered while route elements mount and unmount. */
@customElement('my-app')
class App extends DemoElement {
  private pages = [
    { path: '/', label: 'Tickets', shortcut: 'Alt+[Digit1]' },
    { path: '/editor', label: 'Editor', shortcut: 'Alt+[Digit2]' },
    { path: '/sequences', label: 'Sequences', shortcut: 'Alt+[Digit3]' },
    { path: '/recording', label: 'Recording', shortcut: 'Alt+[Digit4]' },
    { path: '/formatting', label: 'Formatting', shortcut: 'Alt+[Digit5]' },
  ] as const
  @state() private path = location.hash.slice(1) || '/'
  @state() private showShortcuts = false
  @state() private characterKeys =
    localStorage.getItem(CHARACTER_KEYS_KEY) !== 'off'
  @state() private activity: Array<string> = []
  private keys = new HeldKeysController(this)
  private codes = new HeldKeyCodesController(this)
  private shift = new KeyHoldController(this, 'Shift')
  private registry = new HotkeyRegistrationsController(this)
  private formatForDisplay = new FormatForDisplayController(this)
  private formatForAria = new FormatForAriaController(this)
  private updatePath = () => {
    this.path = location.hash.slice(1) || '/'
  }
  private toggleCharacterKeys = (event: Event) => {
    this.characterKeys = (event.target as HTMLInputElement).checked
    localStorage.setItem(CHARACTER_KEYS_KEY, this.characterKeys ? 'on' : 'off')
    setCharacterKeyShortcuts(this.characterKeys)
  }
  constructor() {
    super()
    for (const page of this.pages)
      this.addController(
        new HotkeyController(
          this,
          page.shortcut,
          () => {
            location.hash = page.path
          },
          {
            ignoreInputs: true,
            requireReset: true,
            meta: { name: `Open ${page.label}`, group: 'Navigation' },
          },
        ),
      )
    this.addController(
      new HotkeyController(
        this,
        'Alt+Shift+[KeyK]',
        () => {
          this.showShortcuts = !this.showShortcuts
        },
        {
          requireReset: true,
          meta: { name: 'Show shortcuts', group: 'Navigation' },
        },
      ),
    )
  }
  connectedCallback() {
    super.connectedCallback()
    setCharacterKeyShortcuts(this.characterKeys)
    window.addEventListener('hashchange', this.updatePath)
  }
  disconnectedCallback() {
    // Release the suspension, as a provider does when it unmounts.
    setCharacterKeyShortcuts(true)
    window.removeEventListener('hashchange', this.updatePath)
    super.disconnectedCallback()
  }
  // A changed route renders a new element, so its registrations clean up.
  private route() {
    switch (this.path) {
      case '/editor':
        return html`<editor-demo></editor-demo>`
      case '/sequences':
        return html`<sequence-demo></sequence-demo>`
      case '/recording':
        return html`<recording-demo></recording-demo>`
      case '/formatting':
        return html`<format-demo></format-demo>`
      default:
        return html`<ticket-demo></ticket-demo>`
    }
  }
  render() {
    const registrations = this.registry.hotkeys
    const groups = [
      ...new Set(
        registrations.map((reg) => reg.options.meta?.group ?? 'Other'),
      ),
    ]
    return html`<header>
        <h1>TanStack Hotkeys kitchen sink</h1>
        <p>
          Hold Alt / Option to see shortcut hints. Change routes to see
          registrations mount and unmount.
        </p>
        <nav aria-label="Examples">
          ${this.pages.map(
            (page) =>
              html`<a
                href=${`#${page.path}`}
                class=${this.path === page.path ? 'active' : ''}
                aria-keyshortcuts=${ifDefined(
                  this.formatForAria.format(page.shortcut),
                )}
                >${page.label}
                <shortcut-hint .hotkey=${page.shortcut}></shortcut-hint
              ></a>`,
          )}
        </nav>
        <button
          @click=${() => {
            this.showShortcuts = !this.showShortcuts
          }}
          aria-expanded=${this.showShortcuts ? 'true' : 'false'}
          aria-keyshortcuts=${ifDefined(
            this.formatForAria.format('Alt+Shift+[KeyK]'),
          )}
        >
          ${this.showShortcuts ? 'Hide' : 'Show'} shortcuts
          <shortcut-hint hotkey="Alt+Shift+[KeyK]"></shortcut-hint>
        </button>
        <label
          ><input
            type="checkbox"
            .checked=${this.characterKeys}
            @change=${this.toggleCharacterKeys}
          />
          Single-key shortcuts</label
        >
        <small>
          Turn off to suspend shortcuts made only of keys that type a character,
          such as the G G sequence (WCAG 2.1.4).
        </small>
      </header>
      ${
        this.showShortcuts
          ? html`<section aria-label="Registered shortcuts">
              <h2>Registered shortcuts</h2>
              <p>
                Global and current-route registrations, including disabled
                handlers. Target shortcuts run only while focus is inside their
                target.
              </p>
              ${groups.map(
                (group) =>
                  html`<div>
                    <h3>${group}</h3>
                    <table>
                      <thead>
                        <tr>
                          <th>Action</th>
                          <th>Binding</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        ${registrations
                          .filter(
                            (reg) =>
                              (reg.options.meta?.group ?? 'Other') === group,
                          )
                          .map(
                            (reg) =>
                              html`<tr>
                                <td>
                                  ${reg.options.meta?.name ?? reg.id}
                                  <br />
                                  <small
                                    >${reg.options.meta?.description}</small
                                  >
                                </td>
                                <td>
                                  ${this.formatForDisplay.format(reg.hotkey, {
                                    sequenceSeparator: ' → ',
                                  })}
                                </td>
                                <td>
                                  ${
                                    reg.options.enabled === false
                                      ? 'Disabled'
                                      : `${reg.triggerCount} fired`
                                  }
                                </td>
                              </tr>`,
                          )}
                      </tbody>
                    </table>
                  </div>`,
              )}
            </section>`
          : null
      }
      <main
        @activity=${(e: CustomEvent<string>) => {
          this.activity = [e.detail, ...this.activity].slice(0, 6)
        }}
      >
        ${this.route()}
      </main>
      <section>
        <h2>Key state</h2>
        <p>
          Keys: ${this.keys.value.join(' + ') || 'None'}<br />Codes:
          ${Object.values(this.codes.value).join(' + ') || 'None'}<br />Shift:
          ${this.shift.value ? 'held' : 'released'}
        </p>
        <h2>Activity</h2>
        <button
          @click=${() => {
            this.activity = []
          }}
        >
          Clear log
        </button>
        <ul aria-live="polite">
          ${this.activity.map((message) => html`<li>${message}</li>`)}
        </ul>
      </section>`
  }
}
