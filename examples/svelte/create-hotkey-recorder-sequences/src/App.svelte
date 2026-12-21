<script lang="ts">
  import {
    createHotkeyRecorder,
    createHotkeys,
    getFormatForDisplay,
  } from '@tanstack/svelte-hotkeys'
  import type { Hotkey } from '@tanstack/svelte-hotkeys'

  const formatForDisplay = getFormatForDisplay()

  // A recorded hotkey as text: `Mod+S` for a chord, `G H` for a sequence. A
  // sequence is an array of chords, such as `['G', 'H']`.
  function hotkeyText(hotkey: Hotkey) {
    return Array.isArray(hotkey) ? hotkey.join(' ') : hotkey
  }

  // Shortcut list
  let listStatus = $state('Not recording')
  let editing = $state<string | null>(null)
  let shortcuts = $state<Array<{ name: string; hotkey: Hotkey | null }>>([
    { name: 'Save', hotkey: 'Mod+S' },
    { name: 'Go to inbox', hotkey: ['G', 'I'] },
    { name: 'Go to settings', hotkey: ['G', 'S'] },
  ])

  // With `maxSteps: Infinity`, each chord adds a step and Enter saves. One
  // step saves as a chord string such as 'Mod+S'; two or more save as a
  // sequence such as ['G', 'H']. Backspace removes the last step, and on an
  // empty recording calls `onClear`. Escape cancels. The callbacks read
  // `editing` when they run, so they see the row the user clicked last.
  const recorder = createHotkeyRecorder({
    maxSteps: Infinity,
    onRecord: (hotkey) => {
      const row = shortcuts.find((s) => s.name === editing)
      if (row) row.hotkey = hotkey
      listStatus = `${editing} is now ${hotkeyText(hotkey)}`
      editing = null
    },
    onCancel: () => {
      listStatus = `${editing} unchanged`
      editing = null
    },
    // The recorder only reports the clear; this app decides that clearing
    // unbinds the shortcut.
    onClear: () => {
      const row = shortcuts.find((s) => s.name === editing)
      if (row) row.hotkey = null
      listStatus = `${editing} cleared`
      editing = null
    },
  })

  // The shortcuts are user data held in state, so mapping them into one
  // `createHotkeys` call is the point here. Passed as a function, the list
  // registers again when a shortcut changes. Chords and sequences register
  // the same way, and a null hotkey registers nothing. Mod+S would open the
  // browser's Save dialog; a matched hotkey calls `preventDefault` by
  // default. While any recorder is recording, these hotkeys pause.
  createHotkeys(() =>
    shortcuts.map((s) => ({
      hotkey: s.hotkey,
      callback: () => (listStatus = `Ran ${s.name}`),
      options: { meta: { name: s.name } },
    })),
  )

  // Max steps
  let maxStepsStatus = $state('Not recording')

  // Recording saves by itself when it reaches `maxSteps`, here the second
  // chord. Enter still saves a single chord before that.
  const twoSteps = createHotkeyRecorder({
    maxSteps: 2,
    onRecord: (hotkey) => (maxStepsStatus = `Recorded ${hotkeyText(hotkey)}`),
    onCancel: () => (maxStepsStatus = 'Cancelled'),
  })

  // Commit keys
  let commitStatus = $state('Not recording')

  // The default, `commitKeys: 'enter'`: plain Enter saves the steps.
  const enterSaves = createHotkeyRecorder({
    maxSteps: Infinity,
    commitKeys: 'enter',
    onRecord: (hotkey) => (commitStatus = `Recorded ${hotkeyText(hotkey)}`),
    onCancel: () => (commitStatus = 'Cancelled'),
  })

  // With `commitKeys: 'none'`, Enter is recorded as a step, so a sequence
  // can end in Enter. Save with `commitRecording()`, `idleTimeoutMs`, or
  // `maxSteps` instead.
  const enterRecords = createHotkeyRecorder({
    maxSteps: Infinity,
    commitKeys: 'none',
    onRecord: (hotkey) => (commitStatus = `Recorded ${hotkeyText(hotkey)}`),
    onCancel: () => (commitStatus = 'Cancelled'),
  })

  // Idle timeout
  let idleStatus = $state('Not recording')

  // Saves one second after the last chord, so the user doesn't need Enter.
  // Each new chord restarts the wait. Without it, a recording waits for
  // Enter or `maxSteps`.
  const idleSaves = createHotkeyRecorder({
    maxSteps: Infinity,
    idleTimeoutMs: 1000,
    onRecord: (hotkey) => (idleStatus = `Recorded ${hotkeyText(hotkey)}`),
    onCancel: () => (idleStatus = 'Cancelled'),
  })

  // Validation
  let validationStatus = $state('Not recording')

  // `validate` runs when the recording saves. Check `context.kind` before
  // reading `parsedChord` (one step) or `parsedSequence` (two or more). A
  // rejected recording keeps its steps, so the user can add a chord or press
  // Backspace instead of starting over.
  const validated = createHotkeyRecorder({
    maxSteps: Infinity,
    validate: (_hotkey, context) =>
      context.kind === 'sequence' ||
      context.parsedChord.modifiers.length > 0 ||
      'A single chord needs a modifier.',
    onReject: ({ reason, message }) =>
      (validationStatus = message
        ? `Rejected: ${message}`
        : `Rejected (${reason})`),
    onRecord: (hotkey) => (validationStatus = `Recorded ${hotkeyText(hotkey)}`),
    onCancel: () => (validationStatus = 'Cancelled'),
  })

  // Conflicts
  let conflictsStatus = $state('Not recording')

  // `detectConflicts` rejects a recording that a mounted hotkey already
  // uses, including prefixes: a chord conflicts with a sequence that starts
  // with it, so `G` conflicts with G I. A sequence conflicts with a chord
  // equal to its first step. G H and G I don't conflict.
  const conflictChecked = createHotkeyRecorder({
    maxSteps: Infinity,
    detectConflicts: true,
    onReject: ({ reason, hotkey, conflicts }) =>
      (conflictsStatus =
        reason === 'conflict' && hotkey
          ? `Rejected: ${hotkeyText(hotkey)} is used by ${conflicts
              ?.map((c) => c.registration.options.meta?.name)
              .join(', ')}`
          : `Rejected (${reason})`),
    onRecord: (hotkey) => (conflictsStatus = `Recorded ${hotkeyText(hotkey)}`),
    onCancel: () => (conflictsStatus = 'Cancelled'),
  })
