---
title: Register Hotkeys with injectHotkey and injectHotkeys in Angular
id: hotkeys
description: Register keyboard shortcuts in Angular with injectHotkey and injectHotkeys. Write chords and sequences, configure options from signals, toggle enabled state, target specific elements, and define platform overrides or alternates.
---

`injectHotkey` registers a keyboard shortcut for as long as the component that injects it exists, and `injectHotkeys` registers a list of them. Both functions accept chords, sequences, and the same set of options. To register shortcuts outside Angular components, see [Hotkey Manager](./hotkey-manager).

## Chords and sequences

Every hotkey is either a single chord or a multi-step sequence:

- **Chord:** keys pressed together (`'Mod+S'`) or a single key (`'Escape'`).
- **Sequence:** chords pressed one after another (`['G', 'H']`), written as an array.

```ts
injectHotkey('Mod+K', () => this.openSearch()) // Mod and K together
injectHotkey(['G', 'H'], () => this.goHome()) // G, then H
```

Every function and option in this guide works with both. For sequence-specific behavior such as timeouts and shared prefixes, see [Sequences](./sequences).

## Register a hotkey

Pass a hotkey and a callback to `injectHotkey` inside an injection context, such as a constructor or field initializer:

```ts
import { Component } from '@angular/core'
import { injectHotkey } from '@tanstack/angular-hotkeys'

@Component({
  selector: 'app-editor',
  template: `<textarea></textarea>`,
})
export class EditorComponent {
  constructor() {
    injectHotkey('Mod+S', () => this.saveDocument())
  }

  saveDocument() {
    // ...
  }
}
```

The callback reads signals when it runs, so your handler always sees current values without manual subscriptions:

```ts
import { Component, signal } from '@angular/core'
import { injectHotkey } from '@tanstack/angular-hotkeys'

@Component({
  selector: 'app-counter',
  template: `<button (click)="count.set(count() + 1)">Count: {{ count() }}</button>`,
})
export class CounterComponent {
  readonly count = signal(0)

  constructor() {
    // Always logs the latest count
    injectHotkey('Mod+Shift+C', () => console.log(this.count()))
  }
}
```

Callbacks receive the DOM `KeyboardEvent` and a `context` object describing the matched binding:

```ts
injectHotkey('Mod+S', (event, context) => {
  console.log(context.hotkey) // 'Mod+S'
  console.log(context.parsedChord.modifiers) // ['Meta'] on macOS, ['Control'] elsewhere
})
```

Both the hotkey and its options can react to signals by passing getter functions. Updating options edits the existing registration in place, while changing the hotkey or `target` cleanly replaces it. That makes wiring dynamic bindings from user settings or [App (Global) Hotkeys](./app-hotkeys) straightforward:

```ts
import { Component, input } from '@angular/core'
import { injectHotkey } from '@tanstack/angular-hotkeys'
import type { Hotkey } from '@tanstack/angular-hotkeys'

@Component({
  selector: 'app-editor',
  template: `<textarea></textarea>`,
})
export class EditorComponent {
  readonly saveHotkey = input.required<Hotkey>()
  readonly readOnly = input(false)

  constructor() {
    injectHotkey(
      () => this.saveHotkey(),
      () => this.save(),
      () => ({ enabled: !this.readOnly() }),
    )
  }

  save() {
    // ...
  }
}
```

A plain options object is read once when the component is created. Pass a getter function (or an object with property getters) whenever options depend on signals.

### Optional hotkeys

Passing `undefined`, `null`, or `''` registers nothing, which works well for components with optional shortcut inputs. Switching to a falsy value unregisters the hotkey and hides any hints; passing a valid hotkey later registers it again.

If you want a paused shortcut to stay visible in devtools and cheat sheets, keep the hotkey string defined and pass `enabled: false` instead.

## Write a chord as a string or an object

Most chords are written as strings, which gives you editor autocomplete and compile-time checks for typos, modifier order, and ambiguous `Shift` combinations:

