---
title: Register Hotkeys with useHotkey and useHotkeys in Octane
id: hotkeys
description: Register keyboard shortcuts in Octane with useHotkey and useHotkeys. Write chords and sequences, configure options, toggle enabled state, target specific elements, and define platform overrides or alternates.
---

`useHotkey` registers a keyboard shortcut while its component is mounted, and `useHotkeys` registers a list of them. Both hooks accept chords, sequences, and the same set of options. To register shortcuts outside Octane components, see [Hotkey Manager](./hotkey-manager).

## Chords and sequences

Every hotkey is either a single chord or a multi-step sequence:

- **Chord:** keys pressed together (`'Mod+S'`) or a single key (`'Escape'`).
- **Sequence:** chords pressed one after another (`['G', 'H']`), written as an array.

```tsx
useHotkey('Mod+K', () => openSearch()) // Mod and K together
useHotkey(['G', 'H'], () => goHome()) // G, then H
```

Every hook and option in this guide works with both. For sequence-specific behavior such as timeouts and shared prefixes, see [Sequences](./sequences).

## Register a hotkey

Pass a hotkey and a callback to `useHotkey`:

```tsx
import { useHotkey } from '@tanstack/octane-hotkeys'

function Editor() @{
  useHotkey('Mod+S', () => saveDocument())

  <textarea />
}
```

