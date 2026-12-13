<script setup lang="ts">
import { TanStackDevtools } from '@tanstack/vue-devtools'
import {
  useFormatForAria,
  useFormatForDisplay,
  useHotkey,
  useHotkeyHint,
  useHotkeyHintMode,
  useSuspendCharacterKeys,
} from '@tanstack/vue-hotkeys'
import { HotkeysDevtoolsPanel } from '@tanstack/vue-hotkeys-devtools'
import { ref } from 'vue'

const plugins = [{ name: 'TanStack Hotkeys', component: HotkeysDevtoolsPanel }]

// Returns undefined while a hotkey can't fire, so Vue leaves the
// `aria-keyshortcuts` attribute off.
const formatForAria = useFormatForAria()
const formatForDisplay = useFormatForDisplay()

// Announce shortcuts to screen readers.
const lastAction = ref('none')
// Mod+S would open the browser's Save dialog. A matched hotkey calls
// `preventDefault` by default.
useHotkey('Mod+S', () => (lastAction.value = 'Save'))
useHotkey(['G', 'I'], () => (lastAction.value = 'Go to inbox'))

// Turn off character key shortcuts. While character keys are suspended,
// document-level shortcuts made only of keys that type a character, such as `L`
// or `['G', 'I']`, stop firing across the whole app. Shortcuts with Control,
// Alt, or Meta, keys that type nothing, such as Escape, and hotkeys with an
// element `target` keep working. To save the setting, pass
// `suspend-character-keys` and `@suspend-character-keys-change` to
// `<HotkeysProvider>`.
const suspended = useSuspendCharacterKeys()
const likes = ref(0)
const bookmarks = ref(0)
// L types a character, so it stops while character keys are suspended.
useHotkey('L', () => likes.value++)
// Alt keeps this one working. The physical code `[KeyB]` matches the key,
// because Alt+B types a character such as ∫ on macOS.
useHotkey('Alt+[KeyB]', () => bookmarks.value++)

// Scope character keys to an element.
const list = ref<HTMLUListElement | null>(null)
const selected = ref(1)
// With an element `target`, J and K fire only while focus is inside the
// list, which WCAG 2.1.4 allows for single-key shortcuts. They keep working
// while single-key shortcuts are off. Without `target`, they would fire
// anywhere on the page.
useHotkey('J', () => (selected.value = Math.min(selected.value + 1, 3)), {
  target: list,
})
useHotkey('K', () => (selected.value = Math.max(selected.value - 1, 1)), {
  target: list,
})

// Show hints when they help.
const archived = ref(0)
const opened = ref(0)
// The physical codes `[KeyA]` and `[KeyR]` match the keys, because Alt+A and
// Alt+R type other characters on macOS.
useHotkey('Alt+[KeyA]', () => archived.value++)
useHotkey('Alt+[KeyR]', () => archived.value--, {
  enabled: () => archived.value > 0,
})
useHotkey(['G', 'A'], () => opened.value++)
// True while the user holds Alt, the modifier of an active Alt+A hotkey. A
// hint only reports state and registers nothing.
const showArchiveHint = useHotkeyHint('Alt+[KeyA]')
const showRestoreHint = useHotkeyHint('Alt+[KeyR]')
// True once the user presses G and pauses, until the sequence times out.
const showOpenHint = useHotkeyHint(['G', 'A'])
// Applies to every hint in the app. To save the setting, pass
// `hotkey-hint-mode` and `@hotkey-hint-mode-change` to `<HotkeysProvider>`.
const hintMode = useHotkeyHintMode()

// Keep labels in order on right-to-left pages.
const previousPage = ref(0)
// A bracket shows the mirroring. The physical code `[BracketLeft]` matches
// the key, because Alt+[ types a quote mark on macOS.
useHotkey('Alt+[BracketLeft]', () => previousPage.value++)

