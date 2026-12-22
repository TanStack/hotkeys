<script lang="ts">
  import {
    HotkeysProvider,
    createHotkey,
    getFormatForDisplay,
  } from '@tanstack/svelte-hotkeys'
  import CommentBox from './CommentBox.svelte'

  // In the `document` scope. The comment box nests `comments` inside it.
  const formatForDisplay = getFormatForDisplay()
  let saves = $state(0)
  let posts = $state(0)
  let showComments = $state(true)
  // Mod+S would open the browser's Save dialog. A matched hotkey calls
  // `preventDefault` by default.
  createHotkey('Mod+S', () => saves++)
</script>

<section class="demo-section">
  <h2>Nested scopes</h2>
  <p>
    The document and its comment box both register <kbd>
      {formatForDisplay('Mod+S')}
    </kbd>. The <code>comments</code> scope is nested in <code>document</code>,
    so it wins while it's mounted. Hide the comment box and the document saves
    again.
  </p>
  <label>
    <input type="checkbox" bind:checked={showComments} />
    Show comment box
  </label>
  {#if showComments}
    <HotkeysProvider scope="comments">
      <CommentBox onPost={() => posts++} />
    </HotkeysProvider>
  {/if}
  <p role="status">Document saves: {saves}. Comments posted: {posts}.</p>
</section>
