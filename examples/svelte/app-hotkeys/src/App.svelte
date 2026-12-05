<script module lang="ts">
  import { defineAppHotkeys } from '@tanstack/svelte-hotkeys'

  // A large app can declare hotkeys next to the feature that owns them, then
  // spread them into the one object it provides. Each entry keeps its id and
  // the kind of its default, so `timeout` stays a sequence option here.
  const navigationHotkeys = defineAppHotkeys({
    'nav.inbox': {
      hotkey: ['G', 'I'],
      meta: {
        name: 'Go to inbox',
        description: 'Press G, then I',
        group: 'Navigation',
      },
      // Sequences only. Without it, each key must follow within 1000 ms.
      options: { timeout: 1500 },
    },
  })

  // Every hotkey in the app, declared once. The keys ('doc.save') are ids:
  // saved custom hotkeys refer to them, so keep them stable. The guide puts
  // this in its own module that loads with the app shell; it lives here so the
  // whole example is in one file.
  const appHotkeys = defineAppHotkeys({
    'doc.save': {
      hotkey: 'Mod+S',
      meta: { name: 'Save', description: 'Saves the note', group: 'Document' },
      // Chords only. Without it, holding Mod+S saves again on every key
      // repeat. Mod+S would open the browser's Save dialog; a matched hotkey
      // calls `preventDefault` by default.
      options: { requireReset: true },
    },
    'doc.publish': {
      hotkey: 'Mod+Enter',
      meta: {
        name: 'Publish',
        description: 'Works only while the note has text',
        group: 'Document',
      },
    },
    // `null` declares an action with no default hotkey. It registers nothing
    // until the user assigns one.
    'doc.archive': {
      hotkey: null,
      meta: {
        name: 'Archive',
        description: 'No default hotkey',
        group: 'Document',
      },
    },
    ...navigationHotkeys,
  })

  // Types `getAppHotkeys()`, `getCustomHotkeys()`, and saved custom hotkeys by
  // the ids above, so a misspelled id is a type error.
  declare module '@tanstack/svelte-hotkeys' {
    interface Register {
      appHotkeys: typeof appHotkeys
    }
  }
</script>

