<script lang="ts">
  import {
    createHotkeys,
    defineHotkeyEntry,
    findHotkeyConflicts,
    getFormatForDisplay,
    getHotkeyRegistrations,
    normalizeHotkey,
    validateHotkey,
  } from '@tanstack/svelte-hotkeys'
  import type { Hotkey, HotkeyIssue } from '@tanstack/svelte-hotkeys'

  const formatForDisplay = getFormatForDisplay()

  // Register multiple hotkeys
  let counts = $state({ save: 0, undo: 0, redo: 0 })

  // `meta` doesn't change matching. The registrations table below and the
  // devtools read it to name each hotkey.
  createHotkeys([
    {
      hotkey: 'Shift+S',
      callback: () => counts.save++,
      options: { meta: { name: 'Save', description: 'Save the document' } },
    },
    {
      hotkey: 'Shift+U',
      callback: () => counts.undo++,
      options: { meta: { name: 'Undo', description: 'Undo the last action' } },
    },
    {
      hotkey: 'Shift+R',
      callback: () => counts.redo++,
      options: {
        meta: { name: 'Redo', description: 'Redo the last undone action' },
      },
    },
  ])

  // Check one definition with defineHotkeyEntry
  let pins = $state({ count: 0, modifiers: '' })

  // createHotkeys gives every array item one type that fits any hotkey, so an
  // item's callback `context` can be a chord or a sequence, and reading
  // `context.parsedChord` needs a `context.kind` check first. defineHotkeyEntry
  // types one definition by its hotkey, as createHotkey types its arguments,
  // and returns it unchanged. Use it for a definition you keep in a variable.
  const pin = defineHotkeyEntry({
    hotkey: 'Shift+P',
    // Shift+P is a chord, so `context.parsedChord` needs no kind check.
    callback: (_event, context) => {
      pins.count++
      pins.modifiers = context.parsedChord.modifiers.join('+')
    },
    // Chords only: holding Shift+P fires once. Without `requireReset`, key
    // repeat fires it again for as long as the keys are held. `timeout` here
    // would be a type error, because it applies only to sequences.
    options: { requireReset: true, meta: { name: 'Pin' } },
  })

  // A defined hotkey and an inline item can share one array.
  createHotkeys([
    pin,
    {
      hotkey: 'Shift+O',
      callback: () => (pins = { count: 0, modifiers: '' }),
      options: { meta: { name: 'Clear pins' } },
    },
  ])

  // Share options
  let enabled = $state(true)
  let actionCounts = $state({ a: 0, b: 0, c: 0 })

  // The second argument holds options for every item, and an item's own
  // options win. Unchecking the box disables Action A and Action B. Action C
  // sets `enabled: true` itself, so it keeps firing. Pass the shared options
  // as a function so they update when `enabled` changes.
  // `Alt+[KeyJ]` names the physical J key. On macOS, Option+J types ∆, so a
  // plain `Alt+J` depends on what the layout types there.
  createHotkeys(
    [
      {
        hotkey: 'Alt+[KeyJ]',
        callback: () => actionCounts.a++,
        options: { meta: { name: 'Action A' } },
      },
      {
        hotkey: 'Alt+[KeyK]',
        callback: () => actionCounts.b++,
        options: { meta: { name: 'Action B' } },
      },
      {
        hotkey: 'Alt+[KeyL]',
        callback: () => actionCounts.c++,
        options: { enabled: true, meta: { name: 'Action C' } },
      },
    ],
    () => ({ enabled }),
  )

  // Build the list from data
  let shortcuts = $state<
    Array<{ id: number; hotkey: Hotkey; name: string; count: number }>
  >([
    { id: 0, hotkey: 'Shift+A', name: 'Action 1', count: 0 },
    { id: 1, hotkey: 'Shift+B', name: 'Action 2', count: 0 },
    { id: 2, hotkey: 'Shift+C', name: 'Action 3', count: 0 },
  ])
  let nextId = 3
  let newHotkey = $state('')
  let newName = $state('')
  let message = $state('Add a hotkey to the list.')

  // The only place in this example that maps data into the call. The list
  // comes from the user, so its hotkeys aren't known when the code is
  // written. createHotkey registers its hotkey once, when the component
  // starts, and createHotkeys takes a function that returns an array of any
  // length. It matches items by index, so removing one re-registers the items
  // after it, and their counts in the table below start over.
  createHotkeys(() =>
    shortcuts.map((s) => ({
      hotkey: s.hotkey,
      callback: () => s.count++,
      options: { meta: { name: s.name } },
    })),
  )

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

  function addShortcut(event: SubmitEvent) {
    event.preventDefault()
    const name = newName.trim()
    if (!name) {
      message = 'Enter a name.'
      return
    }
    // Check the text before registering it. Invalid text doesn't register,
    // and an unknown key, such as a lowercase `escape`, registers but never
    // fires. Both fail silently in production.
    const validation = validateHotkey(newHotkey.trim())
    const issues = [...validation.errors, ...validation.warnings]
    if (issues.length > 0) {
      message = issues.map(issueText).join(' ')
      return
    }
    const hotkey = normalizeHotkey(newHotkey.trim())
    // findHotkeyConflicts lists live registrations that the new hotkey would
    // duplicate. Without this check, the duplicate registers anyway, both
    // callbacks run, and the library logs a warning in development.
    const [conflict] = findHotkeyConflicts(hotkey)
    if (conflict) {
      message = `Already used by ${conflict.registration.options.meta?.name ?? 'another hotkey'}.`
      return
    }
    shortcuts.push({ id: nextId++, hotkey, name, count: 0 })
    message = `Added ${name}.`
    newHotkey = ''
    newName = ''
  }

  // List the registrations
  // Every registration on the page, chords and sequences. It updates when a
  // hotkey registers, unregisters, changes `enabled`, or fires.
  const registrations = getHotkeyRegistrations()
