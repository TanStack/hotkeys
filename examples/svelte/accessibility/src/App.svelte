<script lang="ts">
  import { TanStackDevtools } from '@tanstack/svelte-devtools'
  import {
    createHotkey,
    createHotkeyAttachment,
    getFormatForAria,
    getFormatForDisplay,
    getHotkeyHint,
    getHotkeyHintMode,
    getSuspendCharacterKeys,
  } from '@tanstack/svelte-hotkeys'
  import { hotkeysDevtoolsPlugin } from '@tanstack/svelte-hotkeys-devtools'

  // `formatForAria` gives `Meta+S` on macOS and `Control+S` elsewhere. It
  // returns undefined for a sequence, or a hotkey that can't fire right now,
  // so Svelte leaves the attribute off.
  const formatForAria = getFormatForAria()
  const formatForDisplay = getFormatForDisplay()

  let lastAction = $state('none')

  // Mod+S would open the browser's Save dialog. A matched hotkey calls
  // `preventDefault` by default.
  createHotkey('Mod+S', () => (lastAction = 'Save'))
  createHotkey(['G', 'I'], () => (lastAction = 'Go to inbox'))

  // While character keys are suspended, document-level shortcuts made only of
  // keys that type a character, such as `L` or `['G', 'I']`, stop firing across
  // the whole app. Shortcuts with Control, Alt, or Meta, keys that type
  // nothing, such as Escape, and hotkeys on an element keep working. To save
  // the setting, pass `suspendCharacterKeys` and `onSuspendCharacterKeysChange`
  // to `<HotkeysProvider>`.
  const suspended = getSuspendCharacterKeys()
  let likes = $state(0)
  let bookmarks = $state(0)

  // L types a character, so it stops while character keys are suspended.
  createHotkey('L', () => likes++)
  // Alt keeps this one working. The physical code `[KeyB]` matches the key,
  // because Alt+B types a character such as ∫ on macOS.
  createHotkey('Alt+[KeyB]', () => bookmarks++)

  let selected = $state(1)

  // Attached to the list below, J and K fire only while focus is inside it,
  // which WCAG 2.1.4 allows for single-key shortcuts. They keep working while
  // single-key shortcuts are off. A plain `createHotkey` would fire them
  // anywhere on the page.
  const nextMessage = createHotkeyAttachment(
    'J',
    () => (selected = Math.min(selected + 1, 3)),
  )
  const previousMessage = createHotkeyAttachment(
    'K',
    () => (selected = Math.max(selected - 1, 1)),
  )

  let archived = $state(0)
  let opened = $state(0)

  // The physical codes `[KeyA]` and `[KeyR]` match the keys, because Alt+A and
  // Alt+R type other characters on macOS.
  createHotkey('Alt+[KeyA]', () => archived++)
  createHotkey(
    'Alt+[KeyR]',
    () => archived--,
    () => ({ enabled: archived > 0 }),
  )
  createHotkey(['G', 'A'], () => opened++)
  // `visible` is true while the user holds Alt, the modifier of an active
  // Alt+A hotkey. A hint only reports state and registers nothing.
  const archiveHint = getHotkeyHint('Alt+[KeyA]')
  const restoreHint = getHotkeyHint('Alt+[KeyR]')
  // Visible once the user presses G and pauses, until the sequence times out.
  const openHint = getHotkeyHint(['G', 'A'])
  // Applies to every hint in the app. To save the setting, pass
  // `hotkeyHintMode` and `onHotkeyHintModeChange` to `<HotkeysProvider>`.
  const hintMode = getHotkeyHintMode()

  let previousPage = $state(0)

  // A bracket shows the mirroring. The physical code `[BracketLeft]` matches
  // the key, because Alt+[ types a quote mark on macOS.
  createHotkey('Alt+[BracketLeft]', () => previousPage++)

  let dialog = $state<HTMLDialogElement>()
  let dialogOpen = $state(false)
  let escapes = $state(0)

  // A page-level Escape hotkey. While focus is inside an open modal
  // `<dialog>`, the library skips it, so Escape closes the dialog and this
  // callback doesn't run. Escape types no character, so it keeps working
  // while single-key shortcuts are off.
  createHotkey('Escape', () => escapes++)

  const devtoolsPlugins = [hotkeysDevtoolsPlugin()]
