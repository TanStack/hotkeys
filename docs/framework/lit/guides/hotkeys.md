---
title: Register Hotkeys with @hotkey and HotkeyController in Lit
id: hotkeys
description: Register keyboard shortcuts in Lit with the @hotkey decorator and HotkeyController. Write chords and sequences, configure options, toggle enabled state, target specific elements, and define platform overrides or alternates.
---

The `@hotkey` decorator registers a keyboard shortcut for a method while its element is connected, and `HotkeyController` does the same for any callback with reactive hotkeys or options. Both accept chords, sequences, and the same set of options. To register shortcuts or activate scopes outside Lit elements, see [Hotkey Manager](./hotkey-manager).

## Chords and sequences

Every hotkey is either a single chord or a multi-step sequence:

- **Chord:** keys pressed together (`'Mod+S'`) or a single key (`'Escape'`).
- **Sequence:** chords pressed one after another (`['G', 'H']`), written as an array.

```ts
@hotkey('Mod+K') // Mod and K together
openSearch() {}

@hotkey(['G', 'H']) // G, then H
goHome() {}
```

Every decorator, controller, and option in this guide works with both. For sequence-specific behavior such as timeouts and shared prefixes, see [Sequences](./sequences).

## Register a hotkey

Decorate the method that handles the shortcut with `@hotkey`:

```ts
import { LitElement, html } from 'lit'
import { customElement } from 'lit/decorators.js'
import { hotkey } from '@tanstack/lit-hotkeys'

@customElement('my-editor')
class MyEditor extends LitElement {
  @hotkey('Mod+S')
  save() {
    saveDocument()
  }

  render() {
    return html`<textarea></textarea>`
  }
}
```

Callbacks receive the DOM `KeyboardEvent` and a `context` object describing the matched binding. Type `context` to match the hotkey (`HotkeyChordCallbackContext` for a chord):

```ts
import type { HotkeyChordCallbackContext } from '@tanstack/lit-hotkeys'

@hotkey('Mod+S')
save(event: KeyboardEvent, context: HotkeyChordCallbackContext) {
  console.log(context.hotkey) // 'Mod+S'
  console.log(context.parsedChord.modifiers) // ['Meta'] on macOS, ['Control'] elsewhere
}
```

The method runs with the element as `this`, so it always reads the element's current properties. `@hotkey` looks up the method on every press, so a subclass that overrides it runs the override. When a subclass also decorates the override with `@hotkey`, the subclass's decorators replace the parent's for that method (`@hotkey('K')` on both registers `K` once, and `@hotkey('J')` on the override moves the method from `K` to `J`; to keep `K` and add `J`, apply both decorators on the override). `@hotkey` supports both standard and legacy decorators, including `#private` methods with standard decorators.

Because decorator arguments are fixed when the class is defined, use `HotkeyController` whenever the hotkey or options change at runtime. Pass getter functions so the controller re-reads them on connection and after each host update. Updating options edits the existing registration in place, while changing the hotkey or `target` cleanly replaces it:

```ts
import { LitElement, html } from 'lit'
import { customElement, property } from 'lit/decorators.js'
import { HotkeyController } from '@tanstack/lit-hotkeys'
import type { Hotkey } from '@tanstack/lit-hotkeys'

@customElement('my-editor')
class MyEditor extends LitElement {
  @property({ attribute: false }) saveHotkey: Hotkey = 'Mod+S'
  @property({ type: Boolean }) readOnly = false

  private saveController = new HotkeyController(
    this,
    () => this.saveHotkey,
    () => this.save(),
    () => ({ enabled: !this.readOnly }),
  )

  save() {
    saveDocument()
  }

  render() {
    return html`<textarea></textarea>`
  }
}
```

Keep any values read by controller getters in `@property` or `@state` fields so changes trigger a host update. When a `HotkeyController` accepts a dynamic `Hotkey` whose kind may be a chord or sequence, check `context.kind` before reading `context.parsedChord`. That makes wiring dynamic bindings from user settings or [App (Global) Hotkeys](./app-hotkeys) straightforward.

### Optional hotkeys

