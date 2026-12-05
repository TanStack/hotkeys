<script lang="ts">
  import {
    HotkeysProvider,
    createHotkey,
    getFormatForDisplay,
  } from '@tanstack/svelte-hotkeys'
  import CommentBox from './CommentBox.svelte'
  import ScopeFrame from './ScopeFrame.svelte'
  import { getActivity } from './activity.svelte'

  const formatForDisplay = getFormatForDisplay()
  const activity = getActivity()
  let showComments = $state(true)
  createHotkey('Mod+S', () => activity.log('document', 'Document saved'))
</script>

<section class="demo-section">
  <h2>Nested scopes</h2>
  <p>
    The document and its comment box both register <kbd
      >{formatForDisplay('Mod+S')}</kbd
    >. The comment box is nested, so it wins while it is mounted. Hide it and
    the document handles the key again.
  </p>
  <label>
    <input type="checkbox" bind:checked={showComments} />
    Show comment box
  </label>
  {#if showComments}
    <HotkeysProvider scope="comments">
      <ScopeFrame scope="comments">
        <CommentBox />
      </ScopeFrame>
    </HotkeysProvider>
  {/if}
</section>