Write hook calls in compiler-enabled `.tsrx` components. The Octane compiler gives each hook call site its own slot, so a hook can sit behind a condition, but not inside a plain JavaScript loop. To register a list, use [`useHotkeys`](#register-multiple-hotkeys).

The hook reads its latest callback and options after each commit, so your handler always sees fresh props and state without needing a dependency array or `useCallback`:

```tsx
import { useState } from 'octane'

function Counter() @{
  const [count, setCount] = useState(0)

  // Always logs the latest count
  useHotkey('Mod+Shift+C', () => console.log(count))

  <button onClick={() => setCount(count + 1)}>Count: {count}</button>
}
```

Callbacks receive the DOM `KeyboardEvent` and a `context` object describing the matched binding:

```tsx
useHotkey('Mod+S', (event, context) => {
  console.log(context.hotkey) // 'Mod+S'
  console.log(context.parsedChord.modifiers) // ['Meta'] on macOS, ['Control'] elsewhere
})
```

Both the hotkey and its options can change between renders. Updating options edits the existing registration in place, while changing the hotkey or `target` cleanly replaces it. That makes wiring dynamic bindings from user settings or [App (Global) Hotkeys](./app-hotkeys) straightforward:

```tsx
function Editor({ saveHotkey, readOnly }: EditorProps) @{
  useHotkey(saveHotkey, () => save(), { enabled: !readOnly })

  <textarea />
}
```

### Optional hotkeys

Passing `undefined`, `null`, or `''` registers nothing, which works well for components with optional shortcut props. Switching to a falsy value unregisters the hotkey and hides any hints; passing a valid hotkey later registers it again.

If you want a paused shortcut to stay visible in devtools and cheat sheets, keep the hotkey string defined and pass `enabled: false` instead.

### Custom hooks

Group hotkeys in a custom hook. The compiler gives each hook call its own slot only in modules it compiles:

- `.tsrx` and `.tsx` files.
- `.ts` and `.js` files that import a value from `octane`, such as `useState` (a type-only import does not count).
- `.ts` and `.js` files that start with `/** @jsxImportSource octane */`.

Calls from any other `.ts` or `.js` file get no slot of their own. In one component, all such calls to the same hook share one slot, even when they come from different custom hooks, so only the last call works. Add the pragma to every plain `.ts` or `.js` file with a custom hook:

```ts
/** @jsxImportSource octane */
import { useHotkey } from '@tanstack/octane-hotkeys'

export function useEditorShortcuts(editor: Editor) {
  useHotkey('Mod+B', () => editor.toggleBold())
  useHotkey('Mod+I', () => editor.toggleItalic())
}
```

Without the pragma, only `Mod+I` would register. The same happens when one component uses two such custom hooks that each call `useHotkey` once. To register a list in one call, use [`useHotkeys`](#register-multiple-hotkeys).

## Write a chord as a string or an object

Most chords are written as strings, which gives you editor autocomplete and compile-time checks for typos, modifier order, and ambiguous `Shift` combinations:

```tsx
useHotkey('Escape', () => close())
useHotkey('Mod+S', () => save()) // Command+S on macOS, Control+S elsewhere
useHotkey('Mod+Alt+Shift+K', () => openCommandLog()) // Order: Mod or Control, Alt, Shift, Meta
useHotkey('[KeyW]', () => moveUp()) // Physical W position, regardless of layout

useHotkey('Shift+Mod+S', () => saveAs()) // Type error: Mod must come first
useHotkey('Mod+Meta+S', () => saveAs()) // Type error: Mod already maps to Meta on macOS
```

Strings type-check against US QWERTY keys by default. To type-check layout-specific characters such as `Ö` or `§`, see [Keyboard Layouts](./keyboard-layouts). For why physical codes like `[KeyW]` use brackets, see [Key Matching & Layouts](../../../guides/key-matching-and-layouts.md#logical-characters-vs-physical-key-positions).

When building a binding from UI state (such as checkboxes for modifiers), pass a `RawHotkeyChord` object instead of concatenating strings:

```tsx
useHotkey({ key: 'S', mod: true, shift: true }, () => saveAs()) // Same as 'Mod+Shift+S'
useHotkey({ code: 'KeyW' }, () => moveUp()) // Same as '[KeyW]'

useHotkey(
  { key: binding.key, mod: binding.mod, shift: binding.shift },
  () => runAction(),
)
```

`key` and `code` accept the same names as a chord string, so type the key in your binding state as `LogicalKey` and the code as `PhysicalKeyCode`. Modifier rules aren't checked for objects: `{ key: '/', shift: true }` compiles, though `'Shift+/'` doesn't. A key typed only as `string`, such as one read from storage, is a type error. Check it against the keys your app offers before you cast it: `validateHotkey` checks how a key is written, not whether it exists, so it accepts names such as `Esc`.

Sequence steps accept strings, objects, or a mix of both (`['G', { key: 'H', shift: true }]`). Internally, objects normalize to canonical strings, so `context.hotkey` and devtools report `'Mod+Shift+S'` for `{ key: 'S', mod: true, shift: true }`.

## Options and shared defaults

Pass an options object as the third argument to `useHotkey`:

```tsx
// Send with Enter from the message box. Shift+Enter still adds a line.
useHotkey('Enter', () => send(), { target: messageRef })
```

| Option | Default | Description |
| --- | --- | --- |
| `enabled` | `true` | Whether the hotkey fires. Accepts a boolean or a getter function. |
| `target` | `document` | Element, ref, `document`, or `window` where the hotkey listens. |
| `preventDefault` | `true` | Prevents the browser's default action. `'always'` keeps blocking while disabled or suspended. |
| `stopPropagation` | `true` | Stops the event from reaching outer listeners. |
| `ignoreInputs` | `'auto'` | Protects text fields and interactive controls. See [Inputs & Browser Behavior](../../../guides/inputs-and-browser-defaults.md). |
| `ignoreDefaultPrevented` | `false` | Skips events already prevented by another listener. See [UI Libraries & Overlays](../../../guides/ui-libraries-and-overlays.md). |
| `eventType` | `'keydown'` | Fires on `'keydown'` or `'keyup'`. |
| `capture` | `false` | Runs in the capture phase before widget handlers inside `target`. |
| `requireReset` | `false` | Chords only. Fires once per press instead of repeating while held. |
| `timeout` | `1000` | Sequences only. Milliseconds allowed between steps. |
| `conflictBehavior` | `'warn'` | How duplicate registrations are handled (`'warn'`, `'error'`, or `'allow'`). |
| `scope` | Nearest provider | The [scope](./hotkeys-provider-and-scopes) this hotkey belongs to. |
| `platform` | Detected | Override `'mac'`, `'windows'`, or `'linux'` for `Mod` resolution (useful in tests and SSR). |
| `meta` | None | Arbitrary metadata (`name`, `description`, `group`, or custom fields). See [Attach custom metadata with `meta`](#attach-custom-metadata-with-meta). |

See [Sensible Defaults](../../../guides/sensible-defaults.md) for why each default behaves the way it does, and [`UseHotkeyOptions`](../reference/type-aliases/UseHotkeyOptions.md) for full type definitions. TypeScript enforces `requireReset` (chords only) and `timeout` (sequences only) per `useHotkey` call; if a hotkey's kind is only known at runtime, only shared options are accepted.

### Set shared defaults with `HotkeysProvider`

To change defaults across your app or a subtree, pass `defaultOptions` to `HotkeysProvider`. Hook-level options always win over provider defaults:

```tsx
import { HotkeysProvider } from '@tanstack/octane-hotkeys'

function Root() @{
  <HotkeysProvider
    defaultOptions={{ hotkey: { requireReset: true, timeout: 1500 } }}
  >
    <App />
  </HotkeysProvider>
}
```

In shared defaults (and shared `useHotkeys` options), `requireReset` applies only to chords and `timeout` applies only to sequences. See [HotkeysProvider & Scopes](./hotkeys-provider-and-scopes) for nested overrides.

## Register multiple hotkeys

Use `useHotkeys` to register an array of `{ hotkey, callback, options? }` definitions in one call:

```tsx
import { useHotkeys } from '@tanstack/octane-hotkeys'

function Editor() @{
  useHotkeys([
    { hotkey: 'Mod+S', callback: () => save() },
    { hotkey: 'Mod+Enter', callback: () => publish() },
    { hotkey: 'Mod+D', callback: () => duplicate() },
    { hotkey: ['G', 'G'], callback: () => scrollToTop(), options: { timeout: 500 } },
  ])

  <textarea />
}
```

Chords and sequences can share the same array. Inside `useHotkeys` callbacks, `context` can be either a chord or a sequence, so check `context.kind` before reading `context.parsedChord`:

```tsx
useHotkeys([
  {
    hotkey: 'Mod+S',
    callback: (event, context) => {
      if (context.kind === 'chord') console.log(context.parsedChord.modifiers)
    },
  },
])
```

### Share options across the list

Pass shared options as the second argument. Options merge in layers: provider defaults first, then shared `useHotkeys` options, then per-item options:

```tsx
import { useRef } from 'octane'

function RichTextEditor() @{
  const editorRef = useRef<HTMLDivElement | null>(null)

  useHotkeys(
    [
      { hotkey: 'Mod+B', callback: () => toggleBold() },
      { hotkey: 'Mod+I', callback: () => toggleItalic() },
      { hotkey: 'Mod+Z', callback: () => undo(), options: { enabled: canUndo } },
    ],
    { target: editorRef },
  )

  <div ref={editorRef} contentEditable />
}
```

### Build the list from dynamic data

Because Octane hooks cannot be called inside loops, `useHotkeys` is the right tool whenever your shortcuts come from props or state:

```tsx
function MenuShortcuts({ items }: { items: Array<MenuItem> }) @{
  useHotkeys(
    items.map((item) => ({
      hotkey: item.shortcut,
      callback: item.action,
      options: { enabled: item.enabled },
    })),
  )

  <menu>...</menu>
}
```

`useHotkeys` diffs the array by index and hotkey between renders, adding new entries, removing deleted ones, and re-registering items that moved.

### Strict typing and reusable definitions with `defineHotkeyEntry`

Because a `useHotkeys([...])` array can mix chords and sequences, plain objects in the array accept options for both kinds and leave `context` as a union. Wrap an entry in `defineHotkeyEntry` to restore strict per-hotkey checking (rejecting `timeout` on chords, `requireReset` on sequences, and invalid platform keys, while narrowing `context` automatically), whether inline or extracted into a reusable variable or helper function:

```tsx
import { defineHotkeyEntry, useHotkeys } from '@tanstack/octane-hotkeys'

const redo = defineHotkeyEntry({
  hotkey: { default: 'Mod+Y', mac: 'Mod+Shift+Z' },
  callback: (event, context) => console.log(context.parsedChord.modifiers),
  options: { requireReset: true }, // `timeout` here would be a type error
})

function Editor() @{
  useHotkeys([
    redo,
    defineHotkeyEntry({
      hotkey: ['G', 'G'],
      callback: (event, context) => console.log(context.parsedSequence.length),
      options: { timeout: 500 }, // `requireReset` here would be a type error
    }),
    { hotkey: 'Mod+S', callback: () => save() },
  ])

  <textarea />
}
```

`defineHotkeyEntry` returns the definition unchanged at runtime, and you can mix it freely with plain objects in the same array. To define only the hotkey, use [`defineHotkey`](#define-a-hotkey-once-with-definehotkey).

## Enable and disable hotkeys

When a shortcut belongs to conditional UI like a dialog, render the hook inside that component so mounting and unmounting handle registration automatically.

When the component stays mounted and the shortcut depends on state, pass `enabled`:

```tsx
useHotkey('Mod+S', () => save(), { enabled: hasUnsavedChanges })
```

Toggling `enabled` keeps the hotkey registered and visible in devtools without tearing down listeners.

### Reading external state with an `enabled` getter

If the condition lives outside Octane (such as an imperative editor instance), `enabled` also accepts a function that runs on each keypress:

```tsx
useHotkey('Mod+B', () => editor.toggleBold(), {
  enabled: () => editor.hasFocus(),
})
```

Keep getters cheap since they run on every keypress. A getter that throws is treated as `false`. If a getter flips from `false` to `true` during a keypress, a `keydown` hotkey skips that press (while a `keyup` chord still fires on release). Note that UI lists showing `status` reflect the getter's result from their last update.

### Blocking browser defaults while disabled

While a hotkey is disabled or its scope is suspended, it hands the key back to the browser by default, so pressing `Mod+S` opens the browser's Save Page dialog. Set `preventDefault: 'always'` to keep blocking the browser action even while disabled:

```tsx
useHotkey('Mod+S', () => save(), {
  enabled: hasUnsavedChanges,
  preventDefault: 'always',
})
```

Avoid `'always'` on clipboard/editing chords (`Mod+C`, `Mod+Z`), single-key accessibility shortcuts, and `Tab`. See [Hotkeys that cannot fire leave the key alone](../../../guides/inputs-and-browser-defaults.md#hotkeys-that-cannot-fire-leave-the-key-alone).

> [!NOTE]
> To toggle a group of shortcuts together, use [scopes](./hotkeys-provider-and-scopes) instead of threading `enabled` through every hook. For single-key shortcuts like `K`, remember WCAG 2.1.4 requires a way to disable or remap them (see [Accessibility](./accessibility)).

## Hotkey targets

Hotkeys listen on `document` by default. Pass a ref, DOM element, `document`, or `window` as `target` to limit a shortcut to one area of the page:

```tsx
import { useRef } from 'octane'

function Panel() @{
  const panelRef = useRef<HTMLDivElement | null>(null)

  // Fires only while the panel or a descendant has focus
  useHotkey('Escape', () => closePanel(), { target: panelRef })

  <div ref={panelRef} tabIndex={0}>
    Panel content
  </div>
}
```

> [!NOTE]
> An element only receives key events while it or a descendant has focus. Add `tabIndex={0}` if the container is not natively focusable.

Passing `null`, `undefined`, or an unset ref registers nothing until an element exists. Only omitting `target` (or passing `document` explicitly) listens on `document`.

When focus is inside a targeted element, its hotkeys run before `document` hotkeys. With the default `stopPropagation: true`, a matching `document` hotkey for the same key will not fire. Sequences with a `target` advance only on key presses inside that element.

### Elements that mount later

`useHotkey` reads `ref.current` after render, and assigning a ref does not trigger a re-render. That means `useRef` works when the element renders in the same component, but misses an element mounted conditionally later inside a child.

For elements that mount later, store the element in `useState` using a callback ref so Octane re-renders as soon as it mounts or unmounts:

```tsx
import { useState } from 'octane'

function Sidebar() @{
  const [panel, setPanel] = useState<HTMLDivElement | null>(null)

  useHotkey('Escape', () => closePanel(), { target: panel })

  <CollapsiblePanel panelRef={setPanel} />
}

function CollapsiblePanel({
  panelRef,
}: {
  panelRef: (element: HTMLDivElement | null) => void
}) @{
  const [open, setOpen] = useState(false)

  <div>
    <button onClick={() => setOpen(!open)}>Toggle</button>
    @if (open) {
      <div ref={panelRef} tabIndex={0}>
        Panel content
      </div>
    }
  </div>
}
```

### Target vs. scope

Both limit when a hotkey fires, using different signals:

- **`target`** filters by DOM focus (which element received the event).
- **`scope`** filters by UI state (which [provider scopes](./hotkeys-provider-and-scopes#scopes-and-targets) are active regardless of focus).

A single hotkey can use both together.

## Platform-specific hotkeys and alternates

### Give each platform its own hotkey

`Mod` handles shortcuts that only differ between Command and Control. When operating systems expect completely different keys for the same action (like Redo or Find Next), pass an object with `default` and any platform overrides (`mac`, `windows`, `linux`):

```tsx
useHotkey({ default: 'Mod+Y', mac: 'Mod+Shift+Z' }, () => redo())
useHotkey({ default: null, mac: 'Mod+,' }, () => openPreferences()) // macOS only
useHotkey({ default: 'F3', mac: 'Mod+G' }, () => findNext())
```

- `default` is required, and unknown platform keys (such as `macos`) are type errors.
- Passing `null` leaves that platform without a hotkey unless `alternates` supplies one.
- Each entry can be a chord or a sequence.

The active entry is chosen using the same platform that resolves `Mod`, and `context.hotkey` reports the resolved entry. [Formatting & Display](./formatting-display) accepts the same object and formats the current platform's binding. To resolve an entry manually, call `resolvePlatformHotkey(hotkey, platform)`.

### Add more hotkeys for one action

To trigger one callback from multiple shortcuts, pass an `alternates` list alongside `default`:

```tsx
useHotkey({ default: 'Space', alternates: ['K', 'MediaPlayPause'] }, () => togglePlay())
useHotkey({ default: 'Mod+K', alternates: ['/', ['G', 'S']] }, () => openSearch())
useHotkey(
  {
    default: 'Mod+Y',
    mac: 'Mod+Shift+Z',
    alternates: [{ default: 'Mod+Shift+Z', mac: null }], // Secondary redo on Windows/Linux
  },
  () => redo(),
)
```

Every resolved alternate is active alongside the primary hotkey and shares its options (`enabled`, `target`, `scope`, `meta`). Keep these rules in mind:

- Each alternate can be a chord, a sequence, or a platform object (without nested `alternates`).
- An array inside `alternates` is a sequence: `alternates: ['G', 'P']` adds two single-key alternates, while `alternates: [['G', 'P']]` adds one `G` then `P` sequence.
- If the bindings mix chords and sequences, check `context.kind` inside the callback; both `requireReset` and `timeout` are accepted and apply to their respective kind.
- An alternate identical to the primary hotkey on the current platform registers only once.

In UI labels, `useFormatForDisplay` shows the primary hotkey by default, or all of them when you pass `alternatesSeparator` (such as `' or '`), while `useFormatForAria` lists every chord. Each registered hotkey appears as its own row in devtools, with alternates badged. To inspect the resolved list in code, call `resolveHotkeys(hotkey, platform)` or `resolveHotkeyAlternates(hotkey, platform)`.

### Define a hotkey once with `defineHotkey`

To use one hotkey in several places, such as a registration, a label, and a test, define it once with `defineHotkey`. It checks the hotkey the way `useHotkey` checks its hotkey, and returns it unchanged. The constant keeps its literal type, so you don't need `as const satisfies PlatformHotkeys`:

```tsx
import { defineHotkey, formatForDisplay, useHotkey } from '@tanstack/octane-hotkeys'

export const SEARCH_HOTKEY = defineHotkey({
  default: 'Mod+K',
  alternates: ['/', { default: null, mac: 'Mod+Shift+F' }],
})

// In a component
useHotkey(SEARCH_HOTKEY, () => openSearch())

// In a test
expect(formatForDisplay(SEARCH_HOTKEY, { platform: 'mac' })).toBe('⌘ K')
```

A misspelled platform or modifier, an unknown key, and Shift with a symbol in a chord string, such as `Shift+/` for `?`, are type errors where you define the hotkey. `defineHotkey` doesn't accept `null`, `undefined`, or an app hotkey. To check a whole `useHotkeys` entry with its callback and options, use [`defineHotkeyEntry`](#strict-typing-and-reusable-definitions-with-definehotkeyentry). To declare hotkeys that users can rebind, use [`defineAppHotkeys`](./app-hotkeys).

## Handle duplicate hotkeys

Registering the same canonical binding on the same target, scope, and `eventType` logs a console warning in development and runs both callbacks (`Mod+S` and `Meta+S` are identical on macOS). Change this with `conflictBehavior`:

- `'warn'` (default): logs a development warning and keeps both registrations
- `'error'`: throws an error
- `'allow'`: keeps both silently

Two sequences conflict only when all steps match (`['G', 'H']` and `['G', 'S']` do not). Registrations in different [scopes](./hotkeys-provider-and-scopes) never conflict either; when both scopes are active, the [higher-precedence scope](./hotkeys-provider-and-scopes#nested-scopes-win) wins.

## Attach custom metadata with `meta`

`meta` lets you store arbitrary metadata alongside any hotkey registration for later use, whether that is rendering a [cheat sheet or command palette](./cheat-sheet-ui-helpers), driving analytics, attaching icons, or tagging shortcuts for custom UI. It has no effect on key matching, and appears in devtools and registration lists (`useHotkeyRegistrations` and `useAppHotkeyList`).

Out of the box, `HotkeyMeta` includes optional `name`, `description`, and `group` properties:

```tsx
useHotkey('Mod+S', () => save(), {
  meta: { name: 'Save', description: 'Save the document', group: 'File' },
})
```

### Extending `meta` with custom properties

The main power of `meta` is adding your own strongly typed fields via TypeScript declaration merging. Augment `HotkeyMeta` on `@tanstack/octane-hotkeys` anywhere in your project:

```ts
// hotkeys-meta.d.ts (or any TypeScript file in your project)
export {} // Makes this file a module, so it extends the package instead of replacing it

declare module '@tanstack/octane-hotkeys' {
  interface HotkeyMeta {
    icon?: string
    category?: 'navigation' | 'editing' | 'view'
    analyticsId?: string
    hidden?: boolean
  }
}
```

Once declared, your custom properties are type-checked and autocompleted everywhere `meta` is accepted or read, including `useHotkey`, `useHotkeys`, `defineAppHotkeys`, `useHotkeyRegistrations()`, and `useAppHotkeyList()`:

```tsx
useHotkey('Mod+S', () => save(), {
  meta: {
    name: 'Save',
    icon: 'save',
    category: 'editing',
    analyticsId: 'doc.save',
  },
})
```

Augment the adapter package you import from (`@tanstack/octane-hotkeys`), not `@tanstack/hotkeys` directly, so package managers like pnpm resolve the module reliably. Keep `meta` fields primitive (`string`, `number`, `boolean`) so reactive lists re-render cleanly whenever a field changes.

To build help dialogs, grouped shortcut lists, or command palettes from `meta`, see [Cheat Sheets & Command Palettes](./cheat-sheet-ui-helpers).