```ts
injectHotkey('Escape', () => this.close())
injectHotkey('Mod+S', () => this.save()) // Command+S on macOS, Control+S elsewhere
injectHotkey('Mod+Alt+Shift+K', () => this.openCommandLog()) // Order: Mod or Control, Alt, Shift, Meta
injectHotkey('[KeyW]', () => this.moveUp()) // Physical W position, regardless of layout

injectHotkey('Shift+Mod+S', () => this.saveAs()) // Type error: Mod must come first
injectHotkey('Mod+Meta+S', () => this.saveAs()) // Type error: Mod already maps to Meta on macOS
```

Strings type-check against US QWERTY keys by default. To type-check layout-specific characters such as `Ö` or `§`, see [Keyboard Layouts](./keyboard-layouts). For why physical codes like `[KeyW]` use brackets, see [Key Matching & Layouts](../../../guides/key-matching-and-layouts.md#logical-characters-vs-physical-key-positions).

When building a binding from UI state (such as checkboxes for modifiers), pass a `RawHotkeyChord` object instead of concatenating strings:

```ts
injectHotkey({ key: 'S', mod: true, shift: true }, () => this.saveAs()) // Same as 'Mod+Shift+S'
injectHotkey({ code: 'KeyW' }, () => this.moveUp()) // Same as '[KeyW]'

injectHotkey(
  () => {
    const { key, mod, shift } = this.binding()
    return { key, mod, shift }
  },
  () => this.runAction(),
)
```

`key` and `code` accept the same names as a chord string, so type the key in your binding state as `LogicalKey` and the code as `PhysicalKeyCode`. Modifier rules aren't checked for objects: `{ key: '/', shift: true }` compiles, though `'Shift+/'` doesn't. A key typed only as `string`, such as one read from storage, is a type error. Check it against the keys your app offers before you cast it: `validateHotkey` checks how a key is written, not whether it exists, so it accepts names such as `Esc`.

Sequence steps accept strings, objects, or a mix of both (`['G', { key: 'H', shift: true }]`). Internally, objects normalize to canonical strings, so `context.hotkey` and devtools report `'Mod+Shift+S'` for `{ key: 'S', mod: true, shift: true }`.

## Options and shared defaults

Pass an options object (or getter returning one) as the third argument to `injectHotkey`:

```ts
// Send with Enter from the message box. Shift+Enter still adds a line.
injectHotkey('Enter', () => this.send(), { target: this.messageBox })
```

| Option | Default | Description |
| --- | --- | --- |
| `enabled` | `true` | Whether the hotkey fires. Accepts a boolean or a getter function. |
| `target` | `document` | Element, `ElementRef`, signal of either (such as `viewChild`), `document`, or `window` where the hotkey listens. |
| `preventDefault` | `true` | Prevents the browser's default action. `'always'` keeps blocking while disabled or suspended. |
| `stopPropagation` | `true` | Stops the event from reaching outer listeners. |
| `ignoreInputs` | `'auto'` | Protects text fields and interactive controls. See [Inputs & Browser Behavior](../../../guides/inputs-and-browser-defaults.md). |
| `ignoreDefaultPrevented` | `false` | Skips events already prevented by another listener. See [UI Libraries & Overlays](../../../guides/ui-libraries-and-overlays.md). |
| `eventType` | `'keydown'` | Fires on `'keydown'` or `'keyup'`. |
| `capture` | `false` | Runs in the capture phase before widget handlers inside `target`. |
| `requireReset` | `false` | Chords only. Fires once per press instead of repeating while held. |
| `timeout` | `1000` | Sequences only. Milliseconds allowed between steps. |
| `conflictBehavior` | `'warn'` | How duplicate registrations are handled (`'warn'`, `'error'`, or `'allow'`). |
| `scope` | Nearest provider | The [scope](./provide-hotkeys-and-scopes) this hotkey belongs to. |
| `platform` | Detected | Override `'mac'`, `'windows'`, or `'linux'` for `Mod` resolution (useful in tests and SSR). |
| `meta` | None | Arbitrary metadata (`name`, `description`, `group`, or custom fields). See [Attach custom metadata with `meta`](#attach-custom-metadata-with-meta). |

See [Sensible Defaults](../../../guides/sensible-defaults.md) for why each default behaves the way it does, and [`InjectHotkeyOptions`](../reference/type-aliases/InjectHotkeyOptions.md) for full type definitions. TypeScript enforces `requireReset` (chords only) and `timeout` (sequences only) per `injectHotkey` call; if a hotkey's kind is only known at runtime, only shared options are accepted.

### Set shared defaults with `provideHotkeys`

To change defaults across your app or a component subtree, pass `defaultOptions` to `provideHotkeys`. Call-site options always win over provider defaults:

```ts
import { ApplicationConfig } from '@angular/core'
import { provideHotkeys } from '@tanstack/angular-hotkeys'

export const appConfig: ApplicationConfig = {
  providers: [
    provideHotkeys({
      defaultOptions: { hotkey: { requireReset: true, timeout: 1500 } },
    }),
  ],
}
```

In shared defaults (and shared `injectHotkeys` options), `requireReset` applies only to chords and `timeout` applies only to sequences. See [provideHotkeys & Scopes](./provide-hotkeys-and-scopes) for nested overrides.

## Register multiple hotkeys

Use `injectHotkeys` to register an array of `{ hotkey, callback, options? }` definitions in one call:

```ts
import { Component } from '@angular/core'
import { injectHotkeys } from '@tanstack/angular-hotkeys'

@Component({
  selector: 'app-editor',
  template: `<textarea></textarea>`,
})
export class EditorComponent {
  constructor() {
    injectHotkeys([
      { hotkey: 'Mod+S', callback: () => this.save() },
      { hotkey: 'Mod+Enter', callback: () => this.publish() },
      { hotkey: 'Mod+D', callback: () => this.duplicate() },
      { hotkey: ['G', 'G'], callback: () => this.scrollToTop(), options: { timeout: 500 } },
    ])
  }
}
```

Chords and sequences can share the same array. Inside `injectHotkeys` callbacks, `context` can be either a chord or a sequence, so check `context.kind` before reading `context.parsedChord`:

```ts
injectHotkeys([
  {
    hotkey: 'Mod+S',
    callback: (event, context) => {
      if (context.kind === 'chord') console.log(context.parsedChord.modifiers)
    },
  },
])
```

### Share options across the list

Pass shared options as the second argument. Options merge in layers: provider defaults first, then shared `injectHotkeys` options, then per-item options:

```ts
import { Component, ElementRef, viewChild } from '@angular/core'
import { injectHotkeys } from '@tanstack/angular-hotkeys'

@Component({
  selector: 'app-rich-text-editor',
  template: `<div #editor contenteditable></div>`,
})
export class RichTextEditorComponent {
  private readonly editor = viewChild<ElementRef<HTMLDivElement>>('editor')

