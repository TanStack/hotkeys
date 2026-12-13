---
title: HotkeysProvider, Default Options, and Hotkey Scopes in Svelte
id: hotkeys-provider-and-scopes
description: Use HotkeysProvider and setHotkeysContext in Svelte to set default options for hotkeys and recorders, provide app hotkeys, and turn groups of hotkeys on and off with the dialogs, panels, and tabs they belong to.
---

`HotkeysProvider` is optional. Without one, every hotkey uses the built-in defaults and belongs to the `'global'` scope, staying active whenever its component is mounted.

Add `HotkeysProvider` (or call `setHotkeysContext`) when you want to:

- Override default options for hotkeys or recorders across your app or a feature subtree
- Group shortcuts into **scopes** that turn on and off with dialogs, panels, or tabs
- Provide centralized [App (Global) Hotkeys](./app-hotkeys) and user overrides

## Set default options

Pass `defaultOptions` to configure defaults for everything nested inside the provider:

```svelte
<script lang="ts">
  import { HotkeysProvider } from '@tanstack/svelte-hotkeys'
  import App from './App.svelte'
</script>

<HotkeysProvider
  defaultOptions={{
    hotkey: { requireReset: true, timeout: 1500 },
    hotkeyRecorder: { idleTimeoutMs: 2000 },
  }}
>
  <App />
</HotkeysProvider>
```