</script>

<div class="app">
  <header>
    <h1>createHotkeys</h1>
    <p>
      Register a list of hotkeys in one createHotkeys call. The list can change
      length later, which separate createHotkey calls can't.
    </p>
  </header>
  <main>
    <section class="demo-section">
      <h2>Register multiple hotkeys</h2>
      <div class="hotkey-grid">
        <div><kbd>{formatForDisplay('Shift+S')}</kbd> Save</div>
        <div><kbd>{formatForDisplay('Shift+U')}</kbd> Undo</div>
        <div><kbd>{formatForDisplay('Shift+R')}</kbd> Redo</div>
      </div>
      <p role="status">
        Save: {counts.save}, Undo: {counts.undo}, Redo: {counts.redo}
      </p>
    </section>

    <section class="demo-section">
      <h2>Check one definition with defineHotkeyEntry</h2>
      <p>
        Hold <kbd>{formatForDisplay('Shift+P')}</kbd> to pin once. Press
        <kbd>{formatForDisplay('Shift+O')}</kbd> to clear.
      </p>
      <p role="status">
        Pins: {pins.count}{pins.modifiers
          ? `, modifiers: ${pins.modifiers}`
          : ''}
      </p>
    </section>

    <section class="demo-section">
      <h2>Share options</h2>
      <label>
        <input type="checkbox" bind:checked={enabled} />
        Enable shared hotkeys
      </label>
      <div class="hotkey-grid">
        <div><kbd>{formatForDisplay('Alt+[KeyJ]')}</kbd> Action A</div>
        <div><kbd>{formatForDisplay('Alt+[KeyK]')}</kbd> Action B</div>
        <div>
          <kbd>{formatForDisplay('Alt+[KeyL]')}</kbd> Action C (always on)
        </div>
      </div>
      <p role="status">
        Action A: {actionCounts.a}, Action B: {actionCounts.b}, Action C: {actionCounts.c}
      </p>
    </section>

    <section class="demo-section">
      <h2>Build the list from data</h2>
      <ul class="dynamic-list">
        {#each shortcuts as s (s.id)}
          <li class="dynamic-item">
            <kbd>{formatForDisplay(s.hotkey)}</kbd>
            <span>{s.name}</span>
            <span class="count">Fired {s.count}</span>
            <button
              type="button"
              onclick={() =>
                (shortcuts = shortcuts.filter((item) => item.id !== s.id))}
            >
              Remove
            </button>
          </li>
        {/each}
      </ul>
      <form class="add-form" onsubmit={addShortcut}>
        <label>
          Hotkey <input bind:value={newHotkey} placeholder="Shift+D" />
        </label>
        <label>
          Name <input bind:value={newName} placeholder="Action 4" />
        </label>
        <button type="submit">Add</button>
      </form>
      <p role="status">{message}</p>
    </section>

    <section class="demo-section">
      <h2>List the registrations</h2>
      <p role="status">{registrations.hotkeys.length} hotkeys registered</p>
      <table class="registrations-table">
        <thead>
          <tr>
            <th>Hotkey</th>
            <th>Name</th>
            <th>Status</th>
            <th>Fired</th>
          </tr>
        </thead>
        <tbody>
          {#each registrations.hotkeys as reg (reg.id)}
            <tr>
              <td><kbd>{formatForDisplay(reg.hotkey)}</kbd></td>
              <td>{reg.options.meta?.name}</td>
              <td>{reg.status}</td>
              <td>{reg.triggerCount}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </section>
  </main>
</div>