  constructor() {
    injectHotkeys(
      () => [
        { hotkey: 'Mod+B', callback: () => this.toggleBold() },
        { hotkey: 'Mod+I', callback: () => this.toggleItalic() },
        {
          hotkey: 'Mod+Z',
          callback: () => this.undo(),
          options: { enabled: this.canUndo() },
        },
      ],
      { target: this.editor },
    )
  }
}
```

### Build the list from dynamic data

Because a component constructor runs once, pass a getter function that reads signals whenever your shortcuts come from dynamic data whose length can change:

```ts
import { Component, input } from '@angular/core'
import { injectHotkeys } from '@tanstack/angular-hotkeys'

@Component({
  selector: 'app-menu-shortcuts',
  template: ``,
})
export class MenuShortcutsComponent {
  readonly items = input.required<Array<MenuItem>>()

  constructor() {
    injectHotkeys(() =>
      this.items().map((item) => ({
        hotkey: item.shortcut,
        callback: item.action,
        options: { enabled: item.enabled },
      })),
    )
  }
}
```

`injectHotkeys` diffs the array by index and hotkey whenever the signal changes, adding new entries, removing deleted ones, and re-registering items that moved.

### Strict typing and reusable definitions with `defineHotkeyEntry`

Because an `injectHotkeys([...])` array can mix chords and sequences, plain objects in the array accept options for both kinds and leave `context` as a union. Wrap an entry in `defineHotkeyEntry` to restore strict per-hotkey checking (rejecting `timeout` on chords, `requireReset` on sequences, and invalid platform keys, while narrowing `context` automatically), whether inline or extracted into a reusable variable or helper function:

```ts
import { Component } from '@angular/core'
import { defineHotkeyEntry, injectHotkeys } from '@tanstack/angular-hotkeys'

