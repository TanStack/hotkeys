---
title: Register Hotkeys with JavaScript
id: hotkeys
description: Register keyboard shortcuts with getHotkeyManager().register in plain JavaScript. Write chords and sequences, configure options, toggle enabled state, target specific elements, and define platform overrides or alternates.
---

`getHotkeyManager().register` registers a keyboard shortcut and returns a handle that updates or removes it. It accepts chords, sequences, and the options in this guide. For everything else the manager does, such as scopes and reading registrations, see [Hotkey Manager](./hotkey-manager).

## Chords and sequences

Every hotkey is either a single chord or a multi-step sequence:

- **Chord:** keys pressed together (`'Mod+S'`) or a single key (`'Escape'`).
- **Sequence:** chords pressed one after another (`['G', 'H']`), written as an array.

```ts
import { getHotkeyManager } from '@tanstack/hotkeys'

const manager = getHotkeyManager()

manager.register('Mod+K', () => openSearch()) // Mod and K together
manager.register(['G', 'H'], () => goHome()) // G, then H
```

Every option in this guide works with both. For sequence-specific behavior such as timeouts and shared prefixes, see [Sequences](./sequences).

## Register a hotkey

Pass a hotkey and a callback to `register`:

```ts
import { getHotkeyManager } from '@tanstack/hotkeys'

const handle = getHotkeyManager().register('Mod+S', () => saveDocument())
```

The registration stays active until you call `handle.unregister()`. Unregister it when the UI it belongs to goes away.

Callbacks receive the DOM `KeyboardEvent` and a `context` object describing the matched binding. TypeScript types `context` from the hotkey you pass, so a chord's callback can read `context.parsedChord`:

```ts
getHotkeyManager().register('Mod+S', (event, context) => {
  console.log(context.hotkey) // 'Mod+S'
  console.log(context.parsedChord.modifiers) // ['Meta'] on macOS, ['Control'] elsewhere
})
```

When you write the callback separately, type `context` as `HotkeyChordCallbackContext` for a chord or `HotkeySequenceCallbackContext` for a sequence.

### Change a registration later

The manager reads the hotkey and options once, when you call `register`. Use the handle to change the registration afterward:

```ts
const handle = getHotkeyManager().register('Mod+S', () => saveDocument())

handle.setOptions({ preventDefault: false }) // Merges into the existing options
handle.callback = () => saveDraft() // Replaces the callback in place
handle.trigger() // Runs the callback now, as a command palette entry would
handle.unregister() // Removes the registration
```

The handle has these members:

- `callback`: the function that runs. Assign a new one to replace it without registering again.
- `setOptions(options)`: merges new options into the registration. Listeners and sequence progress stay in place.
- `trigger(event?)`: runs the callback without a key press and returns whether it ran. It checks only `enabled`, not scopes or focus.
- `unregister()`: removes the registration.
- `id`: the registration's ID, as it appears in `manager.registrations`.
- `isActive`: `true` while the registration exists, and `false` after `unregister()` or when nothing was registered.

To use a different hotkey, call `unregister()` and register the new one. `setOptions` does not move a registration to another `target`, so do the same to change the target.

### Optional hotkeys

`register` needs a hotkey. When a binding is optional, such as a shortcut a user can clear in settings, check it before you register:

```ts
import { getHotkeyManager } from '@tanstack/hotkeys'
import type { Hotkey } from '@tanstack/hotkeys'

function registerSave(binding: Hotkey | null) {
  return binding ? getHotkeyManager().register(binding, () => save()) : null
}
```

If you want a paused shortcut to stay visible in devtools and cheat sheets, keep it registered and set `enabled: false` instead.

## Write a chord as a string or an object

Most chords are written as strings, which gives you editor autocomplete and compile-time checks for typos, modifier order, and ambiguous `Shift` combinations:

```ts
manager.register('Escape', () => close())
manager.register('Mod+S', () => save()) // Command+S on macOS, Control+S elsewhere
manager.register('Mod+Alt+Shift+K', () => openCommandLog()) // Order: Mod or Control, Alt, Shift, Meta
manager.register('[KeyW]', () => moveUp()) // Physical W position, regardless of layout

manager.register('Shift+Mod+S', () => saveAs()) // Type error: Mod must come first
manager.register('Mod+Meta+S', () => saveAs()) // Type error: Mod already maps to Meta on macOS
```

