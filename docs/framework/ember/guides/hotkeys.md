---
title: Register Hotkeys with useHotkey and useHotkeys in Ember
id: hotkeys
description: Register keyboard shortcuts in Ember with the useHotkey and useHotkeys helpers and the onHotkey modifier. Write chords and sequences, configure options, toggle enabled state, target specific elements, and define platform overrides or alternates.
---

The `useHotkey` template helper registers a keyboard shortcut while it is rendered, and `useHotkeys` registers a list of them. The `onHotkey` and `onHotkeys` modifiers do the same for the element they are attached to. All four accept chords, sequences, and the same set of options. To register shortcuts outside Ember components, see [Hotkey Manager](./hotkey-manager).

## Chords and sequences

Every hotkey is either a single chord or a multi-step sequence:

- **Chord:** keys pressed together (`'Mod+S'`) or a single key (`'Escape'`).
- **Sequence:** chords pressed one after another (`['G', 'H']`), written as an array. In a template, build the array with the `array` helper from `@ember/helper`.

```hbs
{{useHotkey 'Mod+K' this.openSearch}} {{! Mod and K together }}
{{useHotkey (array 'G' 'H') this.goHome}} {{! G, then H }}
```

Every helper, modifier, and option in this guide works with both. For sequence-specific behavior such as timeouts and shared prefixes, see [Sequences](./sequences).

## Register a hotkey

Invoke `useHotkey` in a component's template with a hotkey and a callback:

```gts
import Component from '@glimmer/component'
import { useHotkey } from '@tanstack/ember-hotkeys'

export default class Editor extends Component {
  save = () => saveDocument()

  <template>
    {{useHotkey 'Mod+S' this.save}}
    <textarea></textarea>
  </template>
}
```

`useHotkey` is a template helper, not a JavaScript function you call. Because callbacks read tracked component properties through `this`, your handler always sees the latest state:

```gts
import Component from '@glimmer/component'
import { tracked } from '@glimmer/tracking'
import { on } from '@ember/modifier'
import { useHotkey } from '@tanstack/ember-hotkeys'

export default class Counter extends Component {
  @tracked count = 0
  increment = () => this.count++

  // Always logs the latest count
  logCount = () => console.log(this.count)

  <template>
    {{useHotkey 'Mod+Shift+C' this.logCount}}
    <button type="button" {{on 'click' this.increment}}>
      Count: {{this.count}}
    </button>
  </template>
}
```

Callbacks receive the DOM `KeyboardEvent` and a `context` object describing the matched binding. Because a template helper accepts both chords and sequences, check `context.kind` before reading `context.parsedChord`:

```ts
import type { HotkeyCallback } from '@tanstack/ember-hotkeys'

save: HotkeyCallback = (event, context) => {
  console.log(context.hotkey) // 'Mod+S'
  if (context.kind === 'chord') {
    console.log(context.parsedChord.modifiers) // ['Meta'] on macOS, ['Control'] elsewhere
  }
}
```

Both the hotkey and its options can come from tracked properties or arguments. Updating options edits the existing registration in place, while changing the hotkey or `target` cleanly replaces it. That makes wiring dynamic bindings from user settings or [App (Global) Hotkeys](./app-hotkeys) straightforward:

```gts
import Component from '@glimmer/component'
import { useHotkey } from '@tanstack/ember-hotkeys'
import type { Hotkey } from '@tanstack/ember-hotkeys'

interface EditorSignature {
  Args: { saveHotkey: Hotkey; readOnly: boolean }
}

export default class Editor extends Component<EditorSignature> {
  save = () => saveDocument()

  get canSave() {
    return !this.args.readOnly
  }

  <template>
    {{useHotkey @saveHotkey this.save enabled=this.canSave}}
    <textarea></textarea>
  </template>
}
```

### Optional hotkeys

Passing `undefined`, `null`, or `''` registers nothing, which works well for components with optional shortcut arguments. Switching to a falsy value unregisters the hotkey and hides any hints; passing a valid hotkey later registers it again.

