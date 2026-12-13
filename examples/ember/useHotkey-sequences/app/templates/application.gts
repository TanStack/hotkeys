import Component from '@glimmer/component'
import { tracked } from '@glimmer/tracking'
import { array, fn, hash } from '@ember/helper'
import { on } from '@ember/modifier'
import {
  getHotkeyManager,
  useFormatForDisplay,
  useHotkey,
  useHotkeyHints,
  useHotkeyRegistrations,
} from '@tanstack/ember-hotkeys'

// To change the default timeout for every sequence, create a scope with
// `createHotkeysScope({ hotkey: { timeout: 1500 } })` and use its helpers.
export default class App extends Component {
  formatForDisplay = useFormatForDisplay()
  @tracked lastCommand = 'none'
  @tracked konamiCount = 0
  @tracked helloEnabled = true
  @tracked helloCount = 0
  @tracked saveCount = 0
  @tracked renameCount = 0
  @tracked runTestsCount = 0

  runCommand = (command: string) => (this.lastCommand = command)
  countKonami = () => this.konamiCount++
  toggleHello = (event: Event) =>
    (this.helloEnabled = (event.target as HTMLInputElement).checked)
  countHello = () => this.helloCount++
  countSave = () => this.saveCount++
  countRename = () => this.renameCount++
  countRunTests = () => this.runTestsCount++

  // A click isn't a key press, so it can't cancel a sequence the way a wrong
  // key does. resetSequenceProgress clears every sequence in progress.
  resetProgress = () => getHotkeyManager().resetSequenceProgress()

  // Every sequence's progress, from its registration. Show the one with the
  // most steps matched. matchedStepCount is 0 when a sequence is idle, and
  // resets on completion, a wrong key, or a timeout.
  registrations = useHotkeyRegistrations(this)

  get pendingKeys() {
    const pending = this.registrations.hotkeys
      .filter((reg) => reg.kind === 'sequence')
      .sort((a, b) => b.matchedStepCount - a.matchedStepCount)
      .at(0)
    return pending?.matchedStepCount
      ? this.formatForDisplay(pending.hotkey.slice(0, pending.matchedStepCount))
      : 'none'
  }

  // The hotkeys that the keys pressed so far can still finish. They show after
  // a pause, so a sequence typed at full speed shows nothing.
  nextKeys = useHotkeyHints(this)

  <template>
    {{! An array is a sequence: press each step in order, within 1 second of
        the step before it. (array 'D' 'D') and (array 'D' 'W') share a first
        step, and the second key decides which one fires. meta.name labels
        the hotkey in the list of next keys. }}
    {{useHotkey
      (array 'G' 'G')
      (fn this.runCommand 'Go to top')
      meta=(hash name='Go to top')
    }}
    {{! A one-step array is a plain chord, the same as 'Shift+G'. }}
    {{useHotkey
      (array 'Shift+G')
      (fn this.runCommand 'Go to bottom')
      meta=(hash name='Go to bottom')
    }}
    {{useHotkey
      (array 'D' 'D')
      (fn this.runCommand 'Delete line')
      meta=(hash name='Delete line')
    }}
    {{useHotkey
      (array 'Y' 'Y')
      (fn this.runCommand 'Yank line')
      meta=(hash name='Yank line')
    }}
    {{useHotkey
      (array 'D' 'W')
      (fn this.runCommand 'Delete word')
      meta=(hash name='Delete word')
    }}
    {{useHotkey
      (array 'C' 'I' 'W')
      (fn this.runCommand 'Change inner word')
      meta=(hash name='Change inner word')
    }}

    {{! Sequences only: allow 1.5 seconds between steps instead of the
        default 1 second. A longer gap clears the progress, and the next
        ArrowUp starts over. }}
    {{useHotkey
      (array 'ArrowUp' 'ArrowUp' 'ArrowDown' 'ArrowDown')
      this.countKonami
      meta=(hash name='Konami code')
      timeout=1500
    }}

    {{! While enabled is false, the sequence stays registered but doesn't
        advance or fire, and H E L L O reach the page as plain keys. A
        sequence of letters counts as a character-key shortcut, so give users
        a way to turn it off. }}
    {{useHotkey
      (array 'H' 'E' 'L' 'L' 'O')
      this.countHello
      meta=(hash name='Hello')
      enabled=this.helloEnabled
    }}

    {{! A 5 second timeout leaves time to click Reset progress between the
        two presses of Z. }}
    {{useHotkey
      (array 'Z' 'Z')
      this.countSave
      meta=(hash name='Save and quit')
      timeout=5000
    }}

    {{! By default, a sequence whose first step types a character, such as
        G G, doesn't advance while focus is in a text field. A sequence that
        starts with F2 still fires there, and the R that finishes it doesn't
        type into the field. }}
    {{useHotkey (array 'F2' 'R') this.countRename meta=(hash name='Rename')}}