Strings type-check against US QWERTY keys by default. To type-check layout-specific characters such as `Ö` or `§`, see [Keyboard Layouts](./keyboard-layouts). For why physical codes like `[KeyW]` use brackets, see [Key Matching & Layouts](../../../guides/key-matching-and-layouts.md#logical-characters-vs-physical-key-positions).

When building a binding from UI state (such as checkboxes for modifiers), pass a `RawHotkeyChord` object instead of concatenating strings:

```ts
manager.register({ key: 'S', mod: true, shift: true }, () => saveAs()) // Same as 'Mod+Shift+S'
manager.register({ code: 'KeyW' }, () => moveUp()) // Same as '[KeyW]'

manager.register(
  { key: binding.key, mod: binding.mod, shift: binding.shift },
  () => runAction(),
)
```

`key` and `code` accept the same names as a chord string, so type the key in your binding state as `LogicalKey` and the code as `PhysicalKeyCode`. Modifier rules aren't checked for objects: `{ key: '/', shift: true }` compiles, though `'Shift+/'` doesn't. A key typed only as `string`, such as one read from storage, is a type error. Check it against the keys your app offers before you cast it: `validateHotkey` checks how a key is written, not whether it exists, so it accepts names such as `Esc`.

Sequence steps accept strings, objects, or a mix of both (`['G', { key: 'H', shift: true }]`). Internally, objects normalize to canonical strings, so `context.hotkey` and devtools report `'Mod+Shift+S'` for `{ key: 'S', mod: true, shift: true }`.

## Hotkey options

Pass an options object as the third argument to `register`:

```ts
// Toggle once per press, not again and again while the keys are held
manager.register('Mod+B', () => toggleSidebar(), { requireReset: true })
```

| Option | Default | Description |
| --- | --- | --- |
| `enabled` | `true` | Whether the hotkey fires. Accepts a boolean or a getter function. |
| `target` | `document` | Element, `document`, or `window` where the hotkey listens. |
| `preventDefault` | `true` | Prevents the browser's default action. `'always'` keeps blocking while disabled or suspended. |
| `stopPropagation` | `true` | Stops the event from reaching outer listeners. |
| `ignoreInputs` | `'auto'` | Protects text fields and interactive controls. See [Inputs & Browser Behavior](../../../guides/inputs-and-browser-defaults.md). |
| `ignoreDefaultPrevented` | `false` | Skips events already prevented by another listener. See [UI Libraries & Overlays](../../../guides/ui-libraries-and-overlays.md). |
| `eventType` | `'keydown'` | Fires on `'keydown'` or `'keyup'`. |
| `capture` | `false` | Runs in the capture phase before widget handlers inside `target`. |
| `requireReset` | `false` | Chords only. Fires once per press instead of repeating while held. |
| `timeout` | `1000` | Sequences only. Milliseconds allowed between steps. |
| `conflictBehavior` | `'warn'` | How duplicate registrations are handled (`'warn'`, `'error'`, or `'allow'`). |
| `scope` | `'global'` | The [scope](./hotkey-manager#activate-a-scope) this hotkey belongs to. |
| `platform` | Detected | Override `'mac'`, `'windows'`, or `'linux'` for `Mod` resolution (useful in tests and SSR). |
| `meta` | None | Arbitrary metadata (`name`, `description`, `group`, or custom fields). See [Attach custom metadata with `meta`](#attach-custom-metadata-with-meta). |

See [Sensible Defaults](../../../guides/sensible-defaults.md) for why each default behaves the way it does, and [`HotkeyOptions`](../../../reference/interfaces/HotkeyOptions.md) for full type definitions. TypeScript enforces `requireReset` (chords only) and `timeout` (sequences only) per `register` call. For a hotkey typed as `Hotkey`, whose kind is known only at runtime, TypeScript accepts both and each applies to its own kind. `context` is then either kind, so check `context.kind` before reading `context.parsedChord`.

There are no app-wide default options. Pass options to each hotkey, or reuse a shared options object (see [Share options across hotkeys](#share-options-across-hotkeys)).

## Register multiple hotkeys

Call `register` once for each hotkey, and keep the handles in an array so you can remove them together:

```ts
import { getHotkeyManager } from '@tanstack/hotkeys'

const manager = getHotkeyManager()

const handles = [
  manager.register('Mod+S', () => save()),
  manager.register('Mod+Enter', () => publish()),
  manager.register('Mod+D', () => duplicate()),
  manager.register(['G', 'G'], () => scrollToTop(), { timeout: 500 }),
]

// When the editor closes
handles.forEach((handle) => handle.unregister())
```

Chords and sequences can be registered side by side.

### Share options across hotkeys

Keep options shared by several hotkeys in one typed object and pass or spread it on each hotkey:

```ts
import { getHotkeyManager } from '@tanstack/hotkeys'
import type { HotkeyChordOptions } from '@tanstack/hotkeys'

const manager = getHotkeyManager()
const editor = document.querySelector<HTMLElement>('#editor')
const editorOptions: HotkeyChordOptions = { target: editor, requireReset: true }

const handles = [
  manager.register('Mod+B', () => toggleBold(), editorOptions),
  manager.register('Mod+I', () => toggleItalic(), editorOptions),
  manager.register('Mod+U', () => toggleUnderline(), {
    ...editorOptions,
    meta: { name: 'Underline' },
  }),
]
```

Type a shared object as `HotkeyChordOptions` for chords, `HotkeySequenceOptions` for sequences, or `HotkeyOptions` when it is used with both.

### Build hotkeys from dynamic data

When the list of shortcuts changes at runtime, keep the handles in a `Map` keyed by your own IDs. Unregister the old handle before you register a replacement:

```ts
import { getHotkeyManager } from '@tanstack/hotkeys'
import type { Hotkey, HotkeyRegistrationHandle } from '@tanstack/hotkeys'

const tools = new Map<string, HotkeyRegistrationHandle>()

function addTool(id: string, binding: Hotkey, run: () => void) {
  removeTool(id)
  tools.set(id, getHotkeyManager().register(binding, run))
}

function removeTool(id: string) {
  tools.get(id)?.unregister()
  tools.delete(id)
}
```

## Enable and disable hotkeys

When a shortcut belongs to conditional UI like a dialog, register it when the UI opens and unregister it when the UI closes.

When the UI stays on the page and the shortcut depends on state, pass `enabled` and update it with `setOptions`:

```ts
const saveHotkey = getHotkeyManager().register('Mod+S', () => save(), {
  enabled: false,
})

function onDocumentChange(hasUnsavedChanges: boolean) {
  saveHotkey.setOptions({ enabled: hasUnsavedChanges })
}
```

Toggling `enabled` keeps the hotkey registered and visible in devtools without tearing down listeners.

### Reading external state with an `enabled` getter

`enabled` also accepts a function that runs on each keypress, so the hotkey always reads current state without `setOptions` calls:

```ts
getHotkeyManager().register('Mod+B', () => editor.toggleBold(), {
  enabled: () => editor.hasFocus(),
})
```

Keep getters cheap since they run on every keypress. A getter that throws is treated as `false`. If a getter flips from `false` to `true` during a keypress, a `keydown` hotkey skips that press (while a `keyup` chord still fires on release). A getter's result changing does not notify `manager.registrations` subscribers, so a list that shows `status` reflects the getter's result as of the last registration change. Call `setOptions({ enabled })` with a boolean when a list must update right away.

### Blocking browser defaults while disabled

While a hotkey is disabled or its scope is suspended, it hands the key back to the browser by default, so pressing `Mod+S` opens the browser's Save Page dialog. Set `preventDefault: 'always'` to keep blocking the browser action even while disabled:

```ts
getHotkeyManager().register('Mod+S', () => save(), {
  enabled: () => hasUnsavedChanges,
  preventDefault: 'always',
})
```

Avoid `'always'` on clipboard and editing chords (`Mod+C`, `Mod+Z`), single-key accessibility shortcuts, and `Tab`. See [Hotkeys that cannot fire leave the key alone](../../../guides/inputs-and-browser-defaults.md#hotkeys-that-cannot-fire-leave-the-key-alone).

> [!NOTE]
> To toggle a group of shortcuts together, use [scopes](./hotkey-manager#activate-a-scope) instead of updating `enabled` on every handle. For single-key shortcuts like `K`, remember WCAG 2.1.4 requires a way to disable or remap them (see [Accessibility](./accessibility)).

## Hotkey targets

Hotkeys listen on `document` by default. Pass a DOM element, `document`, or `window` as `target` to limit a shortcut to one area of the page:

```html
<div id="panel" tabindex="0">Panel content</div>
```

```ts
const panel = document.querySelector<HTMLElement>('#panel')

// Fires only while the panel or a descendant has focus
getHotkeyManager().register('Escape', () => closePanel(), { target: panel })
```

> [!NOTE]
> An element only receives key events while it or a descendant has focus. Add `tabindex="0"` if the container is not natively focusable.

A `null` target, such as a `querySelector` that found nothing, registers nothing and returns a handle whose `isActive` is `false`. Omitting `target` (or passing `undefined` or `document`) listens on `document`.

When focus is inside a targeted element, its hotkeys run before `document` hotkeys. With the default `stopPropagation: true`, a matching `document` hotkey for the same key will not fire. Sequences with a `target` advance only on key presses inside that element.

### Elements that appear later

The manager listens on the element you pass when you register. If the element is created later, register once it exists. If your code replaces the element with a new one, unregister and register again with the new element, because `setOptions` does not move a registration to another target:

```ts
let closeHotkey: HotkeyRegistrationHandle | undefined

function showPanel(panel: HTMLElement) {
  closeHotkey?.unregister()
  closeHotkey = getHotkeyManager().register('Escape', () => closePanel(), {
    target: panel,
  })
}

function hidePanel() {
  closeHotkey?.unregister()
  closeHotkey = undefined
}
```

### Target vs. scope

Both limit when a hotkey fires, using different signals:

- **`target`** filters by DOM focus (which element received the event).
- **`scope`** filters by UI state (which [scopes](./hotkey-manager#activate-a-scope) are active regardless of focus).

A single hotkey can use both together.

## Platform-specific hotkeys and alternates

### Give each platform its own hotkey

`Mod` handles shortcuts that only differ between Command and Control. When operating systems expect completely different keys for the same action (like Redo or Find Next), pass an object with `default` and any platform overrides (`mac`, `windows`, `linux`):

```ts
manager.register({ default: 'Mod+Y', mac: 'Mod+Shift+Z' }, () => redo())
manager.register({ default: null, mac: 'Mod+,' }, () => openPreferences()) // macOS only
manager.register({ default: 'F3', mac: 'Mod+G' }, () => findNext())
```

- `default` is required, and unknown platform keys (such as `macos`) are type errors.
- Passing `null` leaves that platform without a hotkey unless `alternates` supplies one. On that platform, `register` returns an inactive handle.
- Each entry can be a chord or a sequence.

The active entry is chosen using the same platform that resolves `Mod`, and `context.hotkey` reports the resolved entry. The manager picks the entry when you register, so passing a new `platform` to `setOptions` does not change it. [Formatting & Display](./formatting-display) accepts the same object and formats the current platform's binding. To resolve an entry manually, call `resolvePlatformHotkey(hotkey, platform)`.

### Add more hotkeys for one action

To trigger one callback from multiple shortcuts, pass an `alternates` list alongside `default`:

```ts
manager.register({ default: 'Space', alternates: ['K', 'MediaPlayPause'] }, () =>
  togglePlay(),
)
manager.register({ default: 'Mod+K', alternates: ['/', ['G', 'S']] }, () =>
  openSearch(),
)
manager.register(
  {
    default: 'Mod+Y',
    mac: 'Mod+Shift+Z',
    alternates: [{ default: 'Mod+Shift+Z', mac: null }], // Secondary redo on Windows and Linux
  },
  () => redo(),
)
```

Every resolved alternate is active alongside the primary hotkey and shares its options (`enabled`, `target`, `scope`, `meta`). One handle controls them all: `setOptions`, `callback`, and `unregister` apply to every alternate. Keep these rules in mind:

- Each alternate can be a chord, a sequence, or a platform object (without nested `alternates`).
- An array inside `alternates` is a sequence: `alternates: ['G', 'P']` adds two single-key alternates, while `alternates: [['G', 'P']]` adds one `G` then `P` sequence.
- If the bindings mix chords and sequences, check `context.kind` inside the callback. Both `requireReset` and `timeout` are accepted and apply to their respective kind.
- An alternate identical to the primary hotkey on the current platform registers only once.

In UI labels, `formatForDisplay` shows the primary hotkey by default, or all of them when you pass `alternatesSeparator` (such as `' or '`), while `formatForAria` lists every chord. Each resolved hotkey is its own registration in `manager.registrations`, and its own row in devtools with alternates badged. An alternate's registration names the first one in `alternateOf`. To inspect the resolved list in code, call `resolveHotkeys(hotkey, platform)` or `resolveHotkeyAlternates(hotkey, platform)`.

### Define a hotkey once with `hotkey`

To use one hotkey in several places, such as a registration, a label, and a test, define it once with `hotkey`. It checks the hotkey the way `register` checks its hotkey, and returns it unchanged. The constant keeps its literal type, so you don't need `as const satisfies PlatformHotkeys`:

```ts
import { formatForDisplay, getHotkeyManager, hotkey } from '@tanstack/hotkeys'

export const SEARCH_HOTKEY = hotkey({
  default: 'Mod+K',
  alternates: ['/', { default: null, mac: 'Mod+Shift+F' }],
})

// In your app
getHotkeyManager().register(SEARCH_HOTKEY, () => openSearch())

// In a test
expect(formatForDisplay(SEARCH_HOTKEY, { platform: 'mac' })).toBe('⌘ K')
```

A misspelled platform or modifier, an unknown key, and Shift with a symbol in a chord string, such as `Shift+/` for `?`, are type errors where you define the hotkey. `hotkey` doesn't accept `null`, `undefined`, or an app hotkey. To declare hotkeys that users can rebind, use [`defineAppHotkeys`](./app-hotkeys).

## Handle duplicate hotkeys

Registering the same canonical binding on the same target, scope, and `eventType` logs a console warning in development and runs both callbacks (`Mod+S` and `Meta+S` are identical on macOS). Change this with `conflictBehavior`:

- `'warn'` (default): logs a development warning and keeps both registrations
- `'error'`: throws an error from `register`
- `'allow'`: keeps both silently

Two sequences conflict only when all steps match (`['G', 'H']` and `['G', 'S']` do not). Registrations in different [scopes](./hotkey-manager#activate-a-scope) never conflict either. When both scopes are active, the higher-precedence scope handles overlapping chords and sequences that complete in both.

## Attach custom metadata with `meta`

`meta` lets you store arbitrary metadata alongside any hotkey registration for later use, whether that is rendering a [cheat sheet or command palette](./cheat-sheet-ui-helpers), driving analytics, attaching icons, or tagging shortcuts for custom UI. It has no effect on key matching, and appears in devtools and in `manager.registrations`.

Out of the box, `HotkeyMeta` includes optional `name`, `description`, and `group` properties:

```ts
getHotkeyManager().register('Mod+S', () => save(), {
  meta: { name: 'Save', description: 'Save the document', group: 'File' },
})
```

### Extending `meta` with custom properties

Add your own typed fields to `meta` with TypeScript declaration merging. Augment `HotkeyMeta` on `@tanstack/hotkeys` anywhere in your project:

```ts
// hotkeys-meta.d.ts (or any TypeScript file in your project)
export {} // Makes this file a module, so it extends the package instead of replacing it

declare module '@tanstack/hotkeys' {
  interface HotkeyMeta {
    icon?: string
    category?: 'navigation' | 'editing' | 'view'
    analyticsId?: string
    hidden?: boolean
  }
}
```

Once declared, your custom properties are type-checked and autocompleted everywhere `meta` is accepted or read, including `register`, `setOptions`, `defineAppHotkeys`, and the registrations in `manager.registrations`:

```ts
getHotkeyManager().register('Mod+S', () => save(), {
  meta: {
    name: 'Save',
    icon: 'save',
    category: 'editing',
    analyticsId: 'doc.save',
  },
})
```

Keep `meta` fields primitive (`string`, `number`, `boolean`). A new `meta` object with a changed primitive field notifies `manager.registrations` subscribers, while editing the object in place does not.

To build help dialogs, grouped shortcut lists, or command palettes from `meta`, see [Cheat Sheets & Command Palettes](./cheat-sheet-ui-helpers).
