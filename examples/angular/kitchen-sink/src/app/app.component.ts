import {
  Component,
  DestroyRef,
  Injectable,
  computed,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core'
import {
  injectFormatForAria,
  injectFormatForDisplay,
  injectHeldKeyCodes,
  injectHeldKeys,
  injectHotkey,
  injectHotkeyHint,
  injectHotkeyRecorder,
  injectHotkeyRegistrations,
  injectHotkeys,
  injectKeyHold,
  isHotkeySequence,
  provideHotkeys,
} from '@tanstack/angular-hotkeys'
import type { ElementRef } from '@angular/core'
import type {
  Hotkey,
  HotkeyPlatform,
  RecorderKeyMode,
  RecorderRejection,
} from '@tanstack/angular-hotkeys'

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

@Injectable({ providedIn: 'root' })
export class Activity {
  readonly messages = signal<Array<string>>([])
  log(message: string) {
    this.messages.update((items) => [message, ...items].slice(0, 6))
  }
}

const CHARACTER_KEYS_KEY = 'tanstack-hotkeys-kitchen-sink-character-keys'

/**
 * The user's "Single-key shortcuts" setting. While it is off, the root
 * provider in app.config.ts suspends character key shortcuts, such as the
 * G G sequence.
 */
@Injectable({ providedIn: 'root' })
export class CharacterKeysSetting {
  readonly enabled = signal(localStorage.getItem(CHARACTER_KEYS_KEY) !== 'off')
  setEnabled(enabled: boolean) {
    localStorage.setItem(CHARACTER_KEYS_KEY, enabled ? 'on' : 'off')
    this.enabled.set(enabled)
  }
}

@Component({
  selector: 'shortcut-hint',
  standalone: true,
  template: `@if (visible()) {
    <kbd>{{ formatForDisplay(hotkey()) }}</kbd>
  }`,
})
export class Hint {
  readonly hotkey = input<Hotkey>('Escape')
  readonly visible = injectHotkeyHint(() => this.hotkey())
  readonly formatForDisplay = injectFormatForDisplay()
}

@Component({
  selector: 'ticket-demo',
  standalone: true,
  // Each page gets its own hotkey scope, active while it exists.
  providers: [provideHotkeys({ scope: 'tickets' })],
  imports: [Hint],
  template: ` <section>
    <h2>Tickets</h2>
    <p>
      Created: {{ count() }}. Hold Alt / Option for hints. Release and press
      again to create another ticket.
    </p>
    <label
      ><input
        #toggle
        type="checkbox"
        [checked]="enabled()"
        (change)="enabled.set(toggle.checked)"
      />
      Enable ticket actions</label
    >
    <p>
      <button [disabled]="!enabled()" (click)="create()">
        Create ticket <shortcut-hint hotkey="Alt+[KeyC]" />
      </button>
      <button [disabled]="!enabled()" (click)="save()">
        Save pending <shortcut-hint hotkey="Alt+[KeyS]" />
      </button>
    </p>
    <label
      >Ticket note
      <input placeholder="Try Alt + the physical C key while typing"
    /></label>
    <p>
      Create uses <code>ignoreInputs: false</code>; Save uses the default input
      filtering. The provider supplies <code>requireReset: true</code>.
    </p>
  </section>`,
})
export class Tickets {
  readonly activity = inject(Activity)
  readonly count = signal(0)
  readonly enabled = signal(true)
  create = () => {
    this.count.update((n) => n + 1)
    this.activity.log('Ticket created')
  }
  save = () => this.activity.log('Pending ticket saved')
  constructor() {
    injectHotkey('Alt+[KeyC]', this.create, () => ({
      enabled: this.enabled(),
      ignoreInputs: false,
      meta: {
        name: 'Create ticket',
        description: 'Also works while entering a ticket note',
        group: 'Tickets',
      },
    }))
    injectHotkey('Alt+[KeyS]', this.save, () => ({
      enabled: this.enabled(),
      meta: { name: 'Save pending ticket', group: 'Tickets' },
    }))
  }
}

@Component({
  selector: 'editor-pane',
  standalone: true,
  template: ` <fieldset #target>
    <legend>{{ name() }} — {{ saves() }} saves</legend>
    <label
      >Editor content<textarea
        #content
        rows="3"
        [value]="text()"
        (input)="text.set(content.value)"
      ></textarea>
    </label>
    <p>
      <kbd>{{ formatForDisplay('Mod+[KeyS]') }}</kbd> Save;
      <kbd>{{ formatForDisplay('Alt+[Backspace]') }}</kbd> Clear
    </p>
  </fieldset>`,
})
export class EditorPane {
  readonly name = input('Editor')
  readonly target = viewChild<ElementRef<HTMLElement>>('target')
  readonly text = signal('One shortcut, two independent editors.')
  readonly saves = signal(0)
  readonly activity = inject(Activity)
  readonly formatForDisplay = injectFormatForDisplay()
  constructor() {
    injectHotkeys(
      () => [
        {
          hotkey: 'Mod+[KeyS]',
          callback: () => {
            this.saves.update((n) => n + 1)
            this.activity.log(`${this.name()} saved`)
          },
          options: {
            meta: {
              name: `Save ${this.name()}`,
              group: 'Editor',
              description: 'Limited to this editor',
            },
          },
        },
        {
          hotkey: 'Alt+[Backspace]',
          callback: () => {
            this.text.set('')
            this.activity.log(`${this.name()} cleared`)
          },
          options: { meta: { name: `Clear ${this.name()}`, group: 'Editor' } },
        },
      ],
      () => ({ target: this.target()?.nativeElement, ignoreInputs: false }),
    )
  }
}

@Component({
  selector: 'editor-demo',
  standalone: true,
  // Each page gets its own hotkey scope, active while it exists.
  providers: [provideHotkeys({ scope: 'editor' })],
  imports: [EditorPane],
  template: ` <section>
    <h2>Editor targets</h2>
    <p>
      Save is registered in both editors. Focus a textarea to choose which
      handler receives it.
    </p>
    <editor-pane name="Draft" /><editor-pane name="Notes" />
    <h3>Repeat and keyup</h3>
    <label
      ><input
        #repeatToggle
        type="checkbox"
        [checked]="repeat()"
        (change)="repeat.set(repeatToggle.checked)"
      />
      Allow key repeat</label
    >
    <p>
      Hold <kbd>{{ formatForDisplay('Alt+[ArrowRight]') }}</kbd> to advance:
      {{ count() }}. Release <kbd>{{ formatForDisplay('Alt+[KeyU]') }}</kbd> to
      log a keyup event.
    </p>
    <fieldset #scope tabindex="0">
      <legend>Propagation</legend>
      <label
        ><input
          #bubbleToggle
          type="checkbox"
          [checked]="bubble()"
          (change)="bubble.set(bubbleToggle.checked)"
        />
        Allow bubbling and browser defaults</label
      >
      <p>
        Focus this area and press
        <kbd>{{ formatForDisplay('Alt+[KeyB]') }}</kbd
        >. Activity shows whether the document handler also receives the event.
      </p>
      <button (click)="scope.focus()">Focus this area</button>
    </fieldset>
  </section>`,
})
export class Editor {
  readonly repeat = signal(false)
  readonly count = signal(0)
  readonly bubble = signal(false)
  readonly scope = viewChild<ElementRef<HTMLElement>>('scope')
  readonly activity = inject(Activity)
  readonly formatForDisplay = injectFormatForDisplay()
  constructor() {
    injectHotkey(
      'Alt+[ArrowRight]',
      () => this.count.update((n) => n + 1),
      () => ({
        requireReset: !this.repeat(),
        meta: { name: 'Advance counter', group: 'Editor' },
      }),
    )
    injectHotkey(
      'Alt+[KeyB]',
      () => this.activity.log('Target B handler'),
      () => ({
        target: this.scope()?.nativeElement,
        stopPropagation: !this.bubble(),
        preventDefault: !this.bubble(),
        meta: { name: 'Target propagation demo', group: 'Editor' },
      }),
    )
    injectHotkey(
      'Alt+[KeyB]',
      () => this.activity.log('Document B handler received the bubbled event'),
      { meta: { name: 'Document propagation demo', group: 'Editor' } },
    )
    injectHotkey(
      'Alt+[KeyU]',
      () => this.activity.log('Key released: keyup handler'),
      {
        eventType: 'keyup',
        meta: { name: 'Run on release', group: 'Editor' },
      },
    )
  }
}

@Component({
  selector: 'sequence-demo',
  standalone: true,
  // Each page gets its own hotkey scope, active while it exists.
  providers: [provideHotkeys({ scope: 'sequences' })],
  template: ` <section>
    <h2>Sequences</h2>
    <p>
      Try the physical G position twice, G then I, or hold Shift and press R
      then T. Every step is a key that types a character, so turning off
      Single-key shortcuts in the header suspends all three.
    </p>
    <label
      >Time between steps: {{ timeout() }} ms
      <input
        #time
        type="range"
        min="300"
        max="2500"
        step="100"
        [value]="timeout()"
        (input)="timeout.set(+time.value)"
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
        @for (reg of sequences(); track reg.id) {
          <tr>
            <td>{{ reg.options.meta?.name }}</td>
            <td>{{ label(reg.hotkey) }}</td>
            <td>
              {{ reg.matchedStepCount }}/{{ reg.hotkey.length }} steps;
              {{ reg.triggerCount }} fired
            </td>
          </tr>
        }
      </tbody>
    </table>
    <p>
      Wrong keys and timeouts reset progress. Modifier-only presses and
      automatic repeats do not advance a sequence.
    </p>
  </section>`,
})
export class Sequences {
  readonly timeout = signal(1000)
  readonly activity = inject(Activity)
  readonly registrations = injectHotkeyRegistrations()
  readonly sequences = computed(() =>
    this.registrations().filter((reg) => reg.kind === 'sequence'),
  )
  readonly formatForDisplay = injectFormatForDisplay()
  label = (hotkey: Hotkey) =>
    this.formatForDisplay(hotkey, { sequenceSeparator: ' → ' })
  constructor() {
    // An array of chords registers a sequence.
    injectHotkey(
      ['[KeyG]', '[KeyG]'],
      () => this.activity.log('Sequence: go to top'),
      () => ({
        timeout: this.timeout(),
        meta: { name: 'Go to top', group: 'Sequences' },
      }),
    )
    injectHotkeys(
      [
        {
          hotkey: ['[KeyG]', '[KeyI]'],
          callback: () => this.activity.log('Sequence: inbox'),
          options: { meta: { name: 'Open inbox', group: 'Sequences' } },
        },
        {
          hotkey: ['Shift+[KeyR]', 'Shift+[KeyT]'],
          callback: () => this.activity.log('Sequence: shifted chord chain'),
          options: { meta: { name: 'Shifted chain', group: 'Sequences' } },
        },
      ],
      () => ({ timeout: this.timeout() }),
    )
  }
}

@Component({
  selector: 'recording-demo',
  standalone: true,
  // Each page gets its own hotkey scope, active while it exists.
  providers: [provideHotkeys({ scope: 'recording' })],
  template: ` <section>
    <h2>Recording</h2>
    <p>
      Recorded bindings go directly into registrations. Changes live in this
      route's local state.
    </p>
    <label
      >Record by
      <select
        #modeInput
        [value]="mode()"
        [disabled]="recorder.isRecording() || seq.isRecording()"
        (change)="setMode(modeInput.value)"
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
      <kbd>{{ formatForDisplay(hotkey()) }}</kbd> — stored as
      <code>{{ hotkey() }}</code>
    </p>
    <button
      [disabled]="recorder.isRecording() || seq.isRecording()"
      (click)="problem.set(''); recorder.startRecording()"
    >
      {{ recorder.isRecording() ? 'Listening…' : 'Record shortcut' }}</button
    ><button
      (click)="recorder.stopRecording(); hotkey.set(initial); problem.set('')"
    >
      Reset
    </button>
    @if (recorder.isRecording()) {
      <button (click)="recorder.cancelRecording()">Cancel</button>
    }
    <p>
      Include a modifier. Try Alt + 1 for a navigation conflict. Escape cancels;
      Backspace restores the initial shortcut.
    </p>
    <p role="status">{{ problem() }}</p>
    <h3>Sequence</h3>
    <p>
      {{
        seq.isRecording()
          ? label(seq.steps()) || 'Waiting for the first chord…'
          : label(sequence())
      }}
    </p>
    <label
      ><input
        #idleInput
        type="checkbox"
        [checked]="idle()"
        (change)="idle.set(idleInput.checked)"
      />
      Commit after 1.5 seconds idle</label
    ><label
      ><input
        #enterInput
        type="checkbox"
        [checked]="enter()"
        (change)="enter.set(enterInput.checked)"
      />
      Enter commits the sequence</label
    >
    <p>
      <button
        [disabled]="recorder.isRecording() || seq.isRecording()"
        (click)="sequenceProblem.set(''); seq.startRecording()"
      >
        Record sequence</button
      ><button
        [disabled]="!seq.isRecording() || !seq.steps().length"
        (click)="seq.commitRecording()"
      >
        Commit
      </button>
      @if (seq.isRecording()) {
        <button (click)="seq.cancelRecording()">Cancel</button>
      }
    </p>
    <p>
      Record at least two chords. Backspace removes a step; when empty it
      restores the initial sequence. Rejected steps remain editable.
    </p>
    <p role="status">{{ sequenceProblem() }}</p>
  </section>`,
})
export class Recording {
  readonly initial: Hotkey = 'Alt+[KeyR]'
  readonly hotkey = signal<Hotkey>(this.initial)
  readonly sequence = signal<Hotkey>(['[KeyX]', '[KeyY]'])
  readonly mode = signal<RecorderKeyMode>('auto')
  readonly problem = signal('')
  readonly sequenceProblem = signal('')
  readonly idle = signal(false)
  readonly enter = signal(true)
  readonly activity = inject(Activity)
  readonly formatForDisplay = injectFormatForDisplay()
  label = (hotkey: Hotkey) =>
    this.formatForDisplay(hotkey, { sequenceSeparator: ' → ' })
  setMode(value: string) {
    this.mode.set(value === 'key' || value === 'code' ? value : 'auto')
  }
  readonly recorder = injectHotkeyRecorder(() => ({
    recordBy: this.mode(),
    ignoreInputs: false,
    detectConflicts: {
      exclude: (reg) => reg.options.meta?.name === 'Recorded action',
    },
    validate: (_, context) =>
      (context.kind === 'chord' && context.parsedChord.modifiers.length > 0) ||
      'Include a modifier for this action.',
    onReject: (rejection) => this.problem.set(rejectionText(rejection)),
    onRecord: (value) => {
      this.hotkey.set(value)
      this.problem.set('')
      this.activity.log(`Recorded ${value}`)
    },
    onClear: () => {
      this.hotkey.set(this.initial)
      this.problem.set('')
      this.activity.log('Restored default shortcut')
    },
    onCancel: () => this.problem.set('Recording cancelled. Binding unchanged.'),
  }))
  // maxSteps above 1 records sequences; one step records a chord.
  readonly seq = injectHotkeyRecorder(() => ({
    maxSteps: Infinity,
    recordBy: this.mode(),
    ignoreInputs: false,
    idleTimeoutMs: this.idle() ? 1500 : undefined,
    commitKeys: this.enter() ? 'enter' : 'none',
    detectConflicts: {
      exclude: (reg) => reg.options.meta?.name === 'Recorded sequence',
    },
    validate: (value) =>
      (isHotkeySequence(value) && value.length >= 2) ||
      'Record at least two chords.',
    onRecord: (value) => {
      this.sequence.set(value)
      this.sequenceProblem.set('')
      this.activity.log(`Recorded sequence ${this.label(value)}`)
    },
    onReject: (rejection) => this.sequenceProblem.set(rejectionText(rejection)),
    onClear: () => {
      this.sequence.set(['[KeyX]', '[KeyY]'])
      this.sequenceProblem.set('Restored default sequence.')
    },
    onCancel: () => this.sequenceProblem.set('Recording cancelled.'),
  }))
  constructor() {
    injectHotkey(
      this.hotkey,
      () => this.activity.log('Your recorded shortcut fired'),
      { meta: { name: 'Recorded action', group: 'Recording' } },
    )
    injectHotkey(
      this.sequence,
      () => this.activity.log('Your recorded sequence fired'),
      { meta: { name: 'Recorded sequence', group: 'Recording' } },
    )
  }
}

@Component({
  selector: 'format-demo',
  standalone: true,
  // Each page gets its own hotkey scope, active while it exists.
  providers: [provideHotkeys({ scope: 'formatting' })],
  template: ` <section>
    <h2>Formatting</h2>
    <label
      >Platform
      <select
        #platformInput
        [value]="platform()"
        (change)="setPlatform(platformInput.value)"
      >
        <option value="mac">macOS</option>
        <option value="windows">Windows</option>
        <option value="linux">Linux</option>
      </select></label
    >
    <label
      ><input
        #mods
        type="checkbox"
        [checked]="modifiers()"
        (change)="modifiers.set(mods.checked)"
      />
      Modifier symbols</label
    ><label
      ><input
        #keyInput
        type="checkbox"
        [checked]="keys()"
        (change)="keys.set(keyInput.checked)"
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
        @for (binding of bindings; track binding) {
          <tr>
            <td>
              <code>{{ binding }}</code>
            </td>
            <td>{{ formatForDisplay(binding, options()) }}</td>
            <td>
              @for (part of parts(binding); track $index) {
                <kbd>{{ part }}</kbd>
              }
            </td>
          </tr>
        }
      </tbody>
    </table>
    <p>
      Physical codes use readable fallback labels. Supply a resolved
      <code>layoutMap</code> or explicit <code>keyLabels</code> for
      layout-specific labels.
    </p>
  </section>`,
})
export class Formatting {
  readonly platform = signal<HotkeyPlatform>('mac')
  readonly modifiers = signal(false)
  readonly keys = signal(true)
  readonly options = computed(() => ({
    platform: this.platform(),
    useSymbols: { modifiers: this.modifiers(), keys: this.keys() },
  }))
  readonly bindings = [
    'Mod+Shift+ArrowUp',
    'Control++',
    'Alt+[KeyS]',
    'Mod+[NumpadAdd]',
  ] as const
  readonly formatForDisplay = injectFormatForDisplay()
  parts = (binding: Hotkey) =>
    this.formatForDisplay(binding, { ...this.options(), parts: true })
  setPlatform(value: string) {
    this.platform.set(value === 'mac' || value === 'linux' ? value : 'windows')
  }
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [Hint, Tickets, Editor, Sequences, Recording, Formatting],
  template: ` <header>
      <h1>TanStack Hotkeys kitchen sink</h1>
      <p>
        Hold Alt / Option to see shortcut hints. Change routes to see
        registrations mount and unmount.
      </p>
      <nav aria-label="Examples">
        @for (page of pages; track page.path) {
          <a
            [href]="'#' + page.path"
            [class.active]="path() === page.path"
            [attr.aria-keyshortcuts]="formatForAria(page.hotkey)"
            >{{ page.name }} <shortcut-hint [hotkey]="page.hotkey"
          /></a>
        }
      </nav>
      <button
        (click)="show.set(!show())"
        [attr.aria-expanded]="show()"
        [attr.aria-keyshortcuts]="formatForAria('Alt+Shift+[KeyK]')"
      >
        {{ show() ? 'Hide' : 'Show' }} shortcuts
        <shortcut-hint hotkey="Alt+Shift+[KeyK]" />
      </button>
      <label>
        <input
          #characterKeysBox
          type="checkbox"
          [checked]="characterKeys.enabled()"
          (change)="characterKeys.setEnabled(characterKeysBox.checked)"
        />
        Single-key shortcuts
      </label>
      <small>
        Turn off to suspend shortcuts made only of keys that type a character,
        such as the G G sequence (WCAG 2.1.4).
      </small>
    </header>
    @if (show()) {
      <section aria-label="Registered shortcuts">
        <h2>Registered shortcuts</h2>
        <p>
          Global and current-route registrations, including disabled handlers.
          Each page component calls <code>provideHotkeys</code> with its own
          scope. Target shortcuts run only while focus is inside their target.
        </p>
        @for (group of groups(); track group) {
          <div>
            <h3>{{ group }}</h3>
            <table>
              <thead>
                <tr>
                  <th>Action</th>
                  <th>Binding</th>
                  <th>Scope</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                @for (reg of registrations(); track reg.id) {
                  @if ((reg.options.meta?.group ?? 'Other') === group) {
                    <tr>
                      <td>
                        {{ reg.options.meta?.name ?? reg.id }}<br /><small>{{
                          reg.options.meta?.description
                        }}</small>
                      </td>
                      <td>{{ bindingLabel(reg) }}</td>
                      <td>{{ reg.options.scope }}</td>
                      <td>
                        {{
                          reg.options.enabled === false
                            ? 'Disabled'
                            : reg.triggerCount + ' fired'
                        }}
                      </td>
                    </tr>
                  }
                }
              </tbody>
            </table>
          </div>
        }
      </section>
    }
    <main>
      @switch (path()) {
        @case ('/editor') {
          <editor-demo />
        }
        @case ('/sequences') {
          <sequence-demo />
        }
        @case ('/recording') {
          <recording-demo />
        }
        @case ('/formatting') {
          <format-demo />
        }
        @default {
          <ticket-demo />
        }
      }
    </main>
    <section>
      <h2>Key state</h2>
      <p>
        Keys: {{ keys().join(' + ') || 'None' }}<br />Codes: {{ codeLabel()
        }}<br />Shift: {{ shift() ? 'held' : 'released' }}
      </p>
      <h2>Activity</h2>
      <button (click)="activity.messages.set([])">Clear log</button>
      <ul aria-live="polite">
        @for (message of activity.messages(); track $index) {
          <li>{{ message }}</li>
        }
      </ul>
    </section>`,
})
export class AppComponent {
  readonly pages = [
    { path: '/', name: 'Tickets', hotkey: 'Alt+[Digit1]' },
    { path: '/editor', name: 'Editor', hotkey: 'Alt+[Digit2]' },
    { path: '/sequences', name: 'Sequences', hotkey: 'Alt+[Digit3]' },
    { path: '/recording', name: 'Recording', hotkey: 'Alt+[Digit4]' },
    { path: '/formatting', name: 'Formatting', hotkey: 'Alt+[Digit5]' },
  ] as const
  readonly path = signal(location.hash.slice(1) || '/')
  readonly show = signal(false)
  readonly activity = inject(Activity)
  readonly characterKeys = inject(CharacterKeysSetting)
  readonly keys = injectHeldKeys()
  readonly codes = injectHeldKeyCodes()
  readonly shift = injectKeyHold('Shift')
  readonly codeLabel = computed(
    () => Object.values(this.codes()).join(' + ') || 'None',
  )
  readonly registrations = injectHotkeyRegistrations()
  readonly groups = computed(() => [
    ...new Set(
      this.registrations().map((reg) => reg.options.meta?.group ?? 'Other'),
    ),
  ])
  readonly formatForDisplay = injectFormatForDisplay()
  readonly formatForAria = injectFormatForAria()
  bindingLabel = (reg: ReturnType<typeof this.registrations>[number]) =>
    this.formatForDisplay(reg.hotkey, { sequenceSeparator: ' → ' })
  constructor() {
    const update = () => this.path.set(location.hash.slice(1) || '/')
    window.addEventListener('hashchange', update)
    inject(DestroyRef).onDestroy(() =>
      window.removeEventListener('hashchange', update),
    )
    injectHotkeys(
      this.pages.map((page) => ({
        hotkey: page.hotkey,
        callback: () => {
          location.hash = page.path
        },
        options: { meta: { name: `Open ${page.name}`, group: 'Navigation' } },
      })),
      { ignoreInputs: true },
    )
    injectHotkey(
      'Alt+Shift+[KeyK]',
      () => this.show.update((value) => !value),
      { meta: { name: 'Show shortcuts', group: 'Navigation' } },
    )
  }
}