</script>

<div class="app">
  <header>
    <h1>Accessibility</h1>
    <p>
      Announce shortcuts to screen readers, let users turn off single-key
      shortcuts, and leave Escape to an open dialog.
    </p>
  </header>

  <main>
    <section class="demo-section">
      <h2>Announce shortcuts to screen readers</h2>
      <p>
        A screen reader reads a button's shortcut from its
        <code>aria-keyshortcuts</code> attribute, not from the visible label. ARIA
        has no syntax for sequences, so a sequence gets no attribute.
      </p>
      <div class="hotkey-list">
        <div class="hotkey-row">
          <!-- Render the visible label from the same hotkey. -->
          <button
            onclick={() => (lastAction = 'Save')}
            aria-keyshortcuts={formatForAria('Mod+S')}
          >
            Save <kbd>{formatForDisplay('Mod+S')}</kbd>
          </button>
          <code>aria-keyshortcuts: {formatForAria('Mod+S') ?? 'none'}</code>
        </div>
        <div class="hotkey-row">
          <!-- No attribute for a sequence. List sequences in visible text
               instead. -->
          <button
            onclick={() => (lastAction = 'Go to inbox')}
            aria-keyshortcuts={formatForAria(['G', 'I'])}
          >
            Go to inbox <kbd>{formatForDisplay(['G', 'I'])}</kbd>
          </button>
          <code>aria-keyshortcuts: {formatForAria(['G', 'I']) ?? 'none'}</code>
        </div>
      </div>
      <p role="status">Last action: {lastAction}</p>
    </section>

    <section class="demo-section">
      <h2>Turn off character key shortcuts</h2>
      <p>
        Speech input and accidental key presses can fire single-key shortcuts.
        WCAG 2.1.4 asks for a way to turn them off. Clear the checkbox, then
        press both shortcuts.
      </p>
      <label>
        <input
          type="checkbox"
          checked={!suspended.value}
          onchange={(e) => (suspended.value = !e.currentTarget.checked)}
        />
        Single-key shortcuts
      </label>
      <div class="hotkey-list">
        <div class="hotkey-row">
          <!-- The ARIA formatter returns undefined while L can't fire, so the
               attribute goes away while character keys are suspended. -->
          <button
            onclick={() => likes++}
            aria-keyshortcuts={formatForAria('L')}
          >
            Like <kbd>{formatForDisplay('L')}</kbd>
          </button>
          <code>aria-keyshortcuts: {formatForAria('L') ?? 'none'}</code>
        </div>
        <div class="hotkey-row">
          <button
            onclick={() => bookmarks++}
            aria-keyshortcuts={formatForAria('Alt+[KeyB]')}
          >
            Bookmark <kbd>{formatForDisplay('Alt+[KeyB]')}</kbd>
          </button>
          <code>
            aria-keyshortcuts: {formatForAria('Alt+[KeyB]') ?? 'none'}
          </code>
        </div>
      </div>
      <p role="status">
        {`Character keys ${suspended.value ? 'off' : 'on'}. Likes: ${likes}. Bookmarks: ${bookmarks}`}
      </p>
    </section>

    <section class="demo-section">
      <h2>Scope character keys to an element</h2>
      <p>
        Focus the list, then press <kbd>{formatForDisplay('J')}</kbd> and
        <kbd>{formatForDisplay('K')}</kbd> to move the selection.
      </p>
      <!-- An element only receives key events while it or a descendant has
           focus, so the list needs tabindex. -->
      <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
      <ul
        tabindex="0"
        aria-label="Messages"
        class="list"
        {@attach nextMessage}
        {@attach previousMessage}
      >
        <li class={selected === 1 ? 'selected' : undefined}>Message 1</li>
        <li class={selected === 2 ? 'selected' : undefined}>Message 2</li>
        <li class={selected === 3 ? 'selected' : undefined}>Message 3</li>
      </ul>
      <p role="status">Selected: Message {selected}</p>
    </section>

    <section class="demo-section">
      <h2>Show hints when they help</h2>
      <p>
        Hold <kbd>{formatForDisplay('Alt')}</kbd>, or press
        <kbd>{formatForDisplay('G')}</kbd> and pause, to show the shortcuts on
        the buttons. The <code>aria-keyshortcuts</code> attribute doesn't change with
        the hint.
      </p>
      <label>
        Show hints
        <select bind:value={hintMode.value}>
          <option value="off">Never</option>
          <option value="matching">While I use a shortcut</option>
          <option value="active">Always, for shortcuts that work now</option>
          <option value="all">Always, for every shortcut</option>
        </select>
      </label>
      <div class="button-row">
        <button
          onclick={() => archived++}
          aria-keyshortcuts={formatForAria('Alt+[KeyA]')}
        >
          Archive {#if archiveHint.visible}<kbd>
              {formatForDisplay('Alt+[KeyA]')}
            </kbd>{/if}
        </button>
        <button
          disabled={archived === 0}
          onclick={() => archived--}
          aria-keyshortcuts={formatForAria('Alt+[KeyR]')}
        >
          Restore {#if restoreHint.visible}<kbd>
              {formatForDisplay('Alt+[KeyR]')}
            </kbd>{/if}
        </button>
        <button onclick={() => opened++}>
          Open archive {#if openHint.visible}<kbd>
              {formatForDisplay(['G', 'A'])}
            </kbd>{/if}
        </button>
      </div>
      <p role="status">Archived: {archived}. Opened: {opened}</p>
    </section>

    <section class="demo-section">
      <h2>Keep labels in order on right-to-left pages</h2>
      <p>
        Each row shows "Previous page" in Hebrew with the shortcut <kbd>
          {formatForDisplay('Alt+[BracketLeft]')}
        </kbd>. Without a fix, the browser reverses the label and mirrors the
        bracket.
      </p>
      <div class="hotkey-list">
        <div class="hotkey-row">
          <span class="caption">kbd without dir</span>
          <span dir="rtl" lang="he">
            הדף הקודם <kbd>{formatForDisplay('Alt+[BracketLeft]')}</kbd>
          </span>
        </div>
        <div class="hotkey-row">
          <!-- dir="ltr" keeps the label in order where it has its own element. -->
          <span class="caption">kbd with dir="ltr"</span>
          <span dir="rtl" lang="he">
            הדף הקודם <kbd dir="ltr">
              {formatForDisplay('Alt+[BracketLeft]')}
            </kbd>
          </span>
        </div>
        <div class="hotkey-row">
          <span class="caption">String without isolate</span>
          <span dir="rtl" lang="he">
            {`הדף הקודם ${formatForDisplay('Alt+[BracketLeft]')}`}
          </span>
        </div>
        <div class="hotkey-row">
          <!-- A string, such as a placeholder or a translated message, can't
               hold a dir attribute. `isolate: true` wraps the label in the
               invisible characters U+2066 and U+2069, so the text around it
               can't reorder it. -->
          <span class="caption">String with isolate</span>
          <span dir="rtl" lang="he">
            {`הדף הקודם ${formatForDisplay('Alt+[BracketLeft]', { isolate: true })}`}
          </span>
        </div>
      </div>
      <p role="status">Previous page: {previousPage}</p>
    </section>

    <section class="demo-section">
      <h2>Let an open dialog handle Escape</h2>
      <p>
        Press Escape on the page, then open the dialog and press Escape again.
        The dialog closes and the page hotkey stays quiet.
      </p>
      <button
        onclick={() => {
          dialog?.showModal()
          dialogOpen = true
        }}
      >
        Open dialog
      </button>
      <!-- The browser closes a modal dialog on Escape and fires `close`. -->
      <dialog
        bind:this={dialog}
        aria-labelledby="dialog-title"
        onclose={() => (dialogOpen = false)}
      >
        <h3 id="dialog-title">Dialog</h3>
        <p>Press Escape to close this dialog.</p>
        <button onclick={() => dialog?.close()}>Close</button>
      </dialog>
      <p role="status">
        Dialog {dialogOpen ? 'open' : 'closed'}. Page Escape: {escapes}
      </p>
    </section>
  </main>
</div>

{#if import.meta.env.DEV}
  <TanStackDevtools plugins={devtoolsPlugins} />
{/if}