<script lang="ts">
  import { TanStackDevtools } from '@tanstack/svelte-devtools'
  import {
    createHotkey,
    createHotkeyRecorder,
    getAppHotkeyList,
    getAppHotkeys,
    getCustomHotkeys,
    getFormatForDisplay,
    getHotkeyRegistrations,
    setHotkeysContext,
  } from '@tanstack/svelte-hotkeys'
  import { hotkeysDevtoolsPlugin } from '@tanstack/svelte-hotkeys-devtools'
  import type { AppHotkeyId } from '@tanstack/svelte-hotkeys'

  // Does what `<HotkeysProvider>` does, for this component and its children,
  // so the whole example fits in one file. `customHotkeys` is the user's
  // saved changes, read once here. `onCustomHotkeysChange` gets every change,
  // ready to save. Your app owns storage, so swap localStorage for a server
  // without other changes.
  setHotkeysContext({
    appHotkeys,
    customHotkeys: JSON.parse(
      localStorage.getItem('tanstack-hotkeys-app-hotkeys') ?? '{}',
    ),
    onCustomHotkeysChange: (customHotkeys) =>
      localStorage.setItem(
        'tanstack-hotkeys-app-hotkeys',
        JSON.stringify(customHotkeys),
      ),
  })

  const formatForDisplay = getFormatForDisplay()
  // Effective app hotkeys: each declaration with the user's custom hotkey
  // applied. The direct `appHotkeys` object above only has the defaults.
  const effective = getAppHotkeys()

  let lastAction = $state('')

  // Registers a handler by id. The getter makes the registration follow the
  // user's changes below.
  createHotkey(
    () => effective.current['doc.save'],
    () => (lastAction = 'Save'),
  )
  createHotkey(
    () => effective.current['nav.inbox'],
    () => (lastAction = 'Go to inbox'),
  )
  // Registers nothing while Archive has no hotkey. Once the user assigns one
  // below, this starts firing without any change here.
  createHotkey(
    () => effective.current['doc.archive'],
    () => (lastAction = 'Archive'),
  )

  let note = $state<HTMLTextAreaElement>()
  let published = $state('')

  // The default `ignoreInputs: 'auto'` lets Mod shortcuts fire in text
  // fields, so Mod+Enter works while typing in the note. The hotkey calls
  // `preventDefault`, so the textarea gets no new line.
  createHotkey(
    () => effective.current['doc.publish'],
    () => (published = note?.value.trim() ?? ''),
    {
      // A getter is read on each key press and on `trigger()`. The note is
      // uncontrolled, so this reads the element instead of state that
      // changes on every keystroke.
      enabled: () => !!note?.value.trim(),
      // Merged over the declared meta for this registration only.
      // Registration lists, such as the buttons below, show "Publish note";
      // the cheat sheet keeps the declared "Publish".
      meta: { name: 'Publish note' },
    },
  )

  // Every mounted registration. A registration's meta includes call-site
  // meta, so Publish shows as "Publish note".
  const registrations = getHotkeyRegistrations()
  let result = $state('')

  // Every app hotkey, mounted or not, with `isCustom` for changed ones.
  const list = getAppHotkeyList()
  const groups = $derived([
    ...new Set(list.current.map((item) => item.appHotkey.meta?.group)),
  ])
  const customCount = $derived(
    list.current.filter((item) => item.isCustom).length,
  )

  const custom = getCustomHotkeys()
  let editing = $state<AppHotkeyId | null>(null)
  let message = $state('No changes')

  const nameOf = (id: AppHotkeyId) =>
    list.current.find((item) => item.appHotkey.id === id)?.appHotkey.meta?.name

  // One recorder for every row. `maxSteps: Infinity` records a chord or a
  // sequence: press each chord, then Enter. Escape cancels. Backspace with
  // nothing recorded clears the hotkey. App hotkeys don't fire while it
  // records. The callbacks read `editing` when they run, so they see the row
  // being changed.
  const recorder = createHotkeyRecorder({
    maxSteps: Infinity,
    // Rejecting keeps the recording open with its steps.
    validate: (hotkey, context) => {
      if (!editing) return false
      // Pass `context` so a hotkey spelled differently that the same key
      // press fires counts as a conflict.
      const conflicts = custom.findConflicts(editing, hotkey, context)
      return (
        conflicts.length === 0 ||
        `Not changed: used by ${conflicts[0]?.meta?.name}`
      )
    },
    onReject: (rejection) =>
      (message = rejection.message ?? 'Not changed: try another hotkey'),
    onRecord: (hotkey, context) => {
      if (!editing) return
      custom.setCustomHotkey(editing, hotkey, context)
      message = `Changed ${nameOf(editing)}`
      editing = null
    },
    onClear: () => {
      if (!editing) return
      custom.setCustomHotkey(editing, null)
      message = `Unassigned ${nameOf(editing)}`
      editing = null
    },
    onCancel: () => {
      message = 'Recording cancelled'
      editing = null
    },
  })

  const devtoolsPlugins = [hotkeysDevtoolsPlugin()]
</script>