- **`hotkey`:** sets defaults for every `createHotkey`, `createHotkeys`, and attachment below the provider (`requireReset` applies to chords, `timeout` applies to sequences). Call-site options always override provider defaults.
- **`hotkeyRecorder`:** sets defaults for every `createHotkeyRecorder` below the provider.
- **`hotkeyHint`:** sets defaults, such as `delay`, for every `getHotkeyHint` and `getHotkeyHints` below the provider (see [Hotkey Hints](./hotkey-hints#change-the-delay)).
- **`formatForDisplay`:** sets defaults, such as `useSymbols`, `keyLabels`, or `alternatesSeparator`, for every label from `getFormatForDisplay` below the provider (see [Formatting & Display](./formatting-display#customize-symbols-separators-and-key-labels)).
- **`keyboardLayout: false`:** stops display formatters from querying the browser's keyboard layout map (see [Formatting & Display](./formatting-display#label-physical-keys-for-the-users-keyboard)).

Nested providers merge their `defaultOptions` on top of their parent's, so a feature subtree can customize one setting without replacing the root configuration.

## Group hotkeys into scopes

Real apps reuse keys all the time. `Escape` should close the active dialog instead of the sidebar behind it, and `Mod+S` inside a comment drawer should post the comment instead of saving the document. Rather than threading `enabled` props through dozens of registrations, wrap each UI region in a scoped `HotkeysProvider`.

Every `createHotkey`, `createHotkeys`, and attachment call inherits the `scope` of its nearest scoped ancestor provider. Calls outside any scoped provider belong to `'global'`, which is always active:

```svelte
<!-- App.svelte -->
<script lang="ts">
  import { HotkeysProvider } from '@tanstack/svelte-hotkeys'
  import Toolbar from './Toolbar.svelte'
  import Editor from './Editor.svelte'
</script>

<HotkeysProvider>
  <Toolbar />
  <HotkeysProvider scope="editor">
    <Editor />
  </HotkeysProvider>
</HotkeysProvider>
```

```svelte
<!-- Editor.svelte -->
<script lang="ts">
  import { createHotkey } from '@tanstack/svelte-hotkeys'

  // Automatically belongs to the 'editor' scope
  createHotkey('Mod+B', () => toggleBold())
</script>
```

To make a component its own scope without wrapping its markup, call `setHotkeysContext` in `<script>` before registering its hotkeys. `setHotkeysContext` reads its options once during initialization, so use `<HotkeysProvider>` whenever `enabled` or `exclusive` needs to react to state:

```svelte
<script lang="ts">
  import { createHotkey, setHotkeysContext } from '@tanstack/svelte-hotkeys'

  setHotkeysContext({ scope: 'editor' })

  // Belongs to the 'editor' scope set by this component
  createHotkey('Mod+B', () => toggleBold())
</script>
```

Two rules keep scopes predictable:

- **Providers without `scope` inherit.** A nested provider that only sets `defaultOptions` stays in its parent's scope.
- **Scopes are identified by name.** Two mounted providers with `scope="editor"` share the `'editor'` scope, which remains active until both unmount. Give independent regions unique scope names so they toggle separately.

## Scopes and targets

Scopes and [`target` / attachments](./hotkeys#hotkey-targets) both restrict when a hotkey fires, but they watch different signals:

| | Scope | Target |
| --- | --- | --- |
| Controls | Whether the hotkey is active | Which DOM events reach the hotkey |
| Driven by | Mounted and enabled providers | Keyboard focus location |
| Follows | Svelte component tree | DOM hierarchy |
| Configured via | `HotkeysProvider scope`, `setHotkeysContext`, or `scope` option | `createHotkeyAttachment` / `createHotkeysAttachment`, or `target: window` |
| Best for | Dialogs, panels, tabs, views | Focusable widgets (lists, code editors) |

You can combine both on the same shortcut:

```svelte
<!-- Editor.svelte, rendered inside <HotkeysProvider scope="editor"> -->
<script lang="ts">
  import { createHotkey, createHotkeyAttachment } from '@tanstack/svelte-hotkeys'

  // Active anywhere while the 'editor' scope is active
  createHotkey('Mod+B', () => toggleBold())

  // Active in 'editor' AND only while focus is inside the outline
  const deleteHeadingOnDelete = createHotkeyAttachment('Delete', () =>
    deleteHeading(),
  )
</script>

<nav tabindex="0" {@attach deleteHeadingOnDelete}>...</nav>
```

## Nested scopes win

When two active scopes bind the same chord on the same target (or a sequence that completes in both), only the highest-precedence scope runs:

1. A nested scope beats its parent scopes.
2. Sibling scopes resolve by activation order, so the most recently activated scope wins.

```svelte
<!-- DocumentView.svelte, rendered inside <HotkeysProvider scope="document"> -->
<script lang="ts">
  import { HotkeysProvider, createHotkey } from '@tanstack/svelte-hotkeys'
  import CommentBox from './CommentBox.svelte'

  createHotkey('Mod+S', () => saveDocument())
</script>

<HotkeysProvider scope="comments">
  <!-- CommentBox registers Mod+S too, and wins while mounted -->
  <CommentBox />
</HotkeysProvider>
```

When `CommentBox` unmounts, `Mod+S` immediately returns to saving the document. Because registrations in different scopes do not collide, `conflictBehavior` never warns about them. Element-attached hotkeys still fire before `document` hotkeys when focus is inside that element, as long as their scope is active.

## Turn a scope off with `enabled`

Pass `enabled={false}` to pause a scope without unmounting its component tree. This fits tabs, split views, and background panels that need to preserve DOM state:

```svelte
<script lang="ts">
  import { HotkeysProvider } from '@tanstack/svelte-hotkeys'
  import FolderPane from './FolderPane.svelte'

  let current = $state('inbox')
</script>

{#each folders as name (name)}
  <HotkeysProvider scope={name} enabled={current === name}>
    <!-- FolderPane registers Alt+N; only the active folder handles it -->
    <FolderPane {name} />
  </HotkeysProvider>
{/each}
```

`FolderPane` does not need to know which tab is active. Disabling a provider cascades downward to every nested scope inside it (even if that provider sets no `scope` of its own, though `'global'` itself can never be disabled). Hotkeys in paused scopes stay visible in devtools and report `'suspended'` in [`getAppHotkeyList`](./cheat-sheet-ui-helpers#list-every-app-hotkey).

## Exclusive scopes

An `exclusive` scope suspends every other scope, including `'global'`, while active. Use it for modals, command palettes, and confirmation dialogs that should own the keyboard until dismissed:

```svelte
<!-- EditDialog.svelte -->
<script lang="ts">
  import { HotkeysProvider } from '@tanstack/svelte-hotkeys'
  import DialogBody from './DialogBody.svelte'

  let { onClose }: { onClose: () => void } = $props()
</script>

<HotkeysProvider scope="edit-dialog" exclusive>
  <!-- DialogBody registers Escape to close and Mod+S to save -->
  <DialogBody {onClose} />
</HotkeysProvider>
```

While the dialog is open, `Mod+S` saves the dialog and background shortcuts pause. Because Svelte context follows the component tree rather than the DOM, nested scopes inside the dialog keep working even if an element is moved elsewhere in the DOM.

### Allow specific scopes alongside an exclusive one

Pass `exclusive={{ allow: [...] }}` to keep selected scopes active while an exclusive scope is open:

```svelte
<HotkeysProvider
  scope="edit-dialog"
  exclusive={{ allow: ['global', 'command-palette'] }}
>
  <DialogBody />
</HotkeysProvider>
```

Allowed scopes still follow normal precedence (for example, a command palette opened on top of the dialog gets `Escape` first) and only run if mounted and enabled. Inline `allow` arrays are compared by value, so passing a new array with the same scope names does not reactivate the scope.

### Stacked exclusive scopes

If a second exclusive scope opens on top of the first (such as a confirmation dialog inside an edit dialog), the higher-precedence exclusive scope takes over and only its `allow` list applies. Give each exclusive dialog a distinct `scope` name, because activating the same exclusive scope twice logs a dev warning.

## Override the scope on one hotkey

Pass `scope` to an individual hotkey when one shortcut should break out of its surrounding provider:

```ts
// Stays in 'global' even when rendered inside a feature scope
createHotkey('Mod+K', () => openPalette(), { scope: 'global' })
```

A hotkey can name any scope, though it fires only while a `HotkeysProvider`, `setHotkeysContext`, or `manager.activateScope` has that scope active.

## Provide App (Global) Hotkeys

Pass your declared [App (Global) Hotkeys](./app-hotkeys) along with any saved [Custom (User) Hotkeys](./custom-hotkeys) overrides and change handler to the root `HotkeysProvider`:

```svelte
<HotkeysProvider
  {appHotkeys}
  customHotkeys={savedHotkeys}
  onCustomHotkeysChange={saveHotkeys}
>
  <App />
</HotkeysProvider>
```

Nested providers inherit `appHotkeys` and `customHotkeys` from above, so configure them once at the root.

### Scopes with App (Global) Hotkeys

An app hotkey declaration can specify a `scope`, which overrides the provider where it registers:

```ts
export const appHotkeys = defineAppHotkeys({
  'doc.save': { hotkey: 'Mod+S', meta: { name: 'Save' }, scope: 'document' },
  'comment.post': { hotkey: 'Mod+S', meta: { name: 'Post comment' }, scope: 'comments' },
  'palette.open': { hotkey: 'Mod+K', meta: { name: 'Command palette' }, scope: 'global' },
})
```

Declarations without a `scope` inherit the provider's scope when mounted. Because [app-wide conflict checks](./custom-hotkeys#app-wide-conflict-detection) (`findConflicts` and `setCustomHotkey`) allow different named scopes to share keys while treating `'global'` and unscoped declarations as conflicting with everything, declare `scope` on any app hotkeys meant to reuse the same key.

## Set app-wide preferences

These settings apply to the whole app, whichever provider sets them, so set them on your root `HotkeysProvider`:

- **`suspendCharacterKeys`** pauses document-level single-key shortcuts (`K`, `['G', 'H']`) for users who turn them off. `onSuspendCharacterKeysChange` runs when `getSuspendCharacterKeys` changes it. See [Accessibility](./accessibility#let-users-turn-off-character-key-shortcuts).
- **`hotkeyHintMode`** decides when hints show. `onHotkeyHintModeChange` runs when `getHotkeyHintMode` changes it. See [Hotkey Hints](./hotkey-hints#always-show-hints-or-turn-them-off).

## Inspecting and managing scopes outside Svelte

- Use the [Devtools](../../../devtools) to inspect active, suspended, allowed, and exclusive scopes live.
- Read live scope state inside Svelte with `getHotkeyScopesState` or activate scopes for non-Svelte overlays with `manager.activateScope`. See [Activate a scope](./hotkey-manager#activate-a-scope).
- See the [Scopes example](../examples/scopes) for nested, `enabled`, and `exclusive` scopes working together.