If you want a paused shortcut to stay visible in devtools and cheat sheets, keep the hotkey string defined and pass `enabled=false` instead.

## Write a chord as a string or an object

Most chords are written as strings, which gives you editor autocomplete and Glint compile-time checks for typos, modifier order, and ambiguous `Shift` combinations:

```hbs
{{useHotkey 'Escape' this.close}}
{{useHotkey 'Mod+S' this.save}} {{! Command+S on macOS, Control+S elsewhere }}
{{useHotkey 'Mod+Alt+Shift+K' this.openCommandLog}} {{! Order: Mod or Control, Alt, Shift, Meta }}
{{useHotkey '[KeyW]' this.moveUp}} {{! Physical W position, regardless of layout }}

{{! Type error: Mod must come first }}
{{useHotkey 'Shift+Mod+S' this.saveAs}}
```

Strings type-check against US QWERTY keys by default. To type-check layout-specific characters such as `Ö` or `§`, see [Keyboard Layouts](./keyboard-layouts). For why physical codes like `[KeyW]` use brackets, see [Key Matching & Layouts](../../../guides/key-matching-and-layouts.md#logical-characters-vs-physical-key-positions).

When building a binding from UI state (such as checkboxes for modifiers), pass a `RawHotkeyChord` object instead of concatenating strings. Build it in the template with the `hash` helper from `@ember/helper`, or return it from a getter:

```gts
import Component from '@glimmer/component'
import { hash } from '@ember/helper'
import { useHotkey } from '@tanstack/ember-hotkeys'
import type { RawHotkeyChord } from '@tanstack/ember-hotkeys'

export default class Shortcuts extends Component {
  saveAs = () => saveDocumentAs()
  runAction = () => run()

  get binding(): RawHotkeyChord {
    return { key: settings.key, mod: settings.mod, shift: settings.shift }
  }

  <template>
    {{! Same as 'Mod+Shift+S' }}
    {{useHotkey (hash key='S' mod=true shift=true) this.saveAs}}
    {{useHotkey this.binding this.runAction}}
  </template>
}
```

`key` and `code` accept the same names as a chord string, so type the key in your binding state as `LogicalKey` and the code as `PhysicalKeyCode`. Modifier rules aren't checked for objects: `{ key: '/', shift: true }` compiles, though `'Shift+/'` doesn't. A key typed only as `string`, such as one read from storage, is a type error. Check it against the keys your app offers before you cast it: `validateHotkey` checks how a key is written, not whether it exists, so it accepts names such as `Esc`.

Sequence steps accept strings, objects, or a mix of both (`(array 'G' (hash key='H' shift=true))`). Internally, objects normalize to canonical strings, so `context.hotkey` and devtools report `'Mod+Shift+S'` for `{ key: 'S', mod: true, shift: true }`.

## Options and shared defaults

Pass options as named arguments to `useHotkey` (or `onHotkey`):

```hbs
{{! Toggle once per press, not again and again while the keys are held }}
{{useHotkey 'Mod+B' this.toggleSidebar requireReset=true}}
```

| Option | Default | Description |
| --- | --- | --- |
| `enabled` | `true` | Whether the hotkey fires. Accepts a boolean or a getter function. |
| `target` | `document` | Element, `document`, or `window` where the hotkey listens. Not accepted on `onHotkey`/`onHotkeys`. |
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

See [Sensible Defaults](../../../guides/sensible-defaults.md) for why each default behaves the way it does, and [`EmberHotkeyCommonOptions`](../reference/type-aliases/EmberHotkeyCommonOptions.md) for full type definitions. Named arguments on `useHotkey` accept both `requireReset` and `timeout`, and each applies only to its matching kind.

### Set shared defaults with `createHotkeysScope`

To change defaults across several components, pass default options to `createHotkeysScope` and use the helpers and modifiers it returns. Per-call options always win over scope defaults:

```gts
import Component from '@glimmer/component'
import { array } from '@ember/helper'
import { createHotkeysScope } from '@tanstack/ember-hotkeys'

export default class Editor extends Component {
  hotkeys = createHotkeysScope({
    hotkey: { requireReset: true, timeout: 1500 },
  })
  scrollToTop = () => window.scrollTo({ top: 0 })

  <template>
    {{this.hotkeys.useHotkey (array 'G' 'G') this.scrollToTop}}
  </template>
}
```

Pass `this.hotkeys` to child components (such as `@hotkeys={{this.hotkeys}}`) so they share the same defaults. In shared defaults (and shared `useHotkeys` options), `requireReset` applies only to chords and `timeout` applies only to sequences. `createHotkeysScope` only sets defaults; it does not create or activate a runtime hotkey scope.

## Register multiple hotkeys

Use `useHotkeys` to register an array of `{ hotkey, callback, options? }` definitions in one helper call:

```gts
import Component from '@glimmer/component'
import { useHotkeys } from '@tanstack/ember-hotkeys'
import type { EmberHotkeyDefinition } from '@tanstack/ember-hotkeys'

export default class Editor extends Component {
  shortcuts: Array<EmberHotkeyDefinition> = [
    { hotkey: 'Mod+S', callback: () => save() },
    { hotkey: 'Mod+Enter', callback: () => publish() },
    { hotkey: 'Mod+D', callback: () => duplicate() },
    {
      hotkey: ['G', 'G'],
      callback: () => scrollToTop(),
      options: { timeout: 500 },
    },
  ]

  <template>
    {{useHotkeys this.shortcuts}}
    <textarea></textarea>
  </template>
}
```

Chords and sequences can share the same array. Inside `useHotkeys` callbacks, `context` can be either a chord or a sequence, so check `context.kind` before reading `context.parsedChord`:

```ts
shortcuts: Array<EmberHotkeyDefinition> = [
  {
    hotkey: 'Mod+S',
    callback: (event, context) => {
      if (context.kind === 'chord') {
        console.log(context.parsedChord.modifiers)
      }
    },
  },
]
```

### Share options across the list

Pass shared options as named arguments to `useHotkeys` or `onHotkeys`. Options merge in layers: `createHotkeysScope` defaults first, then shared helper/modifier options, then per-item options:

```gts
import Component from '@glimmer/component'
import { onHotkeys } from '@tanstack/ember-hotkeys'
import type { EmberHotkeyDefinition } from '@tanstack/ember-hotkeys'

export default class RichTextEditor extends Component {
  shortcuts: Array<EmberHotkeyDefinition> = [
    { hotkey: 'Mod+B', callback: () => toggleBold() },
    { hotkey: 'Mod+I', callback: () => toggleItalic() },
    {
      hotkey: 'Mod+Z',
      callback: () => undo(),
      options: { requireReset: false },
    },
  ]

  <template>
    <div contenteditable {{onHotkeys this.shortcuts requireReset=true}}></div>
  </template>
}
```

### Build the list from data

When shortcuts come from component arguments or tracked state whose length can change, compute the array in a getter (or tracked array):

```ts
get shortcuts(): Array<EmberHotkeyDefinition> {
  return this.args.items.map((item) => ({
    hotkey: item.shortcut,
    callback: item.action,
    options: { enabled: item.enabled },
  }))
}
```

`useHotkeys` diffs the array by index and hotkey whenever it updates, adding new entries, removing deleted ones, and re-registering items that moved.

### Strict typing and reusable definitions with `defineHotkeyEntry`

Because an `Array<EmberHotkeyDefinition>` can mix chords and sequences, plain objects in the array accept options for both kinds and leave `context` as a union. Wrap an entry in `defineHotkeyEntry` to restore strict per-hotkey checking (rejecting `timeout` on chords, `requireReset` on sequences, and invalid platform keys, while narrowing `context` automatically), whether inline or extracted into a reusable variable or helper function:

```gts
import Component from '@glimmer/component'
import { defineHotkeyEntry, useHotkeys } from '@tanstack/ember-hotkeys'

const redo = defineHotkeyEntry({
  hotkey: { default: 'Mod+Y', mac: 'Mod+Shift+Z' },
  callback: (event, context) => console.log(context.parsedChord.modifiers),
  options: { requireReset: true }, // `timeout` here would be a type error
})

export default class Editor extends Component {
  shortcuts = [
    redo,
    defineHotkeyEntry({
      hotkey: ['G', 'G'],
      callback: (event, context) => console.log(context.parsedSequence.length),
      options: { timeout: 500 }, // `requireReset` here would be a type error
    }),
    defineHotkeyEntry({ hotkey: 'Mod+S', callback: () => save() }),
  ]

  <template>
    {{useHotkeys this.shortcuts}}
    <textarea></textarea>
  </template>
}
```

`defineHotkeyEntry` returns the definition unchanged at runtime. To mix `defineHotkeyEntry` entries with plain objects in the same array, keep the `Array<EmberHotkeyDefinition>` annotation on the property. To define only the hotkey, use [`defineHotkey`](#define-a-hotkey-once-with-definehotkey).

## Enable and disable hotkeys

When a shortcut belongs to conditional UI like a dialog, render `useHotkey` inside that component so rendering and teardown handle registration automatically.

When the component stays rendered and the shortcut depends on tracked state, pass `enabled`:

```hbs
{{useHotkey 'Mod+S' this.save enabled=this.hasUnsavedChanges}}
```

Toggling `enabled` keeps the hotkey registered and visible in devtools without tearing down listeners.

### Reading external state with an `enabled` getter

If the condition lives outside Ember tracking (such as an imperative editor instance), `enabled` also accepts a function that runs on each keypress:

```gts
export default class Editor extends Component {
  toggleBold = () => editor.toggleBold()
  isEditorFocused = () => editor.hasFocus()

  <template>
    {{useHotkey 'Mod+B' this.toggleBold enabled=this.isEditorFocused}}
  </template>
}
```

Keep getters cheap since they run on every keypress. A getter that throws is treated as `false`. If a getter flips from `false` to `true` during a keypress, a `keydown` hotkey skips that press (while a `keyup` chord still fires on release). Note that UI lists showing `status` reflect the getter's result from their last update.

### Blocking browser defaults while disabled

While a hotkey is disabled or its scope is suspended, it hands the key back to the browser by default, so pressing `Mod+S` opens the browser's Save Page dialog. Set `preventDefault='always'` to keep blocking the browser action even while disabled:

```hbs
{{useHotkey
  'Mod+S'
  this.save
  enabled=this.hasUnsavedChanges
  preventDefault='always'
}}
```

Avoid `'always'` on clipboard or editing chords (`Mod+C`, `Mod+Z`), single-key accessibility shortcuts, and `Tab`. See [Hotkeys that cannot fire leave the key alone](../../../guides/inputs-and-browser-defaults.md#hotkeys-that-cannot-fire-leave-the-key-alone).

> [!NOTE]
> To toggle a group of shortcuts together, use [scopes](./hotkey-manager#activate-a-scope) instead of threading `enabled` through every helper. For single-key shortcuts like `K`, remember WCAG 2.1.4 requires a way to disable or remap them (see [Accessibility](./accessibility)).

## Hotkey targets

Hotkeys listen on `document` by default. To limit a shortcut to one area of the page, attach the `onHotkey` modifier to that element:

```gts
import Component from '@glimmer/component'
import { onHotkey } from '@tanstack/ember-hotkeys'

export default class Panel extends Component {
  close = () => closePanel()

  <template>
    {{! Fires only while the panel or a descendant has focus }}
    <div tabindex="0" {{onHotkey 'Escape' this.close}}>Panel content</div>
  </template>
}
```

The modifier registers the hotkey when the element renders and unregisters it when the element is removed. `onHotkeys` does the same for an array of hotkeys. The `useHotkey` and `useHotkeys` helpers also accept a `target` named argument (an `HTMLElement`, `document`, or `window`).

> [!NOTE]
> An element only receives key events while it or a descendant has focus. Add `tabindex="0"` if the container is not natively focusable.

Passing `null` or `undefined` as `target` registers nothing until an element exists. Only omitting `target` (or passing `document` explicitly) listens on `document`.

When focus is inside a targeted element, its hotkeys run before `document` hotkeys. With the default `stopPropagation: true`, a matching `document` hotkey for the same key will not fire. Sequences attached with `onHotkey` or a `target` advance only on key presses inside that element.

### Target vs. scope

Both limit when a hotkey fires, using different signals:

- **`target` (or `onHotkey`)** filters by DOM focus (which element received the event).
- **`scope`** filters by UI state (which [active scopes](./hotkey-manager#activate-a-scope) are enabled regardless of focus).

A single hotkey can use both together.

## Platform-specific hotkeys and alternates

### Give each platform its own hotkey

`Mod` handles shortcuts that only differ between Command and Control. When operating systems expect completely different keys for the same action (like Redo or Find Next), pass an object with `default` and any platform overrides (`mac`, `windows`, `linux`):

```hbs
{{useHotkey (hash default='Mod+Y' mac='Mod+Shift+Z') this.redo}}
{{! macOS only }}
{{useHotkey (hash default=null mac='Mod+,') this.openPreferences}}
{{useHotkey (hash default='F3' mac='Mod+G') this.findNext}}
```

- `default` is required, and unknown platform keys (such as `macos`) are type errors in TypeScript. In a template, `(hash ...)` reports only the unknown key, not a missing `default`.
- Passing `null` leaves that platform without a hotkey unless `alternates` supplies one.
- Each entry can be a chord or a sequence.

The active entry is chosen using the same platform that resolves `Mod`, and `context.hotkey` reports the resolved entry. [Formatting & Display](./formatting-display) accepts the same object and formats the current platform's binding. To resolve an entry manually, call `resolvePlatformHotkey(hotkey, platform)`.

### Add more hotkeys for one action

To trigger one callback from multiple shortcuts, pass an `alternates` list alongside `default`:

```hbs
{{useHotkey
  (hash default='Space' alternates=(array 'K' 'MediaPlayPause'))
  this.togglePlay
}}
{{useHotkey
  (hash default='Mod+K' alternates=(array '/' (array 'G' 'S')))
  this.openSearch
}}
{{useHotkey
  (hash
    default='Mod+Y'
    mac='Mod+Shift+Z'
    alternates=(array (hash default='Mod+Shift+Z' mac=null))
  )
  this.redo
}}
```

Every resolved alternate is active alongside the primary hotkey and shares its options (`enabled`, `target`, `scope`, `meta`). Keep these rules in mind:

- Each alternate can be a chord, a sequence, or a platform object (without nested `alternates`).
- An array inside `alternates` is a sequence: `alternates=(array 'G' 'P')` adds two single-key alternates, while `alternates=(array (array 'G' 'P'))` adds one `G` then `P` sequence.
- If the bindings mix chords and sequences, check `context.kind` inside the callback; both `requireReset` and `timeout` are accepted and apply to their respective kind.
- An alternate identical to the primary hotkey on the current platform registers only once.

In UI labels, `useFormatForDisplay` shows the primary hotkey by default, or all of them when you pass `alternatesSeparator` (such as `' or '`), while `useFormatForAria` lists every chord. Each registered hotkey appears as its own row in devtools, with alternates badged. To inspect the resolved list in code, call `resolveHotkeys(hotkey, platform)` or `resolveHotkeyAlternates(hotkey, platform)`.

### Define a hotkey once with `defineHotkey`

To use one hotkey in several places, such as a registration, a label, and a test, define it once with `defineHotkey`. It checks the hotkey the way `useHotkey` checks its hotkey, and returns it unchanged. The constant keeps its literal type, so you don't need `as const satisfies PlatformHotkeys`:

```gts
import Component from '@glimmer/component'
import { defineHotkey, useHotkey } from '@tanstack/ember-hotkeys'

export const SEARCH_HOTKEY = defineHotkey({
  default: 'Mod+K',
  alternates: ['/', { default: null, mac: 'Mod+Shift+F' }],
})

export default class SearchButton extends Component {
  openSearch = () => openSearch()

  <template>
    {{useHotkey SEARCH_HOTKEY this.openSearch}}
  </template>
}
```

```ts
// In a test
import { formatForDisplay } from '@tanstack/ember-hotkeys'

expect(formatForDisplay(SEARCH_HOTKEY, { platform: 'mac' })).toBe('⌘ K')
```

A misspelled platform or modifier, an unknown key, and Shift with a symbol in a chord string, such as `Shift+/` for `?`, are type errors where you define the hotkey. `defineHotkey` doesn't accept `null`, `undefined`, or an app hotkey. To check a whole `useHotkeys` entry with its callback and options, use [`defineHotkeyEntry`](#strict-typing-and-reusable-definitions-with-definehotkeyentry). To declare hotkeys that users can rebind, use [`defineAppHotkeys`](./app-hotkeys).

## Handle duplicate hotkeys

Registering the same canonical binding on the same target, scope, and `eventType` logs a console warning in development and runs both callbacks (`Mod+S` and `Meta+S` are identical on macOS). Change this with `conflictBehavior`:

- `'warn'` (default): logs a development warning and keeps both registrations
- `'error'`: throws an error
- `'allow'`: keeps both silently

Two sequences conflict only when all steps match (`['G', 'H']` and `['G', 'S']` do not). Registrations in different [scopes](./hotkey-manager#activate-a-scope) never conflict either; when both scopes are active, the higher-precedence scope wins for overlapping chords and completing sequences.

## Attach custom metadata with `meta`

`meta` lets you store arbitrary metadata alongside any hotkey registration for later use, whether that is rendering a [cheat sheet or command palette](./cheat-sheet-ui-helpers), driving analytics, attaching icons, or tagging shortcuts for custom UI. It has no effect on key matching, and appears in devtools and registration lists (`useHotkeyRegistrations` and `useAppHotkeyList`).

Out of the box, `HotkeyMeta` includes optional `name`, `description`, and `group` properties:

```hbs
{{useHotkey
  'Mod+S'
  this.save
  meta=(hash name='Save' description='Save the document' group='File')
}}
```

### Extending `meta` with custom properties

The main power of `meta` is adding your own strongly typed fields via TypeScript declaration merging. Augment `HotkeyMeta` on `@tanstack/ember-hotkeys` anywhere in your project:

```ts
// hotkeys-meta.d.ts (or any TypeScript file in your project)
export {} // Makes this file a module, so it extends the package instead of replacing it

declare module '@tanstack/ember-hotkeys' {
  interface HotkeyMeta {
    icon?: string
    category?: 'navigation' | 'editing' | 'view'
    analyticsId?: string
    hidden?: boolean
  }
}
```

Once declared, your custom properties are type-checked and autocompleted everywhere `meta` is accepted or read, including `useHotkey`, `useHotkeys`, `onHotkey`, `onHotkeys`, `defineAppHotkeys`, `useHotkeyRegistrations(this)`, and `useAppHotkeyList(this)`:

```hbs
{{useHotkey
  'Mod+S'
  this.save
  meta=(hash
    name='Save'
    icon='save'
    category='editing'
    analyticsId='doc.save'
  )
}}
```

Augment the adapter package you import from (`@tanstack/ember-hotkeys`), not `@tanstack/hotkeys` directly, so package managers like pnpm resolve the module reliably. Keep `meta` fields primitive (`string`, `number`, `boolean`) so reactive lists update cleanly whenever a field changes.

To build help dialogs, grouped shortcut lists, or command palettes from `meta`, see [Cheat Sheets & Command Palettes](./cheat-sheet-ui-helpers).