Passing `undefined`, `null`, or `''` to `HotkeyController` registers nothing, which works well for elements with optional shortcut properties. (The `@hotkey` decorator always requires a hotkey.) Switching to a falsy value unregisters the hotkey and hides any hints; passing a valid hotkey later registers it again.

If you want a paused shortcut to stay visible in devtools and cheat sheets, keep the hotkey defined and pass `enabled: false` instead.

## Write a chord as a string or an object

Most chords are written as strings, which gives you editor autocomplete and compile-time checks for typos, modifier order, and ambiguous `Shift` combinations:

```ts
@hotkey('Escape')
close() {}

@hotkey('Mod+S') // Command+S on macOS, Control+S elsewhere
save() {}

@hotkey('Mod+Alt+Shift+K') // Order: Mod or Control, Alt, Shift, Meta
openCommandLog() {}

@hotkey('[KeyW]') // Physical W position, regardless of layout
moveUp() {}

@hotkey('Shift+Mod+S') // Type error: Mod must come first
saveAs() {}

@hotkey('Mod+Meta+S') // Type error: Mod already maps to Meta on macOS
saveCopy() {}
```

Strings type-check against US QWERTY keys by default. To type-check layout-specific characters such as `Ö` or `§`, see [Keyboard Layouts](./keyboard-layouts). For why physical codes like `[KeyW]` use brackets, see [Key Matching & Layouts](../../../guides/key-matching-and-layouts.md#logical-characters-vs-physical-key-positions).

When building a binding from UI state (such as checkboxes for modifiers), pass a `RawHotkeyChord` object instead of concatenating strings:

```ts
@hotkey({ key: 'S', mod: true, shift: true }) // Same as 'Mod+Shift+S'
saveAs() {}

@hotkey({ code: 'KeyW' }) // Same as '[KeyW]'
moveUp() {}

private actionHotkey = new HotkeyController(
  this,
  () => ({
    key: this.binding.key,
    mod: this.binding.mod,
    shift: this.binding.shift,
  }),
  () => this.runAction(),
)
```

`key` and `code` accept the same names as a chord string, so type the key in your binding state as `LogicalKey` and the code as `PhysicalKeyCode`. Modifier rules aren't checked for objects: `{ key: '/', shift: true }` compiles, though `'Shift+/'` doesn't. A key typed only as `string`, such as one read from storage, is a type error. Check it against the keys your app offers before you cast it: `validateHotkey` checks how a key is written, not whether it exists, so it accepts names such as `Esc`.

Sequence steps accept strings, objects, or a mix of both (`['G', { key: 'H', shift: true }]`). Internally, objects normalize to canonical strings, so `context.hotkey` and devtools report `'Mod+Shift+S'` for `{ key: 'S', mod: true, shift: true }`.

## Hotkey options

Pass an options object as the second argument to `@hotkey`, or as the fourth argument (or getter) to `HotkeyController`:

```ts
// Toggle once per press, not again and again while the keys are held
@hotkey('Mod+B', { requireReset: true })
toggleSidebar() {}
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

See [Sensible Defaults](../../../guides/sensible-defaults.md) for why each default behaves the way it does, and [`HotkeyControllerOptions`](../reference/type-aliases/HotkeyControllerOptions.md) for full type definitions. TypeScript enforces `requireReset` (chords only) and `timeout` (sequences only) per `@hotkey` or `HotkeyController` call; if a hotkey's kind is only known at runtime, only shared options are accepted.

Lit has no provider component for app-wide defaults, so pass options to each hotkey or reuse a shared options object (see [Share options across hotkeys](#share-options-across-hotkeys)).

## Register multiple hotkeys

Decorate one method for each hotkey on the element:

```ts
@customElement('my-editor')
class MyEditor extends LitElement {
  @hotkey('Mod+S')
  save() {}

  @hotkey('Mod+Enter')
  publish() {}

  @hotkey('Mod+D')
  duplicate() {}

  @hotkey(['G', 'G'], { timeout: 500 })
  scrollToTop() {}
}
```

Chords and sequences can sit side by side on the same element.

### Share options across hotkeys

Keep options shared by several hotkeys in one typed object and pass or spread it on each hotkey:

```ts
import type { HotkeyControllerChordOptions } from '@tanstack/lit-hotkeys'

const toggle: HotkeyControllerChordOptions = { requireReset: true }

@customElement('my-editor')
class MyEditor extends LitElement {
  @hotkey('Mod+B', toggle)
  toggleBold() {}

  @hotkey('Mod+I', toggle)
  toggleItalic() {}

  @hotkey('Mod+U', { ...toggle, meta: { name: 'Underline' } })
  toggleUnderline() {}
}
```

### Build hotkeys from dynamic data

Each decorator and `HotkeyController` registers one hotkey. When the list of shortcuts changes at runtime, manage a map of `HotkeyController` instances. Creating a controller on a connected element registers it immediately; removing one requires calling `controller.dispose()`, which unregisters the hotkey and removes the controller from the host (Lit's `removeController` alone leaves the registration active):

```ts
import { LitElement } from 'lit'
import { customElement } from 'lit/decorators.js'
import { HotkeyController } from '@tanstack/lit-hotkeys'
import type { Hotkey } from '@tanstack/lit-hotkeys'

@customElement('tool-palette')
class ToolPalette extends LitElement {
  private tools = new Map<string, HotkeyController>()

  addTool(id: string, binding: Hotkey, run: () => void) {
    this.removeTool(id)
    this.tools.set(id, new HotkeyController(this, binding, run))
  }

  removeTool(id: string) {
    this.tools.get(id)?.dispose()
    this.tools.delete(id)
  }
}
```

Every Lit controller in `@tanstack/lit-hotkeys` provides `dispose()` for early cleanup.

## Enable and disable hotkeys

When a shortcut belongs to conditional UI like a dialog, register it on that element so connecting and disconnecting handle registration automatically.

When the element stays connected and the shortcut depends on state, pass `enabled` from a `HotkeyController` options getter:

```ts
private saveHotkey = new HotkeyController(
  this,
  'Mod+S',
  () => this.save(),
  () => ({ enabled: this.hasUnsavedChanges }),
)
```

Toggling `enabled` keeps the hotkey registered and visible in devtools without tearing down listeners.

### Reading external state with an `enabled` getter

If the condition lives outside Lit (such as an imperative editor instance), `enabled` also accepts a function that runs on each keypress, so it works with `@hotkey` too:

```ts
@hotkey('Mod+B', { enabled: () => editor.hasFocus() })
toggleBold() {
  editor.toggleBold()
}
```

Keep getters cheap since they run on every keypress. A getter that throws is treated as `false`. If a getter flips from `false` to `true` during a keypress, a `keydown` hotkey skips that press (while a `keyup` chord still fires on release). Note that UI lists showing `status` reflect the getter's result from their last update.

### Blocking browser defaults while disabled

While a hotkey is disabled or its scope is suspended, it hands the key back to the browser by default, so pressing `Mod+S` opens the browser's Save Page dialog. Set `preventDefault: 'always'` to keep blocking the browser action even while disabled:

```ts
private saveHotkey = new HotkeyController(
  this,
  'Mod+S',
  () => this.save(),
  () => ({
    enabled: this.hasUnsavedChanges,
    preventDefault: 'always',
  }),
)
```

Avoid `'always'` on clipboard/editing chords (`Mod+C`, `Mod+Z`), single-key accessibility shortcuts, and `Tab`. See [Hotkeys that cannot fire leave the key alone](../../../guides/inputs-and-browser-defaults.md#hotkeys-that-cannot-fire-leave-the-key-alone).

> [!NOTE]
> To toggle a group of shortcuts together, use [scopes](./hotkey-manager#activate-a-scope) instead of threading `enabled` through every controller. For single-key shortcuts like `K`, remember WCAG 2.1.4 requires a way to disable or remap them (see [Accessibility](./accessibility)).

## Hotkey targets

Hotkeys listen on `document` by default. Pass a DOM element, `document`, or `window` as `target` to limit a shortcut to one area of the page. For an element inside your shadow DOM, read a Lit ref inside a `HotkeyController` options getter:

```ts
import { LitElement, html } from 'lit'
import { customElement } from 'lit/decorators.js'
import { createRef, ref } from 'lit/directives/ref.js'
import { HotkeyController } from '@tanstack/lit-hotkeys'

@customElement('my-panel')
class MyPanel extends LitElement {
  private panel = createRef<HTMLDivElement>()

  // Fires only while the panel or a descendant has focus
  private closeHotkey = new HotkeyController(
    this,
    'Escape',
    () => this.closePanel(),
    () => ({ target: this.panel.value }),
  )

  render() {
    return html`<div ${ref(this.panel)} tabindex="0">Panel content</div>`
  }
}
```

> [!NOTE]
> An element only receives key events while it or a descendant has focus. Add `tabindex="0"` if the container is not natively focusable.

Passing `null` or `undefined` registers nothing until an element exists. Only omitting `target` (or passing `document` explicitly) listens on `document`.

When focus is inside a targeted element (including inside a Lit shadow root), its hotkeys run before `document` hotkeys. With the default `stopPropagation: true`, a matching `document` hotkey for the same key will not fire. Sequences with a `target` advance only on key presses inside that element.

### Elements rendered outside the host

`HotkeyController` re-reads its options getter when its host connects and after each update of its own host element. That means `createRef()` works when the target element renders inside the same Lit element, but misses a target rendered conditionally inside another element whose updates do not re-render the host.

When another element owns the target, store that element in a reactive `@state()` property (updated via a custom event or callback when the target mounts or unmounts), call `this.requestUpdate()` when it changes, or register the `HotkeyController` directly inside the child element that renders the target.

### Target vs. scope

Both limit when a hotkey fires, using different signals:

- **`target`** filters by DOM focus (which element received the event).
- **`scope`** filters by UI state (which [scopes](./hotkey-manager#activate-a-scope) are active regardless of focus).

A single hotkey can use both together.

## Platform-specific hotkeys and alternates

### Give each platform its own hotkey

`Mod` handles shortcuts that only differ between Command and Control. When operating systems expect completely different keys for the same action (like Redo or Find Next), pass an object with `default` and any platform overrides (`mac`, `windows`, `linux`):

```ts
@hotkey({ default: 'Mod+Y', mac: 'Mod+Shift+Z' })
redo() {}

@hotkey({ default: null, mac: 'Mod+,' }) // macOS only
openPreferences() {}

@hotkey({ default: 'F3', mac: 'Mod+G' })
findNext() {}
```

- `default` is required, and unknown platform keys (such as `macos`) are type errors.
- Passing `null` leaves that platform without a hotkey unless `alternates` supplies one.
- Each entry can be a chord or a sequence.

The active entry is chosen using the same platform that resolves `Mod`, and `context.hotkey` reports the resolved entry. [Formatting & Display](./formatting-display) accepts the same object and formats the current platform's binding. To resolve an entry manually, call `resolvePlatformHotkey(hotkey, platform)`.

### Add more hotkeys for one action

To trigger one callback from multiple shortcuts, pass an `alternates` list alongside `default`:

```ts
@hotkey({ default: 'Space', alternates: ['K', 'MediaPlayPause'] })
togglePlay() {}

@hotkey({ default: 'Mod+K', alternates: ['/', ['G', 'S']] })
openSearch() {}

@hotkey({
  default: 'Mod+Y',
  mac: 'Mod+Shift+Z',
  alternates: [{ default: 'Mod+Shift+Z', mac: null }], // Secondary redo on Windows/Linux
})
redo() {}
```

Every resolved alternate is active alongside the primary hotkey and shares its options (`enabled`, `target`, `scope`, `meta`). Keep these rules in mind:

- Each alternate can be a chord, a sequence, or a platform object (without nested `alternates`).
- An array inside `alternates` is a sequence: `alternates: ['G', 'P']` adds two single-key alternates, while `alternates: [['G', 'P']]` adds one `G` then `P` sequence.
- If the bindings mix chords and sequences, check `context.kind` inside the callback; both `requireReset` and `timeout` are accepted and apply to their respective kind.
- An alternate identical to the primary hotkey on the current platform registers only once.

In UI labels, `FormatForDisplayController` shows the primary hotkey by default, or all of them when you pass `alternatesSeparator` (such as `' or '`), while `FormatForAriaController` lists every chord. Each registered hotkey appears as its own row in devtools, with alternates badged. To inspect the resolved list in code, call `resolveHotkeys(hotkey, platform)` or `resolveHotkeyAlternates(hotkey, platform)`.

### Define a hotkey once with `defineHotkey`

To use one hotkey in several places, such as a registration, a label, and a test, define it once with `defineHotkey`. It checks the hotkey the way `@hotkey` checks its hotkey, and returns it unchanged. The constant keeps its literal type, so you don't need `as const satisfies PlatformHotkeys`:

```ts
import { defineHotkey, formatForDisplay, hotkey } from '@tanstack/lit-hotkeys'

export const SEARCH_HOTKEY = defineHotkey({
  default: 'Mod+K',
  alternates: ['/', { default: null, mac: 'Mod+Shift+F' }],
})

// In an element
@hotkey(SEARCH_HOTKEY)
openSearch() {}

// In a test
expect(formatForDisplay(SEARCH_HOTKEY, { platform: 'mac' })).toBe('⌘ K')
```

A misspelled platform or modifier, an unknown key, and Shift with a symbol in a chord string, such as `Shift+/` for `?`, are type errors where you define the hotkey. `defineHotkey` doesn't accept `null`, `undefined`, or an app hotkey. To declare hotkeys that users can rebind, use [`defineAppHotkeys`](./app-hotkeys).

## Handle duplicate hotkeys

Registering the same canonical binding on the same target, scope, and `eventType` logs a console warning in development and runs both callbacks (`Mod+S` and `Meta+S` are identical on macOS). Change this with `conflictBehavior`:

- `'warn'` (default): logs a development warning and keeps both registrations
- `'error'`: throws an error
- `'allow'`: keeps both silently

Two sequences conflict only when all steps match (`['G', 'H']` and `['G', 'S']` do not). Registrations in different [scopes](./hotkey-manager#activate-a-scope) never conflict either; when both scopes are active, the higher-precedence scope handles overlapping chords and sequences that complete in both.

## Attach custom metadata with `meta`

`meta` lets you store arbitrary metadata alongside any hotkey registration for later use, whether that is rendering a [cheat sheet or command palette](./cheat-sheet-ui-helpers), driving analytics, attaching icons, or tagging shortcuts for custom UI. It has no effect on key matching, and appears in devtools and registration lists (`HotkeyRegistrationsController` and `AppHotkeysController`).

Out of the box, `HotkeyMeta` includes optional `name`, `description`, and `group` properties:

```ts
@hotkey('Mod+S', {
  meta: { name: 'Save', description: 'Save the document', group: 'File' },
})
save() {}
```

### Extending `meta` with custom properties

The main power of `meta` is adding your own strongly typed fields via TypeScript declaration merging. Augment `HotkeyMeta` on `@tanstack/lit-hotkeys` anywhere in your project:

```ts
// hotkeys-meta.d.ts (or any TypeScript file in your project)
export {} // Makes this file a module, so it extends the package instead of replacing it

declare module '@tanstack/lit-hotkeys' {
  interface HotkeyMeta {
    icon?: string
    category?: 'navigation' | 'editing' | 'view'
    analyticsId?: string
    hidden?: boolean
  }
}
```

Once declared, your custom properties are type-checked and autocompleted everywhere `meta` is accepted or read, including `@hotkey`, `HotkeyController`, `defineAppHotkeys`, `HotkeyRegistrationsController`, and `AppHotkeysController`:

```ts
@hotkey('Mod+S', {
  meta: {
    name: 'Save',
    icon: 'save',
    category: 'editing',
    analyticsId: 'doc.save',
  },
})
save() {}
```

Augment the adapter package you import from (`@tanstack/lit-hotkeys`), not `@tanstack/hotkeys` directly, so package managers like pnpm resolve the module reliably. Keep `meta` fields primitive (`string`, `number`, `boolean`) so reactive lists re-render cleanly whenever a field changes.

To build help dialogs, grouped shortcut lists, or command palettes from `meta`, see [Cheat Sheets & Command Palettes](./cheat-sheet-ui-helpers).