    {{! Each step is a chord. Shift can stay held between steps, and a Shift
        press on its own doesn't reset progress. [KeyR] and [KeyT] name
        physical keys, so the sequence fires on those positions on any
        layout. }}
    {{useHotkey
      (array 'Shift+[KeyR]' 'Shift+[KeyT]')
      this.countRunTests
      meta=(hash name='Run tests')
    }}

    <div class='app'>
      <header>
        <h1>Sequences with useHotkey</h1>
        <p>
          Pass an array of chords to useHotkey to register a sequence, such as
          G then G in Vim. Each key must follow the previous one within the
          timeout.
        </p>
      </header>

      <main>
        <section class='demo-section'>
          <h2>Vim-style commands</h2>
          <table class='sequence-table'>
            <thead>
              <tr>
                <th>Keys</th>
                <th>Command</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><kbd>{{this.formatForDisplay (array 'G' 'G')}}</kbd></td>
                <td>Go to top</td>
              </tr>
              <tr>
                <td><kbd>{{this.formatForDisplay 'Shift+G'}}</kbd></td>
                <td>Go to bottom</td>
              </tr>
              <tr>
                <td><kbd>{{this.formatForDisplay (array 'D' 'D')}}</kbd></td>
                <td>Delete line</td>
              </tr>
              <tr>
                <td><kbd>{{this.formatForDisplay (array 'Y' 'Y')}}</kbd></td>
                <td>Yank line</td>
              </tr>
              <tr>
                <td><kbd>{{this.formatForDisplay (array 'D' 'W')}}</kbd></td>
                <td>Delete word</td>
              </tr>
              <tr>
                <td><kbd>{{this.formatForDisplay
                      (array 'C' 'I' 'W')
                    }}</kbd></td>
                <td>Change inner word</td>
              </tr>
            </tbody>
          </table>
          <p role='status'>Last command: {{this.lastCommand}}</p>
        </section>

        <section class='demo-section'>
          <h2>Set the time between steps</h2>
          <p>
            Press
            <kbd>{{this.formatForDisplay
                (array 'ArrowUp' 'ArrowUp' 'ArrowDown' 'ArrowDown')
              }}</kbd>
            with up to 1.5 seconds between keys.
          </p>
          <p role='status'>Konami code: {{this.konamiCount}}</p>
        </section>

        <section class='demo-section'>
          <h2>Turn a sequence on and off</h2>
          <label>
            <input
              type='checkbox'
              checked={{this.helloEnabled}}
              {{on 'change' this.toggleHello}}
            />
            Enable the hello sequence
          </label>
          <p>
            Type
            <kbd>{{this.formatForDisplay (array 'H' 'E' 'L' 'L' 'O')}}</kbd>.
          </p>
          <p role='status'>Hello: {{this.helloCount}}</p>
        </section>

        <section class='demo-section'>
          <h2>Show and reset progress</h2>
          <p>
            Press
            <kbd>{{this.formatForDisplay 'Z'}}</kbd>
            once, then reset before the second
            <kbd>{{this.formatForDisplay 'Z'}}</kbd>. Any other sequence in
            progress shows here too.
          </p>
          <button type='button' {{on 'click' this.resetProgress}}>
            Reset progress
          </button>
          <p role='status'>Pending: {{this.pendingKeys}}, Save and quit: {{this.saveCount}}</p>
        </section>

        <section class='demo-section'>
          <h2>Show what to press next</h2>
          <p>
            Press
            <kbd>{{this.formatForDisplay 'G'}}</kbd>,
            <kbd>{{this.formatForDisplay 'D'}}</kbd>, or
            <kbd>{{this.formatForDisplay 'C'}}</kbd>, then pause. The list
            shows the shortcuts that can follow, until the sequence times out.
          </p>
          <ul aria-label='Next keys'>
            {{#each this.nextKeys.hotkeys key='id' as |hint|}}
              <li>
                <kbd>{{this.formatForDisplay hint.hotkey}}</kbd>
                {{hint.options.meta.name}}
              </li>
            {{/each}}
          </ul>
        </section>

        <section class='demo-section'>
          <h2>Typing in a text field</h2>
          <p>
            Type
            <kbd>{{this.formatForDisplay (array 'G' 'G')}}</kbd>
            in the field: it types text and doesn't go to top. Press
            <kbd>{{this.formatForDisplay (array 'F2' 'R')}}</kbd>
            in the field to rename.
          </p>
          <label>
            Notes
            <input type='text' class='demo-input' />
          </label>
          <p role='status'>Rename: {{this.renameCount}}</p>
        </section>

        <section class='demo-section'>
          <h2>Hold Shift between steps</h2>
          <p>
            Press
            <kbd>{{this.formatForDisplay
                (array 'Shift+[KeyR]' 'Shift+[KeyT]')
              }}</kbd>. Shift can stay down between the two keys.
          </p>
          <p role='status'>Run tests: {{this.runTestsCount}}</p>
        </section>
      </main>
    </div>
  </template>
}
