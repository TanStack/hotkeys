<script lang="ts">
  import {
    HotkeysProvider,
    createHotkey,
    getFormatForDisplay,
  } from '@tanstack/svelte-hotkeys'
  import Folder from './Folder.svelte'

  // In the `mail` scope. Each folder nests its own scope inside it.
  const formatForDisplay = getFormatForDisplay()
  let current = $state('Inbox')
  let items = $state({ Inbox: 0, Archive: 0, Spam: 0 })
  createHotkey('Alt+[KeyI]', () => (current = 'Inbox'))
  createHotkey('Alt+[KeyA]', () => (current = 'Archive'))
  createHotkey('Alt+[KeyS]', () => (current = 'Spam'))
</script>

<section class="demo-section">
  <h2>Enabled scopes</h2>
  <p>
    All three folders stay mounted and register <kbd>
      {formatForDisplay('Alt+[KeyN]')}
    </kbd>. Only the selected folder's provider is <code>enabled</code>, so the
    key adds to that one. Select with
    <kbd>{formatForDisplay('Alt+[KeyI]')}</kbd>,
    <kbd>{formatForDisplay('Alt+[KeyA]')}</kbd>, and
    <kbd>{formatForDisplay('Alt+[KeyS]')}</kbd>.
  </p>
  <div class="folders">
    <!-- With `enabled={false}`, the scope stays mounted but inactive, so its
         hotkeys don't fire. Unmounting would lose the folder's state. -->
    <HotkeysProvider scope="inbox" enabled={current === 'Inbox'}>
      <Folder
        name="Inbox"
        count={items.Inbox}
        selected={current === 'Inbox'}
        onSelect={() => (current = 'Inbox')}
        onAdd={() => items.Inbox++}
      />
    </HotkeysProvider>
    <HotkeysProvider scope="archive" enabled={current === 'Archive'}>
      <Folder
        name="Archive"
        count={items.Archive}
        selected={current === 'Archive'}
        onSelect={() => (current = 'Archive')}
        onAdd={() => items.Archive++}
      />
    </HotkeysProvider>
    <HotkeysProvider scope="spam" enabled={current === 'Spam'}>
      <Folder
        name="Spam"
        count={items.Spam}
        selected={current === 'Spam'}
        onSelect={() => (current = 'Spam')}
        onAdd={() => items.Spam++}
      />
    </HotkeysProvider>
  </div>
  <p role="status">
    Selected: {current}. Items: Inbox {items.Inbox}, Archive {items.Archive},
    Spam {items.Spam}
  </p>
</section>
