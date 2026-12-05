<script lang="ts">
  import {
    createHotkey,
    createHotkeyAttachment,
    getFormatForDisplay,
  } from '@tanstack/svelte-hotkeys'

  const formatForDisplay = getFormatForDisplay()

  // Chords as strings and objects
  let lastBasic = $state('none')

  // `hotkey` is the chord as registered, with `Mod` kept. `parsedChord` has
  // `Mod` resolved for this platform: Meta on macOS, Control elsewhere.
  // Mod+S would open the browser's Save dialog. A matched hotkey calls
  // `preventDefault` by default, so the dialog stays closed.
  // `meta` doesn't change matching. The devtools and cheat sheets read it.
  createHotkey(
    'Mod+S',
    (_event, { hotkey, parsedChord }) =>
      (lastBasic = `${hotkey} (modifiers: ${parsedChord.modifiers.join('+') || 'none'})`),
    { meta: { name: 'Save', description: 'Save the document' } },
  )

  // Function keys, arrow keys, and named keys use their `event.key` names.
  // To match a key by position instead, write its code: 'Mod+[KeyS]'.
  createHotkey(
    'F2',
    (_event, { hotkey, parsedChord }) =>
      (lastBasic = `${hotkey} (modifiers: ${parsedChord.modifiers.join('+') || 'none'})`),
  )
  createHotkey(
    'Alt+ArrowUp',
    (_event, { hotkey, parsedChord }) =>
      (lastBasic = `${hotkey} (modifiers: ${parsedChord.modifiers.join('+') || 'none'})`),
  )
  createHotkey(
    'Escape',
    (_event, { hotkey, parsedChord }) =>
      (lastBasic = `${hotkey} (modifiers: ${parsedChord.modifiers.join('+') || 'none'})`),
  )

  // The same chord as an object, for chords built from data such as
  // modifier checkboxes. `hotkey` reports it as the string 'Mod+Shift+S'.
  createHotkey(
    { key: 'S', mod: true, shift: true },
    (_event, { hotkey, parsedChord }) =>
      (lastBasic = `${hotkey} (modifiers: ${parsedChord.modifiers.join('+') || 'none'})`),
  )

  // Fire once while held
  let resetCount = $state(0)

  // Chords only. Without `requireReset`, holding Mod+K fires again on every
  // key repeat. With it, Mod+K fires once until you release a key.
  createHotkey('Mod+K', () => resetCount++, { requireReset: true })

  // Fire on key release
  let previewShown = $state(false)

  // Hold Mod+P to show the preview. The keydown hotkey shows it, and the
  // keyup hotkey hides it when you release P or Mod. The two don't conflict
  // because their `eventType` differs. A keyup hotkey still calls
  // `preventDefault` on the keydown, so the print dialog doesn't open.
  createHotkey('Mod+P', () => (previewShown = true))
  createHotkey('Mod+P', () => (previewShown = false), { eventType: 'keyup' })

  // Turn hotkeys on and off
  let stateEnabled = $state(true)
  let enabledCounts = $state({ e: 0, g: 0 })
  let getterCheckbox: HTMLInputElement | undefined

  // Options passed as a function are reactive: the hotkey updates when
  // `stateEnabled` changes. A plain object is read once. A disabled hotkey
  // stays registered and visible in the devtools. It doesn't call
  // `preventDefault`, so the browser handles Mod+E.
  createHotkey(
    'Mod+E',
    () => enabledCounts.e++,
    () => ({
      enabled: stateEnabled,
    }),
  )

  // An `enabled` function is read on each key press, for state that lives
  // outside Svelte. This one reads a checkbox that isn't bound to state, so
  // toggling it re-runs nothing. Keep the function cheap: it runs on every
  // key press.
  createHotkey('Mod+G', () => enabledCounts.g++, {
    enabled: () => getterCheckbox?.checked ?? false,
  })

  // Listen on one element
  let targetCounts = $state({ panel: 0, drawer: 0 })
  let drawerOpen = $state(false)

  // To listen on an element, create an attachment and `{@attach}` it. An
  // element only gets key events while it or something inside it has focus,
  // so the panel has `tabindex="0"`. Enter does nothing elsewhere.
  const panelEnter = createHotkeyAttachment('Enter', () => targetCounts.panel++)

  // The drawer mounts later. The attachment registers its hotkey when the
  // drawer mounts and unregisters it when the drawer unmounts. Each element
  // gets its own Enter, so these two don't conflict.
  const drawerEnter = createHotkeyAttachment(
    'Enter',
    () => targetCounts.drawer++,
  )

  // Typing in text fields
  let lastInputs = $state('none')

  // The default `ignoreInputs: 'auto'` decides from the hotkey. A key that
  // types or edits text, such as N, Shift+N, Alt+N, or an arrow key, is
  // skipped while a text field has focus, so N types into the field.
  createHotkey('N', (_event, { hotkey }) => (lastInputs = hotkey))

  // With 'auto', Control and Meta chords, Escape, and function keys fire in
  // text fields too, because they type nothing.
  createHotkey('Mod+Enter', (_event, { hotkey }) => (lastInputs = hotkey))

  // `true` skips text fields for every hotkey. Mod+A then selects the field's
  // text, and selects nothing on the rest of the page.
  createHotkey('Mod+A', (_event, { hotkey }) => (lastInputs = hotkey), {
    ignoreInputs: true,
  })

  // `false` fires in text fields too. 'auto' would skip Shift+Enter there.
  createHotkey('Shift+Enter', (_event, { hotkey }) => (lastInputs = hotkey), {
    ignoreInputs: false,
  })

  // The browser's default action
  let lastPrevent = $state('none')

  // These hotkeys listen on the text field. A hotkey attached to a field
  // always gets its keys, whatever `ignoreInputs` says. By default a matched
  // hotkey calls `preventDefault`, so 1 doesn't type.
  const preventOne = createHotkeyAttachment(
    '1',
    (_event, { hotkey }) => (lastPrevent = hotkey),
  )

  // `false` lets the browser act too, so 2 fires the hotkey and types.
  const allowTwo = createHotkeyAttachment(
    '2',
    (_event, { hotkey }) => (lastPrevent = hotkey),
    { preventDefault: false },
  )

  // A disabled hotkey normally leaves the key to the browser. `'always'`
  // keeps calling `preventDefault` while the hotkey is disabled, so 3 doesn't
  // type and the callback doesn't run.
  const alwaysPreventThree = createHotkeyAttachment(
    '3',
    (_event, { hotkey }) => (lastPrevent = hotkey),
    { enabled: false, preventDefault: 'always' },
  )

  // Stop outer hotkeys
  let stopPanel = $state(true)
  let stopCounts = $state({ panel: 0, page: 0 })

  // With focus inside the panel, its hotkey runs before the page's hotkey
  // for the same key. `stopPropagation: true`, the default, stops the event
  // there, so the page's Mod+D doesn't fire. With `false`, both fire.
  const panelStop = createHotkeyAttachment(
    'Mod+D',
    () => stopCounts.panel++,
    () => ({ stopPropagation: stopPanel }),
  )
  createHotkey('Mod+D', () => stopCounts.page++)

  // Run before a widget's own handler
  let captureCounts = $state({ bubble: 0, capture: 0 })

  // Hotkeys listen in the bubble phase, after the focused element's own
  // handlers. The widget below calls `stopPropagation` on every key, so
  // Mod+ArrowUp never reaches the page while the widget has focus.
  createHotkey('Mod+ArrowUp', () => captureCounts.bubble++)

  // `capture: true` runs the hotkey on the way down, before the widget's
  // handler. With the default `stopPropagation: true`, the widget then
  // doesn't see Mod+ArrowDown at all.
  createHotkey('Mod+ArrowDown', () => captureCounts.capture++, {
    capture: true,
  })

  // Keys another listener already handled
  let handledCounts = $state({ b: 0, i: 0 })

  // The editor below calls `preventDefault` on its Control and Meta chords,
  // as rich text editors do for Mod+B. With `ignoreDefaultPrevented: true`,
  // the hotkey skips a key press that another listener already prevented.
  createHotkey('Mod+B', () => handledCounts.b++, {
    ignoreDefaultPrevented: true,
  })

  // By default a hotkey fires even when the key was already prevented.
  createHotkey('Mod+I', () => handledCounts.i++)

  // Duplicate hotkeys
  let duplicateCounts = $state({ y: 0, u: 0 })

  // Two registrations of the same hotkey on the same target both run.
  // `conflictBehavior` is checked when the second one registers, so set it
  // on each registration that may register second. 'allow' registers both
  // silently.
  createHotkey('Mod+Y', () => duplicateCounts.y++, {
    conflictBehavior: 'allow',
  })
  createHotkey('Mod+Y', () => duplicateCounts.y++, {
    conflictBehavior: 'allow',
  })

  // The default, 'warn', also registers both, and logs
  // "[hotkeys] 'Mod+U' is already registered" in development. This example
  // triggers that warning on purpose. 'error' throws when the second one
  // registers instead.
  createHotkey('Mod+U', () => duplicateCounts.u++)
  createHotkey('Mod+U', () => duplicateCounts.u++)