const redo = defineHotkeyEntry({
  hotkey: { default: 'Mod+Y', mac: 'Mod+Shift+Z' },
  callback: (event, context) => console.log(context.parsedChord.modifiers),
  options: { requireReset: true }, // `timeout` here would be a type error
})

@Component({
  selector: 'app-editor',
  template: `<textarea></textarea>`,
})
export class EditorComponent {
  constructor() {
    injectHotkeys([
      redo,
      defineHotkeyEntry({
        hotkey: ['G', 'G'],
        callback: (event, context) => console.log(context.parsedSequence.length),
        options: { timeout: 500 }, // `requireReset` here would be a type error
      }),
      { hotkey: 'Mod+S', callback: () => this.save() },
    ])
  }
}
```

`defineHotkeyEntry` returns the definition unchanged at runtime, and you can mix it freely with plain objects in the same array. As in the array itself, the hotkey and options inside `defineHotkeyEntry` are values, not getters; for a reactive list, pass a getter for the whole array to `injectHotkeys`. To define only the hotkey, use [`defineHotkey`](#define-a-hotkey-once-with-definehotkey).

## Enable and disable hotkeys

When a shortcut belongs to conditional UI like a dialog, call `injectHotkey` inside that component so creation and destruction handle registration automatically.

When the component stays created and the shortcut depends on state, pass `enabled` from an options getter:

```ts
injectHotkey('Mod+S', () => this.save(), () => ({
  enabled: this.hasUnsavedChanges(),
}))
```

Toggling `enabled` keeps the hotkey registered and visible in devtools without tearing down listeners.

### Reading external state with an `enabled` getter

If the condition lives outside Angular signals (such as an imperative editor instance), `enabled` also accepts a function that runs on each keypress:

```ts
injectHotkey('Mod+B', () => editor.toggleBold(), {
  enabled: () => editor.hasFocus(),
})
```

Keep getters cheap since they run on every keypress. A getter that throws is treated as `false`. If a getter flips from `false` to `true` during a keypress, a `keydown` hotkey skips that press (while a `keyup` chord still fires on release). Note that UI lists showing `status` reflect the getter's result from their last update.

### Blocking browser defaults while disabled

While a hotkey is disabled or its scope is suspended, it hands the key back to the browser by default, so pressing `Mod+S` opens the browser's Save Page dialog. Set `preventDefault: 'always'` to keep blocking the browser action even while disabled:

```ts
injectHotkey('Mod+S', () => this.save(), () => ({
  enabled: this.hasUnsavedChanges(),
  preventDefault: 'always',
}))
```

Avoid `'always'` on clipboard/editing chords (`Mod+C`, `Mod+Z`), single-key accessibility shortcuts, and `Tab`. See [Hotkeys that cannot fire leave the key alone](../../../guides/inputs-and-browser-defaults.md#hotkeys-that-cannot-fire-leave-the-key-alone).

> [!NOTE]
> To toggle a group of shortcuts together, use [scopes](./provide-hotkeys-and-scopes) instead of threading `enabled` through every registration. For single-key shortcuts like `K`, remember WCAG 2.1.4 requires a way to disable or remap them (see [Accessibility](./accessibility)).

## Hotkey targets

Hotkeys listen on `document` by default. Pass a `viewChild` signal, `ElementRef`, DOM element, `document`, or `window` as `target` to limit a shortcut to one area of the page:

```ts
import { Component, ElementRef, viewChild } from '@angular/core'
import { injectHotkey } from '@tanstack/angular-hotkeys'