// Let an open dialog handle Escape.
const dialog = ref<HTMLDialogElement | null>(null)
const dialogOpen = ref(false)
const escapes = ref(0)
// A page-level Escape hotkey. While focus is inside an open modal `<dialog>`,
// the library skips it, so Escape closes the dialog and this callback doesn't
// run. Escape types no character, so it keeps working while single-key
// shortcuts are off.
useHotkey('Escape', () => escapes.value++)
</script>

<template>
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
          <code>aria-keyshortcuts</code> attribute, not from the visible label.
          ARIA has no syntax for sequences, so a sequence gets no attribute.
        </p>
        <div class="hotkey-list">
          <div class="hotkey-row">
            <!-- formatForAria gives `Meta+S` on macOS and `Control+S`
                 elsewhere. Render the visible label from the same hotkey. -->
            <button
              :aria-keyshortcuts="formatForAria('Mod+S')"
              @click="lastAction = 'Save'"
            >
              Save <kbd>{{ formatForDisplay('Mod+S') }}</kbd>
            </button>
            <code
              >aria-keyshortcuts: {{ formatForAria('Mod+S') ?? 'none' }}</code
            >
          </div>
          <div class="hotkey-row">
            <!-- formatForAria returns undefined for a sequence, so Vue leaves
                 the attribute off. List sequences in visible text instead. -->
            <button
              :aria-keyshortcuts="formatForAria(['G', 'I'])"
              @click="lastAction = 'Go to inbox'"
            >
              Go to inbox <kbd>{{ formatForDisplay(['G', 'I']) }}</kbd>
            </button>
            <code
              >aria-keyshortcuts:
              {{ formatForAria(['G', 'I']) ?? 'none' }}</code
            >
          </div>
        </div>
        <p role="status">Last action: {{ lastAction }}</p>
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
            v-model="suspended"
            type="checkbox"
            :true-value="false"
            :false-value="true"
          />
          Single-key shortcuts
        </label>
        <div class="hotkey-list">
          <div class="hotkey-row">
            <!-- The ARIA formatter returns undefined while L can't fire, so
                 the attribute goes away while character keys are suspended. -->
            <button :aria-keyshortcuts="formatForAria('L')" @click="likes++">
              Like <kbd>{{ formatForDisplay('L') }}</kbd>
            </button>
            <code>aria-keyshortcuts: {{ formatForAria('L') ?? 'none' }}</code>
          </div>
          <div class="hotkey-row">
            <button
              :aria-keyshortcuts="formatForAria('Alt+[KeyB]')"
              @click="bookmarks++"
            >
              Bookmark <kbd>{{ formatForDisplay('Alt+[KeyB]') }}</kbd>
            </button>
            <code
              >aria-keyshortcuts:
              {{ formatForAria('Alt+[KeyB]') ?? 'none' }}</code
            >
          </div>
        </div>
        <p role="status">
          Character keys {{ suspended ? 'off' : 'on' }}. Likes: {{ likes }}.
          Bookmarks: {{ bookmarks }}
        </p>
      </section>

      <section class="demo-section">
        <h2>Scope character keys to an element</h2>
        <p>
          Focus the list, then press <kbd>{{ formatForDisplay('J') }}</kbd> and
          <kbd>{{ formatForDisplay('K') }}</kbd> to move the selection.
        </p>
        <!-- An element only receives key events while it or a descendant has
             focus, so the list needs tabindex. -->
        <ul ref="list" tabindex="0" aria-label="Messages" class="list">
          <li :class="{ selected: selected === 1 }">Message 1</li>
          <li :class="{ selected: selected === 2 }">Message 2</li>
          <li :class="{ selected: selected === 3 }">Message 3</li>
        </ul>
        <p role="status">Selected: Message {{ selected }}</p>
      </section>

      <section class="demo-section">
        <h2>Show hints when they help</h2>
        <p>
          Hold <kbd>{{ formatForDisplay('Alt') }}</kbd>, or press
          <kbd>{{ formatForDisplay('G') }}</kbd> and pause, to show the
          shortcuts on the buttons. The <code>aria-keyshortcuts</code> attribute
          doesn't change with the hint.
        </p>
        <label>
          Show hints
          <select v-model="hintMode">
            <option value="off">Never</option>
            <option value="matching">While I use a shortcut</option>
            <option value="active">Always, for shortcuts that work now</option>
            <option value="all">Always, for every shortcut</option>
          </select>
        </label>
        <div class="button-row">
          <button
            :aria-keyshortcuts="formatForAria('Alt+[KeyA]')"
            @click="archived++"
          >
            Archive
            <kbd v-if="showArchiveHint">{{
              formatForDisplay('Alt+[KeyA]')
            }}</kbd>
          </button>
          <button
            :disabled="archived === 0"
            :aria-keyshortcuts="formatForAria('Alt+[KeyR]')"
            @click="archived--"
          >
            Restore
            <kbd v-if="showRestoreHint">{{
              formatForDisplay('Alt+[KeyR]')
            }}</kbd>
          </button>
          <button @click="opened++">
            Open archive
            <kbd v-if="showOpenHint">{{ formatForDisplay(['G', 'A']) }}</kbd>
          </button>
        </div>
        <p role="status">Archived: {{ archived }}. Opened: {{ opened }}</p>
      </section>

      <section class="demo-section">
        <h2>Keep labels in order on right-to-left pages</h2>
        <p>
          Each row shows "Previous page" in Hebrew with the shortcut
          <kbd>{{ formatForDisplay('Alt+[BracketLeft]') }}</kbd>. Without a fix,
          the browser reverses the label and mirrors the bracket.
        </p>
        <div class="hotkey-list">
          <div class="hotkey-row">
            <span class="caption">kbd without dir</span>
            <span dir="rtl" lang="he"
              >הדף הקודם
              <kbd>{{ formatForDisplay('Alt+[BracketLeft]') }}</kbd></span
            >
          </div>
          <div class="hotkey-row">
            <!-- dir="ltr" keeps the label in order where it has its own
                 element. -->
            <span class="caption">kbd with dir="ltr"</span>
            <span dir="rtl" lang="he"
              >הדף הקודם
              <kbd dir="ltr">{{
                formatForDisplay('Alt+[BracketLeft]')
              }}</kbd></span
            >
          </div>
          <div class="hotkey-row">
            <span class="caption">String without isolate</span>
            <span dir="rtl" lang="he">{{
              `הדף הקודם ${formatForDisplay('Alt+[BracketLeft]')}`
            }}</span>
          </div>
          <div class="hotkey-row">
            <!-- A string, such as a placeholder or a translated message,
                 can't hold a dir attribute. `isolate: true` wraps the label in
                 the invisible characters U+2066 and U+2069, so the text around
                 it can't reorder it. -->
            <span class="caption">String with isolate</span>
            <span dir="rtl" lang="he">{{
              `הדף הקודם ${formatForDisplay('Alt+[BracketLeft]', { isolate: true })}`
            }}</span>
          </div>
        </div>
        <p role="status">Previous page: {{ previousPage }}</p>
      </section>

      <section class="demo-section">
        <h2>Let an open dialog handle Escape</h2>
        <p>
          Press Escape on the page, then open the dialog and press Escape again.
          The dialog closes and the page hotkey stays quiet.
        </p>
        <button
          @click="
            () => {
              dialog?.showModal()
              dialogOpen = true
            }
          "
        >
          Open dialog
        </button>
        <!-- The browser closes a modal dialog on Escape and fires `close`. -->
        <dialog
          ref="dialog"
          aria-labelledby="dialog-title"
          @close="dialogOpen = false"
        >
          <h3 id="dialog-title">Dialog</h3>
          <p>Press Escape to close this dialog.</p>
          <button @click="dialog?.close()">Close</button>
        </dialog>
        <p role="status">
          Dialog {{ dialogOpen ? 'open' : 'closed' }}. Page Escape:
          {{ escapes }}
        </p>
      </section>
    </main>

    <TanStackDevtools :plugins="plugins" />
  </div>
</template>
