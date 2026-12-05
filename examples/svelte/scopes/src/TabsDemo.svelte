<script lang="ts">
  import {
    HotkeysProvider,
    createHotkey,
    getFormatForDisplay,
  } from '@tanstack/svelte-hotkeys'
  import FolderPane from './FolderPane.svelte'
  import ScopeFrame from './ScopeFrame.svelte'

  // `enabled` turns a scope off without unmounting it.
  const formatForDisplay = getFormatForDisplay()
  let current = $state('Inbox')
  createHotkey('Alt+[Digit1]', () => (current = 'Inbox'))
  createHotkey('Alt+[Digit2]', () => (current = 'Archive'))
  createHotkey('Alt+[Digit3]', () => (current = 'Spam'))
</script>

<section class="demo-section">
  <h2>Enabled scopes</h2>
  <p>
    All three folders stay mounted and register <kbd
      >{formatForDisplay('Alt+N')}</kbd
    >. Only the selected folder's provider is <code>enabled</code>, so the key
    adds to that one. Switch with <kbd>{formatForDisplay('Alt+1')}</kbd>,
    <kbd>{formatForDisplay('Alt+2')}</kbd>, and
    <kbd>{formatForDisplay('Alt+3')}</kbd>.
  </p>
  <div class="folders">
    <HotkeysProvider scope="inbox" enabled={current === 'Inbox'}>
      <ScopeFrame scope="inbox" enabled={current === 'Inbox'}>
        <FolderPane
          name="Inbox"
          current={current === 'Inbox'}
          onSelect={() => (current = 'Inbox')}
        />
      </ScopeFrame>
    </HotkeysProvider>
    <HotkeysProvider scope="archive" enabled={current === 'Archive'}>
      <ScopeFrame scope="archive" enabled={current === 'Archive'}>
        <FolderPane
          name="Archive"
          current={current === 'Archive'}
          onSelect={() => (current = 'Archive')}
        />
      </ScopeFrame>
    </HotkeysProvider>
    <HotkeysProvider scope="spam" enabled={current === 'Spam'}>
      <ScopeFrame scope="spam" enabled={current === 'Spam'}>
        <FolderPane
          name="Spam"
          current={current === 'Spam'}
          onSelect={() => (current = 'Spam')}
        />
      </ScopeFrame>
    </HotkeysProvider>
  </div>
</section>