@Component({
  selector: 'app-panel',
  template: `<div #panel tabindex="0">Panel content</div>`,
})
export class PanelComponent {
  private readonly panel = viewChild<ElementRef<HTMLDivElement>>('panel')

  constructor() {
    // Fires only while the panel or a descendant has focus
    injectHotkey('Escape', () => this.closePanel(), { target: this.panel })
  }
}
```

> [!NOTE]
> An element only receives key events while it or a descendant has focus. Add `tabindex="0"` if the container is not natively focusable.

`injectHotkey` tracks the signal, so it registers once the element renders (even inside an `@if` block) and updates if the element changes. Passing `null`, `undefined`, or a signal of either registers nothing until an element exists, including when returned from an options getter (`() => ({ target: this.panel()?.nativeElement })`). Only omitting `target` (or passing `document` explicitly) listens on `document`.

When focus is inside a targeted element, its hotkeys run before `document` hotkeys. With the default `stopPropagation: true`, a matching `document` hotkey for the same key will not fire. Sequences with a `target` advance only on key presses inside that element.

### Target vs. scope

Both limit when a hotkey fires, using different signals:

- **`target`** filters by DOM focus (which element received the event).
- **`scope`** filters by UI state (which [provider scopes](./provide-hotkeys-and-scopes#scopes-and-targets) are active regardless of focus).

A single hotkey can use both together.

## Platform-specific hotkeys and alternates

### Give each platform its own hotkey

`Mod` handles shortcuts that only differ between Command and Control. When operating systems expect completely different keys for the same action (like Redo or Find Next), pass an object with `default` and any platform overrides (`mac`, `windows`, `linux`):

```ts
injectHotkey({ default: 'Mod+Y', mac: 'Mod+Shift+Z' }, () => this.redo())
injectHotkey({ default: null, mac: 'Mod+,' }, () => this.openPreferences()) // macOS only
injectHotkey({ default: 'F3', mac: 'Mod+G' }, () => this.findNext())
```

- `default` is required, and unknown platform keys (such as `macos`) are type errors.
- Passing `null` leaves that platform without a hotkey unless `alternates` supplies one.
- Each entry can be a chord or a sequence.

The active entry is chosen using the same platform that resolves `Mod`, and `context.hotkey` reports the resolved entry. [Formatting & Display](./formatting-display) accepts the same object and formats the current platform's binding. To resolve an entry manually, call `resolvePlatformHotkey(hotkey, platform)`.

### Add more hotkeys for one action

To trigger one callback from multiple shortcuts, pass an `alternates` list alongside `default`:

```ts
injectHotkey({ default: 'Space', alternates: ['K', 'MediaPlayPause'] }, () => this.togglePlay())
injectHotkey({ default: 'Mod+K', alternates: ['/', ['G', 'S']] }, () => this.openSearch())
injectHotkey(
  {
    default: 'Mod+Y',
    mac: 'Mod+Shift+Z',
    alternates: [{ default: 'Mod+Shift+Z', mac: null }], // Secondary redo on Windows/Linux
  },
  () => this.redo(),
)
```

Every resolved alternate is active alongside the primary hotkey and shares its options (`enabled`, `target`, `scope`, `meta`). Keep these rules in mind:

- Each alternate can be a chord, a sequence, or a platform object (without nested `alternates`).
- An array inside `alternates` is a sequence: `alternates: ['G', 'P']` adds two single-key alternates, while `alternates: [['G', 'P']]` adds one `G` then `P` sequence.
- If the bindings mix chords and sequences, check `context.kind` inside the callback; both `requireReset` and `timeout` are accepted and apply to their respective kind.
- An alternate identical to the primary hotkey on the current platform registers only once.

In UI labels, `injectFormatForDisplay` shows the primary hotkey by default, or all of them when you pass `alternatesSeparator` (such as `' or '`), while `injectFormatForAria` lists every chord. Each registered hotkey appears as its own row in devtools, with alternates badged. To inspect the resolved list in code, call `resolveHotkeys(hotkey, platform)` or `resolveHotkeyAlternates(hotkey, platform)`.

### Define a hotkey once with `defineHotkey`

To use one hotkey in several places, such as a registration, a label, and a test, define it once with `defineHotkey`. It checks the hotkey the way `injectHotkey` checks its hotkey, and returns it unchanged. The constant keeps its literal type, so you don't need `as const satisfies PlatformHotkeys`:

```ts
import { defineHotkey, formatForDisplay, injectHotkey } from '@tanstack/angular-hotkeys'