</script>

<div class="app">
  <header>
    <h1>Recording Sequences</h1>
    <p>
      With <code>maxSteps</code> above 1, <code>createHotkeyRecorder</code>
      records several chords in a row, such as G then I. Each section shows one recorder
      option.
    </p>
  </header>

  <main>
    <section class="demo-section">
      <h2>Shortcut list</h2>
      <p>
        Click Edit, press each chord in order, then press Enter. Backspace
        removes the last chord, or clears the shortcut when none are left.
        Escape cancels.
      </p>
      <ul class="shortcut-list">
        {#each shortcuts as s (s.name)}
          <li>
            <span>
              {s.name}
            </span>{#if editing === s.name && recorder.isRecording}
              {#if recorder.steps.length > 0}
                <kbd>{formatForDisplay(recorder.steps)}</kbd>
              {:else}
                <span>Press keys</span>
              {/if}
            {:else if s.hotkey}
              <kbd>{formatForDisplay(s.hotkey)}</kbd>
            {:else}
              <span>No shortcut</span>
            {/if}{#if editing === s.name && recorder.isRecording}
              <button type="button" onclick={recorder.cancelRecording}>
                Cancel
              </button>
            {:else}
              <button
                type="button"
                onclick={() => {
                  // Starting while already recording does nothing, so a click
                  // on another row moves the recording to that row.
                  recorder.startRecording()
                  editing = s.name
                  listStatus = `Recording ${s.name}`
                }}
              >
                Edit
              </button>
            {/if}
          </li>
        {/each}
      </ul>
      <p role="status" class="status">{listStatus}</p>
    </section>

    <section class="demo-section">
      <h2>Max steps</h2>
      <p>
        Press <kbd>{formatForDisplay('G')}</kbd>, then
        <kbd>{formatForDisplay('H')}</kbd>. Recording ends at the second chord
        without Enter.
      </p>
      <div class="buttons">
        <button
          type="button"
          onclick={() => {
            twoSteps.startRecording()
            maxStepsStatus = 'Recording'
          }}
        >
          Record
        </button>
      </div>
      <p role="status" class="status">{maxStepsStatus}</p>
    </section>

    <section class="demo-section">
      <h2>Commit keys</h2>
      <p>
        Press <kbd>{formatForDisplay('G')}</kbd>, then
        <kbd>{formatForDisplay('Enter')}</kbd> with each button. With commitKeys:
        'none', click Done to save.
      </p>
      <div class="buttons">
        <button
          type="button"
          onclick={() => {
            enterSaves.startRecording()
            commitStatus = 'Recording'
          }}
        >
          Record (commitKeys: 'enter')
        </button>
        <button
          type="button"
          onclick={() => {
            enterRecords.startRecording()
            commitStatus = 'Recording'
          }}
        >
          Record (commitKeys: 'none')
        </button>
        <button
          type="button"
          disabled={enterRecords.steps.length === 0}
          onclick={enterRecords.commitRecording}
        >
          Done
        </button>
      </div>
      {#if enterRecords.steps.length > 0}
        <p>Steps: <kbd>{formatForDisplay(enterRecords.steps)}</kbd></p>
      {/if}
      <p role="status" class="status">{commitStatus}</p>
    </section>

    <section class="demo-section">
      <h2>Idle timeout</h2>
      <p>
        Press <kbd>{formatForDisplay('G')}</kbd>, then
        <kbd>{formatForDisplay('H')}</kbd>, and wait one second.
      </p>
      <div class="buttons">
        <button
          type="button"
          onclick={() => {
            idleSaves.startRecording()
            idleStatus = 'Recording'
          }}
        >
          Record
        </button>
      </div>
      {#if idleSaves.steps.length > 0}
        <p>Steps: <kbd>{formatForDisplay(idleSaves.steps)}</kbd></p>
      {/if}
      <p role="status" class="status">{idleStatus}</p>
    </section>

    <section class="demo-section">
      <h2>Validation</h2>
      <p>
        Press <kbd>{formatForDisplay('G')}</kbd>, then
        <kbd>{formatForDisplay('Enter')}</kbd> to see the rejection. Then press
        <kbd>{formatForDisplay('H')}</kbd> and
        <kbd>{formatForDisplay('Enter')}</kbd>.
      </p>
      <div class="buttons">
        <button
          type="button"
          onclick={() => {
            validated.startRecording()
            validationStatus = 'Recording'
          }}
        >
          Record
        </button>
      </div>
      {#if validated.steps.length > 0}
        <p>Steps: <kbd>{formatForDisplay(validated.steps)}</kbd></p>
      {/if}
      <p role="status" class="status">{validationStatus}</p>
    </section>

    <section class="demo-section">
      <h2>Conflicts</h2>
      <p>
        Record <kbd>{formatForDisplay('G')}</kbd> alone, or
        <kbd>{formatForDisplay(['G', 'I'])}</kbd>, to conflict with the list
        above. Then record <kbd>{formatForDisplay(['G', 'H'])}</kbd>.
      </p>
      <div class="buttons">
        <button
          type="button"
          onclick={() => {
            conflictChecked.startRecording()
            conflictsStatus = 'Recording'
          }}
        >
          Record
        </button>
      </div>
      {#if conflictChecked.steps.length > 0}
        <p>Steps: <kbd>{formatForDisplay(conflictChecked.steps)}</kbd></p>
      {/if}
      <p role="status" class="status">{conflictsStatus}</p>
    </section>
  </main>
</div>
