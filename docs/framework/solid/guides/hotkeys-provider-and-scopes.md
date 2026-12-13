---
title: HotkeysProvider, Default Options, and Hotkey Scopes in Solid
id: hotkeys-provider-and-scopes
description: Use HotkeysProvider in Solid to set default options for hotkeys and recorders, provide app hotkeys, and turn groups of hotkeys on and off with the dialogs, panels, and tabs they belong to.
---

`HotkeysProvider` is optional. Without one, every hotkey uses the built-in defaults and belongs to the `'global'` scope, staying active whenever its component is mounted.

Add `HotkeysProvider` when you want to:

- Override default options for hotkeys or recorders across your app or a feature subtree
- Group shortcuts into **scopes** that turn on and off with dialogs, panels, or tabs
- Provide centralized [App (Global) Hotkeys](./app-hotkeys) and user overrides

## Set default options

Pass `defaultOptions` to configure defaults for everything nested inside the provider:

```tsx
import { HotkeysProvider } from '@tanstack/solid-hotkeys'

function Root() {
  return (
    <HotkeysProvider
      defaultOptions={{
        hotkey: { requireReset: true, timeout: 1500 },
        hotkeyRecorder: { idleTimeoutMs: 2000 },
      }}
    >
      <App />
    </HotkeysProvider>
  )
}
```