<div class="app">
  <header>
    <h1>App Hotkeys</h1>
    <p>
      Declare every hotkey once with <code>defineAppHotkeys</code>, register
      handlers by id, list them in a cheat sheet, and let users change them.
    </p>
  </header>

  <main>
    <section class="demo-section">
      <h2>Register app hotkeys</h2>
      <p>
        Components register a handler for an app hotkey by its id. The labels
        follow the hotkeys you change below.
      </p>
      <ul>
        <li>
          Save: <kbd
            >{(effective.current['doc.save'].hotkey &&
              formatForDisplay(effective.current['doc.save'].hotkey)) ||
              'Unassigned'}</kbd
          >
        </li>
        <li>
          Go to inbox: <kbd
            >{(effective.current['nav.inbox'].hotkey &&
              formatForDisplay(effective.current['nav.inbox'].hotkey)) ||
              'Unassigned'}</kbd
          >
        </li>
        <li>
          Archive: <kbd
            >{(effective.current['doc.archive'].hotkey &&
              formatForDisplay(effective.current['doc.archive'].hotkey)) ||
              'Unassigned'}</kbd
          >
        </li>
      </ul>
      <p role="status">
        {lastAction ? `Last action: ${lastAction}` : 'No action yet'}
      </p>
    </section>

    <section class="demo-section">
      <h2>Enabled getter and call-site meta</h2>
      <p>
        Type a note, then press <kbd
          >{(effective.current['doc.publish'].hotkey &&
            formatForDisplay(effective.current['doc.publish'].hotkey)) ||
            'Unassigned'}</kbd
        >. Publish does nothing while the note is empty.
      </p>
      <label>
        Note
        <textarea bind:this={note} rows="3"></textarea>
      </label>
      <p role="status">
        {published ? `Published: ${published}` : 'Nothing published'}
      </p>
    </section>

    <section class="demo-section">
      <h2>Run actions without a key press</h2>
      <p>
        Each button calls the registration's <code>trigger()</code>, which runs
        its handler and returns whether it ran. It checks only
        <code>enabled</code>.
      </p>
      <div class="toolbar">
        {#each registrations.hotkeys.filter((reg) => reg.options.appHotkeyId !== undefined) as reg (reg.id)}
          <button
            type="button"
            onclick={() => {
              const name = reg.options.meta?.name
              result = reg.trigger() ? `Ran: ${name}` : `Not run: ${name}`
            }}
          >
            {reg.options.meta?.name}
          </button>
        {/each}
      </div>
      <p role="status">{result || 'No button clicked'}</p>
    </section>

    <section class="demo-section">
      <h2>Cheat sheet</h2>
      <p>
        Lists every app hotkey, including ones no mounted component registers,
        such as Archive before it has a hotkey.
      </p>
      {#each groups as group (group)}
        <div>
          <h3>{group}</h3>
          <ul>
            {#each list.current.filter((item) => item.appHotkey.meta?.group === group) as { appHotkey, isCustom } (appHotkey.id)}
              <li>
                {appHotkey.meta?.name}:
                <kbd
                  >{(appHotkey.hotkey && formatForDisplay(appHotkey.hotkey)) ||
                    'Unassigned'}</kbd
                >{isCustom ? ' (custom)' : ''}<br /><small
                  >{appHotkey.meta?.description}</small
                >
              </li>
            {/each}
          </ul>
        </div>
      {/each}
      <p role="status">
        Customized: {customCount} of {list.current.length}
      </p>
    </section>

    <section class="demo-section">
      <h2>Change hotkeys</h2>
      <p>
        Changes are saved to <code>localStorage</code> and survive a reload. Only
        differences from the declared defaults are saved, so users who never changed
        a hotkey get your new defaults.
      </p>
      <table>
        <tbody>
          {#each list.current as { appHotkey, isCustom } (appHotkey.id)}
            <tr>
              <th scope="row">{appHotkey.meta?.name}</th>
              <td>
                <kbd
                  >{editing === appHotkey.id
                    ? formatForDisplay(recorder.steps) || 'Press keys'
                    : (appHotkey.hotkey &&
                        formatForDisplay(appHotkey.hotkey)) ||
                      'Unassigned'}</kbd
                >
              </td>
              <td>
                <button
                  type="button"
                  disabled={recorder.isRecording}
                  onclick={() => {
                    editing = appHotkey.id
                    message = `Recording ${appHotkey.meta?.name}: press keys, then Enter`
                    recorder.startRecording()
                  }}
                >
                  Change
                </button>
                <button
                  type="button"
                  disabled={recorder.isRecording || !isCustom}
                  onclick={() => {
                    custom.resetCustomHotkey(appHotkey.id)
                    message = `Reset ${appHotkey.meta?.name}`
                  }}
                >
                  Reset
                </button>
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
      <p>
        Saved: <code>{JSON.stringify(custom.current)}</code>
      </p>
      <button
        type="button"
        disabled={recorder.isRecording}
        onclick={() => {
          custom.resetCustomHotkeys()
          message = 'Reset all hotkeys'
        }}
      >
        Reset all
      </button>
      <p role="status">{message}</p>
    </section>
  </main>
</div>

{#if import.meta.env.DEV}
  <TanStackDevtools plugins={devtoolsPlugins} />
{/if}