export const SEARCH_HOTKEY = defineHotkey({
  default: 'Mod+K',
  alternates: ['/', { default: null, mac: 'Mod+Shift+F' }],
})

// In a component
injectHotkey(SEARCH_HOTKEY, () => this.openSearch())

// In a test
expect(formatForDisplay(SEARCH_HOTKEY, { platform: 'mac' })).toBe('⌘ K')
```

A misspelled platform or modifier, an unknown key, and Shift with a symbol in a chord string, such as `Shift+/` for `?`, are type errors where you define the hotkey. `defineHotkey` doesn't accept `null`, `undefined`, or an app hotkey. To check a whole `injectHotkeys` entry with its callback and options, use [`defineHotkeyEntry`](#strict-typing-and-reusable-definitions-with-definehotkeyentry). To declare hotkeys that users can rebind, use [`defineAppHotkeys`](./app-hotkeys).

## Handle duplicate hotkeys

Registering the same canonical binding on the same target, scope, and `eventType` logs a console warning in development and runs both callbacks (`Mod+S` and `Meta+S` are identical on macOS). Change this with `conflictBehavior`:

- `'warn'` (default): logs a development warning and keeps both registrations
- `'error'`: throws an error
- `'allow'`: keeps both silently

Two sequences conflict only when all steps match (`['G', 'H']` and `['G', 'S']` do not). Registrations in different [scopes](./provide-hotkeys-and-scopes) never conflict either; when both scopes are active, the [higher-precedence scope](./provide-hotkeys-and-scopes#nested-scopes-win) wins.

## Attach custom metadata with `meta`

`meta` lets you store arbitrary metadata alongside any hotkey registration for later use, whether that is rendering a [cheat sheet or command palette](./cheat-sheet-ui-helpers), driving analytics, attaching icons, or tagging shortcuts for custom UI. It has no effect on key matching, and appears in devtools and registration lists (`injectHotkeyRegistrations` and `injectAppHotkeyList`).

Out of the box, `HotkeyMeta` includes optional `name`, `description`, and `group` properties:

```ts
injectHotkey('Mod+S', () => this.save(), {
  meta: { name: 'Save', description: 'Save the document', group: 'File' },
})
```

### Extending `meta` with custom properties

The main power of `meta` is adding your own strongly typed fields via TypeScript declaration merging. Augment `HotkeyMeta` on `@tanstack/angular-hotkeys` anywhere in your project:

```ts
// hotkeys-meta.d.ts (or any TypeScript file in your project)
export {} // Makes this file a module, so it extends the package instead of replacing it

declare module '@tanstack/angular-hotkeys' {
  interface HotkeyMeta {
    icon?: string
    category?: 'navigation' | 'editing' | 'view'
    analyticsId?: string
    hidden?: boolean
  }
}
```

Once declared, your custom properties are type-checked and autocompleted everywhere `meta` is accepted or read, including `injectHotkey`, `injectHotkeys`, `defineAppHotkeys`, `injectHotkeyRegistrations()`, and `injectAppHotkeyList()`:

```ts
injectHotkey('Mod+S', () => this.save(), {
  meta: {
    name: 'Save',
    icon: 'save',
    category: 'editing',
    analyticsId: 'doc.save',
  },
})
```

Augment the adapter package you import from (`@tanstack/angular-hotkeys`), not `@tanstack/hotkeys` directly, so package managers like pnpm resolve the module reliably. Keep `meta` fields primitive (`string`, `number`, `boolean`) so reactive lists update cleanly whenever a field changes.

To build help dialogs, grouped shortcut lists, or command palettes from `meta`, see [Cheat Sheets & Command Palettes](./cheat-sheet-ui-helpers).