- **`hotkey`:** sets defaults for every `createHotkey` and `createHotkeys` below the provider (`requireReset` applies to chords, `timeout` applies to sequences). Primitive-level options always override provider defaults.
- **`hotkeyRecorder`:** sets defaults for every `createHotkeyRecorder` below the provider.
- **`hotkeyHint`:** sets defaults, such as `delay`, for every `createHotkeyHint` and `createHotkeyHints` below the provider (see [Hotkey Hints](./hotkey-hints#change-the-delay)).
- **`formatForDisplay`:** sets defaults, such as `useSymbols`, `keyLabels`, or `alternatesSeparator`, for every label from `createFormatForDisplay` below the provider (see [Formatting & Display](./formatting-display#customize-symbols-separators-and-key-labels)).
- **`keyboardLayout: false`:** stops display formatters from querying the browser's keyboard layout map (see [Formatting & Display](./formatting-display#label-physical-keys-for-the-users-keyboard)).

Nested providers merge their `defaultOptions` on top of their parent's, so a feature subtree can customize one setting without replacing the root configuration.

## Group hotkeys into scopes

Real apps reuse keys all the time. `Escape` should close the active dialog instead of the sidebar behind it, and `Mod+S` inside a comment drawer should post the comment instead of saving the document. Rather than threading `enabled` props through dozens of primitives, wrap each UI region in a scoped `HotkeysProvider`.

Every `createHotkey` and `createHotkeys` call inherits the `scope` of its nearest scoped ancestor provider. Primitives outside any scoped provider belong to `'global'`, which is always active:

```tsx
import { HotkeysProvider, createHotkey } from '@tanstack/solid-hotkeys'

function App() {
  return (
    <HotkeysProvider>
      <Toolbar />
      <HotkeysProvider scope="editor">
        <Editor />
      </HotkeysProvider>
    </HotkeysProvider>
  )
}

function Editor() {
  // Automatically belongs to the 'editor' scope
  createHotkey('Mod+B', () => toggleBold())
  return <div>...</div>
}
```

Two rules keep scopes predictable:

- **Providers without `scope` inherit.** A nested provider that only sets `defaultOptions` stays in its parent's scope.
- **Scopes are identified by name.** Two mounted providers with `scope="editor"` share the `'editor'` scope, which remains active until both unmount. Give independent regions unique scope names so they toggle separately.

## Scopes and targets

Scopes and [`target`](./hotkeys#hotkey-targets) both restrict when a hotkey fires, but they watch different signals:

| | Scope | Target |
| --- | --- | --- |
| Controls | Whether the hotkey is active | Which DOM events reach the hotkey |
| Driven by | Mounted and enabled providers | Keyboard focus location |
| Follows | Solid component tree (including portals) | DOM hierarchy |
| Configured via | `HotkeysProvider scope` or `scope` option | `target` option |
| Best for | Dialogs, panels, tabs, views | Focusable widgets (lists, code editors) |

You can combine both on the same shortcut:

```tsx
import { createSignal } from 'solid-js'

function Editor() {
  const [outline, setOutline] = createSignal<HTMLElement | null>(null)

  // Active anywhere while the 'editor' scope is active
  createHotkey('Mod+B', () => toggleBold())

  // Active in 'editor' AND only while focus is inside the outline
  createHotkey('Delete', () => deleteHeading(), () => ({ target: outline() }))

  return <nav ref={setOutline} tabindex={0}>...</nav>
}
```

## Nested scopes win

When two active scopes bind the same chord on the same target (or a sequence that completes in both), only the highest-precedence scope runs:

1. A nested scope beats its parent scopes.
2. Sibling scopes resolve by activation order, so the most recently activated scope wins.

```tsx
function Page() {
  return (
    <HotkeysProvider scope="document">
      <DocumentView />
    </HotkeysProvider>
  )
}

function DocumentView() {
  createHotkey('Mod+S', () => saveDocument())

  return (
    <HotkeysProvider scope="comments">
      <CommentBox />
    </HotkeysProvider>
  )
}

function CommentBox() {
  // Wins while rendered because 'comments' is nested inside 'document'
  createHotkey('Mod+S', () => postComment())
  return <textarea />
}
```

When `CommentBox` unmounts, `Mod+S` immediately returns to saving the document. Because registrations in different scopes do not collide, `conflictBehavior` never warns about them. Element-targeted hotkeys still fire before `document` hotkeys when focus is inside that element, as long as their scope is active.

## Turn a scope off with `enabled`

Pass `enabled={false}` to pause a scope without unmounting its component tree. This fits tabs, split views, and background panels that need to preserve DOM state:

```tsx
import { For, createSignal } from 'solid-js'

function Folders() {
  const [current, setCurrent] = createSignal('inbox')

  return (
    <For each={folders}>
      {(name) => (
        <HotkeysProvider scope={name} enabled={current() === name}>
          <FolderPane name={name} />
        </HotkeysProvider>
      )}
    </For>
  )
}

function FolderPane(props: { name: string }) {
  // Only the active folder pane handles Alt+N
  createHotkey('Alt+N', () => addItem(props.name))
  return <div>...</div>
}
```

`FolderPane` does not need to know which tab is active. Provider props are reactive, so the scope turns on and off as `current()` changes. Disabling a provider cascades downward to every nested scope inside it (even if that provider sets no `scope` of its own, though `'global'` itself can never be disabled). Hotkeys in paused scopes stay visible in devtools and report `'suspended'` in [`createAppHotkeyList`](./cheat-sheet-ui-helpers#list-every-app-hotkey).

## Exclusive scopes

An `exclusive` scope suspends every other scope, including `'global'`, while active. Use it for modals, command palettes, and confirmation dialogs that should own the keyboard until dismissed:

```tsx
import { Portal } from '@solidjs/web'

function EditDialog(props: { onClose: () => void }) {
  return (
    <HotkeysProvider scope="edit-dialog" exclusive>
      <DialogBody onClose={props.onClose} />
    </HotkeysProvider>
  )
}

function DialogBody(props: { onClose: () => void }) {
  createHotkeys([
    { hotkey: 'Escape', callback: () => props.onClose() },
    { hotkey: 'Mod+S', callback: () => saveAndClose() },
  ])
  return (
    <Portal>
      <div role="dialog">...</div>
    </Portal>
  )
}
```

While the dialog is open, `Mod+S` saves the dialog and background shortcuts pause. Because Solid context follows the component tree rather than the DOM, the `Portal` content still inherits `'edit-dialog'`, and nested scopes inside the dialog keep working.

### Allow specific scopes alongside an exclusive one

Pass `exclusive={{ allow: [...] }}` to keep selected scopes active while an exclusive scope is open:

```tsx
<HotkeysProvider
  scope="edit-dialog"
  exclusive={{ allow: ['global', 'command-palette'] }}
>
  <DialogBody />
</HotkeysProvider>
```

Allowed scopes still follow normal precedence (for example, a command palette opened on top of the dialog gets `Escape` first) and only run if mounted and enabled. Inline `allow` arrays are compared by value, so a new array with the same scopes does not reactivate the scope.

### Stacked exclusive scopes

If a second exclusive scope opens on top of the first (such as a confirmation dialog inside an edit dialog), the higher-precedence exclusive scope takes over and only its `allow` list applies. Give each exclusive dialog a distinct `scope` name, because activating the same exclusive scope twice logs a dev warning.

## Override the scope on one hotkey

Pass `scope` to an individual primitive when one shortcut should break out of its surrounding provider:

```tsx
function Sidebar() {
  // Stays in 'global' even when Sidebar renders inside a feature scope
  createHotkey('Mod+K', () => openPalette(), { scope: 'global' })
  return <nav>...</nav>
}
```

A hotkey can name any scope, though it fires only while a `HotkeysProvider` or `manager.activateScope` has that scope active.

## Provide App (Global) Hotkeys

Pass your declared [App (Global) Hotkeys](./app-hotkeys) along with any saved [Custom (User) Hotkeys](./custom-hotkeys) overrides and change handler to the root `HotkeysProvider`:

```tsx
<HotkeysProvider
  appHotkeys={appHotkeys}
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

- **`suspendCharacterKeys`** pauses document-level single-key shortcuts (`K`, `['G', 'H']`) for users who turn them off. `onSuspendCharacterKeysChange` runs when `createSuspendCharacterKeys` changes it. See [Accessibility](./accessibility#let-users-turn-off-character-key-shortcuts).
- **`hotkeyHintMode`** decides when hints show. `onHotkeyHintModeChange` runs when `createHotkeyHintMode` changes it. See [Hotkey Hints](./hotkey-hints#always-show-hints-or-turn-them-off).

## Inspecting and managing scopes outside Solid

- Use the [Devtools](../../../devtools) to inspect active, suspended, allowed, and exclusive scopes live.
- Read live scope state inside Solid with `createHotkeyScopesState` or activate scopes for non-Solid overlays with `manager.activateScope`. See [Activate a scope](./hotkey-manager#activate-a-scope).
- See the [Scopes example](../examples/scopes) for nested, `enabled`, and `exclusive` scopes working together.
