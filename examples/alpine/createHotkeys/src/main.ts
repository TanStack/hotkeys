import {
  createHotkeysScope,
  defineHotkeyEntry,
  findHotkeyConflicts,
  hotkeysPlugin,
  normalizeHotkey,
  validateHotkey,
} from '@tanstack/alpine-hotkeys'
import Alpine from 'alpinejs'
import type { Hotkey, HotkeyIssue } from '@tanstack/alpine-hotkeys'
import './index.css'

// Gives every hotkeys scope the app's Alpine instance.
Alpine.plugin(hotkeysPlugin)

// validateHotkey returns reason codes, so the app writes the messages.
const issueText = ({ reason, part }: HotkeyIssue) =>
  ({
    empty: 'Enter a hotkey.',
    'empty-part': 'Remove the empty part between + signs.',
    'unknown-modifier': `Unknown modifier ${part}.`,
    'invalid-physical-key': `${part} isn't a physical key code.`,
    'modifier-only': `Add a key after ${part}.`,
    'unknown-key': `Unknown key ${part}. Key names are case-sensitive.`,
  })[reason]

let nextId = 3

class App {
  // Owns this component's hotkeys and subscriptions until `destroy()`.
  private hotkeysScope = createHotkeysScope()

  formatForDisplay = this.hotkeysScope.createFormatForDisplay()
  // Every registration on the page, chords and sequences, in `.hotkeys`. It
  // updates when a hotkey registers, unregisters, changes `enabled`, or
  // fires.
  registrations = this.hotkeysScope.createHotkeyRegistrations()

  counts = { save: 0, undo: 0, redo: 0 }
  pins = { count: 0, modifiers: '' }
  sharedEnabled = true
  sharedCounts = { a: 0, b: 0, c: 0 }
  shortcuts: Array<{
    id: number
    hotkey: Hotkey
    name: string
    count: number
  }> = [
    { id: 0, hotkey: 'Shift+A', name: 'Action 1', count: 0 },
    { id: 1, hotkey: 'Shift+B', name: 'Action 2', count: 0 },
    { id: 2, hotkey: 'Shift+C', name: 'Action 3', count: 0 },
  ]
  newHotkey = ''
  newName = ''
  message = 'Add a hotkey to the list.'

  addShortcut() {
    const name = this.newName.trim()
    if (!name) {
      this.message = 'Enter a name.'
      return
    }
    // Check the text before registering it. Invalid text doesn't register,
    // and an unknown key, such as a lowercase `escape`, registers but never
    // fires. Both fail silently in production.
    const validation = validateHotkey(this.newHotkey.trim())
    const issues = [...validation.errors, ...validation.warnings]
    if (issues.length > 0) {
      this.message = issues.map(issueText).join(' ')
      return
    }
    const hotkey = normalizeHotkey(this.newHotkey.trim())
    // findHotkeyConflicts lists live registrations that the new hotkey would
    // duplicate. Without this check, the duplicate registers anyway, both
    // callbacks run, and the library logs a warning in development.
    const [conflict] = findHotkeyConflicts(hotkey)
    if (conflict) {
      this.message = `Already used by ${conflict.registration.options.meta?.name ?? 'another hotkey'}.`
      return
    }
    this.shortcuts = [
      ...this.shortcuts,
      { id: nextId++, hotkey, name, count: 0 },
    ]
    this.message = `Added ${name}.`
    this.newHotkey = ''
    this.newName = ''
  }

  init() {
    // Register multiple hotkeys

    // `meta` doesn't change matching. The registrations table and the
    // devtools read it to name each hotkey.
    this.hotkeysScope.createHotkeys([
      {
        hotkey: 'Shift+S',
        callback: () => {
          this.counts.save++
        },
        options: { meta: { name: 'Save', description: 'Save the document' } },
      },
      {
        hotkey: 'Shift+U',
        callback: () => {
          this.counts.undo++
        },
        options: {
          meta: { name: 'Undo', description: 'Undo the last action' },
        },
      },
      {
        hotkey: 'Shift+R',
        callback: () => {
          this.counts.redo++
        },
        options: {
          meta: { name: 'Redo', description: 'Redo the last undone action' },
        },
      },
    ])

    // Check one definition with defineHotkeyEntry

    // createHotkeys gives every array item one type that fits any hotkey, so
    // an item's callback `context` can be a chord or a sequence, and reading
    // `context.parsedChord` needs a `context.kind` check first. defineHotkeyEntry
    // types one definition by its hotkey, as createHotkey types its
    // arguments, and returns it unchanged. Use it for a definition you keep
    // in a variable.
    const pin = defineHotkeyEntry({
      hotkey: 'Shift+P',
      // Shift+P is a chord, so `context.parsedChord` needs no kind check.
      callback: (_event, context) => {
        this.pins = {
          count: this.pins.count + 1,
          modifiers: context.parsedChord.modifiers.join('+'),
        }
      },
      // Chords only: holding Shift+P fires once. Without `requireReset`, key
      // repeat fires it again for as long as the keys are held. `timeout`
      // here would be a type error, because it applies only to sequences.
      options: { requireReset: true, meta: { name: 'Pin' } },
    })

    // A defined hotkey and an inline item can share one array.
    this.hotkeysScope.createHotkeys([
      pin,
      {
        hotkey: 'Shift+O',
        callback: () => {
          this.pins = { count: 0, modifiers: '' }
        },
        options: { meta: { name: 'Clear pins' } },
      },
    ])

    // Share options

    // The second argument holds options for every item, and an item's own
    // options win. A getter keeps `enabled` in step with the checkbox, so
    // unchecking it disables Action A and Action B. Action C sets
    // `enabled: true` itself, so it keeps firing.
    // `Alt+[KeyJ]` names the physical J key. On macOS, Option+J types ∆, so a
    // plain `Alt+J` depends on what the layout types there.
    this.hotkeysScope.createHotkeys(
      [
        {
          hotkey: 'Alt+[KeyJ]',
          callback: () => {
            this.sharedCounts.a++
          },
          options: { meta: { name: 'Action A' } },
        },
        {
          hotkey: 'Alt+[KeyK]',
          callback: () => {
            this.sharedCounts.b++
          },
          options: { meta: { name: 'Action B' } },
        },
        {
          hotkey: 'Alt+[KeyL]',
          callback: () => {
            this.sharedCounts.c++
          },
          options: { enabled: true, meta: { name: 'Action C' } },
        },
      ],
      () => ({ enabled: this.sharedEnabled }),
    )

    // Build the list from data

    // The only place in this example that maps data into the call. The list
    // comes from the user, so its hotkeys aren't known when the code is
    // written. A getter makes the call follow the list as it grows and
    // shrinks. createHotkeys matches items by index, so removing one
    // re-registers the items after it, and their counts in the table below
    // start over.
    this.hotkeysScope.createHotkeys(() =>
      this.shortcuts.map((s) => ({
        hotkey: s.hotkey,
        callback: () => {
          s.count++
        },
        options: { meta: { name: s.name } },
      })),
    )
  }

  destroy() {
    this.hotkeysScope.destroy()
  }
}

Alpine.data('app', () => new App())
Alpine.start()