</script>

<div class="app">
  <header>
    <h1>createHotkey</h1>
    <p>
      createHotkey registers one hotkey while its component is mounted. Each
      section below shows one way to write a hotkey or one of its options.
    </p>
  </header>

  <main>
    <section class="demo-section">
      <h2>Chords as strings and objects</h2>
      <p>
        Press <kbd>{formatForDisplay('Mod+S')}</kbd>,
        <kbd>{formatForDisplay('F2')}</kbd>,
        <kbd>{formatForDisplay('Alt+ArrowUp')}</kbd>,
        <kbd>{formatForDisplay('Escape')}</kbd>, or
        <kbd>{formatForDisplay('Mod+Shift+S')}</kbd>. The last one is written as
        an object.
      </p>
      <p role="status" class="info-box">Last fired: {lastBasic}</p>
      <p class="hint">
        For a hotkey per platform or more than one hotkey per action, see the
        create-hotkey-alternates example. For sequences such as G then H, see
        create-hotkey-sequences.
      </p>
    </section>

    <section class="demo-section">
      <h2>Fire once while held</h2>
      <p>
        Hold <kbd>{formatForDisplay('Mod+K')}</kbd>. The count goes up once per
        press, not on every key repeat.
      </p>
      <p role="status" class="info-box">Mod+K: {resetCount}</p>
    </section>

    <section class="demo-section">
      <h2>Fire on key release</h2>
      <p>
        Hold <kbd>{formatForDisplay('Mod+P')}</kbd> to show the preview. Release it
        to hide the preview.
      </p>
      <p role="status" class="info-box">
        {previewShown ? 'Preview shown' : 'Preview hidden'}
      </p>
    </section>

    <section class="demo-section">
      <h2>Turn hotkeys on and off</h2>
      <p>
        <kbd>{formatForDisplay('Mod+E')}</kbd> reads <code>enabled</code> from
        Svelte state. <kbd>{formatForDisplay('Mod+G')}</kbd> reads it from a function
        on each key press.
      </p>
      <label class="control">
        <input type="checkbox" bind:checked={stateEnabled} />
        Enable Mod+E
      </label>
      <label class="control">
        <input type="checkbox" bind:this={getterCheckbox} checked />
        Enable Mod+G
      </label>
      <p role="status" class="info-box">
        Mod+E: {enabledCounts.e}, Mod+G: {enabledCounts.g}
      </p>
    </section>

    <section class="demo-section">
      <h2>Listen on one element</h2>
      <p>
        Click the panel or the drawer, then press
        <kbd>{formatForDisplay('Enter')}</kbd>. Each has its own hotkey.
      </p>
      <div class="target-grid">
        <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
        <div tabindex="0" class="target-area" {@attach panelEnter}>Panel</div>
        <div>
          <button
            aria-expanded={drawerOpen}
            onclick={() => (drawerOpen = !drawerOpen)}
          >
            Toggle drawer
          </button>
          {#if drawerOpen}
            <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
            <div tabindex="0" class="target-area" {@attach drawerEnter}>
              Drawer
            </div>
          {/if}
        </div>
      </div>
      <p role="status" class="info-box">
        Panel: {targetCounts.panel}, drawer: {targetCounts.drawer}
      </p>
    </section>

    <section class="demo-section">
      <h2>Typing in text fields</h2>
      <p>
        Press <kbd>{formatForDisplay('N')}</kbd>,
        <kbd>{formatForDisplay('Mod+Enter')}</kbd>,
        <kbd>{formatForDisplay('Mod+A')}</kbd>, and
        <kbd>{formatForDisplay('Shift+Enter')}</kbd> on the page, then in the text
        field. In the field, N types and Mod+A selects the text.
      </p>
      <label class="control">
        Text field <input type="text" />
      </label>
      <p role="status" class="info-box">Last fired: {lastInputs}</p>
    </section>

    <section class="demo-section">
      <h2>The browser's default action</h2>
      <p>
        Type 1, 2, and 3 in the field. Only 2 types, because the hotkeys for 1
        and 3 call <code>preventDefault</code>. The hotkey for 3 is disabled, so
        it doesn't fire.
      </p>
      <label class="control">
        Digits <input
          type="text"
          {@attach preventOne}
          {@attach allowTwo}
          {@attach alwaysPreventThree}
        />
      </label>
      <p role="status" class="info-box">Last fired: {lastPrevent}</p>
    </section>

    <section class="demo-section">
      <h2>Stop outer hotkeys</h2>
      <p>
        The panel and the page each have a
        <kbd>{formatForDisplay('Mod+D')}</kbd> hotkey. Click the panel and press it,
        then turn off stopping and press it again.
      </p>
      <label class="control">
        <input type="checkbox" bind:checked={stopPanel} />
        Stop propagation in the panel
      </label>
      <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
      <div tabindex="0" class="target-area" {@attach panelStop}>Panel</div>
      <p role="status" class="info-box">
        Panel: {stopCounts.panel}, page: {stopCounts.page}
      </p>
    </section>

    <section class="demo-section">
      <h2>Run before a widget's own handler</h2>
      <p>
        Click the widget, which stops every key from reaching the page. Then
        press <kbd>{formatForDisplay('Mod+ArrowUp')}</kbd> and
        <kbd>{formatForDisplay('Mod+ArrowDown')}</kbd>. Only the capture hotkey
        fires.
      </p>
      <!-- Stands in for a component that handles keys itself. -->
      <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_static_element_interactions -->
      <div
        tabindex="0"
        class="target-area"
        onkeydown={(event) => event.stopPropagation()}
      >
        Widget
      </div>
      <p role="status" class="info-box">
        Bubble: {captureCounts.bubble}, capture: {captureCounts.capture}
      </p>
    </section>

    <section class="demo-section">
      <h2>Keys another listener already handled</h2>
      <p>
        Click the editor and press <kbd>{formatForDisplay('Mod+B')}</kbd>
        and <kbd>{formatForDisplay('Mod+I')}</kbd>. The editor prevents both, so
        only Mod+I fires. Outside the editor, both fire.
      </p>
      <!-- Stands in for a rich text editor that handles its own chords. -->
      <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_static_element_interactions -->
      <div
        tabindex="0"
        class="target-area"
        onkeydown={(event) => {
          if (event.ctrlKey || event.metaKey) event.preventDefault()
        }}
      >
        Editor
      </div>
      <p role="status" class="info-box">
        Mod+B: {handledCounts.b}, Mod+I: {handledCounts.i}
      </p>
    </section>

    <section class="demo-section">
      <h2>Duplicate hotkeys</h2>
      <p>
        <kbd>{formatForDisplay('Mod+Y')}</kbd> and
        <kbd>{formatForDisplay('Mod+U')}</kbd> are each registered twice, so one
        press runs two callbacks. Mod+U uses the default
        <code>conflictBehavior</code>, so the console shows a warning for it in
        development.
      </p>
      <p role="status" class="info-box">
        Mod+Y: {duplicateCounts.y}, Mod+U: {duplicateCounts.u}
      </p>
    </section>
  </main>
</div>
