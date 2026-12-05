---
title: Register Hotkeys with @hotkey and HotkeyController in Lit
id: hotkeys
description: Register keyboard shortcuts in Lit with the @hotkey decorator and HotkeyController. Write chords and sequences, set options, turn hotkeys on and off, and listen on one element.
---

The `@hotkey` decorator registers a keyboard shortcut for a method while its element is connected. `HotkeyController` does the same for any callback, and accepts a hotkey and options that change. Both take the same hotkeys and options. To register hotkeys outside Lit elements, use the [hotkey manager](./hotkey-manager).

## Chords and sequences

A hotkey is one of these kinds:

- A **chord** is keys pressed together, such as `'Mod+S'`, or a single key, such as `'Escape'`.
- A **sequence** is chords pressed one after another, such as `['G', 'H']`. Write it as an array of chords.

```ts
@hotkey('Mod+K') // Mod and K together
openSearch() {}

@hotkey(['G', 'H']) // G, then H
goHome() {}
```

Every decorator, controller, and option in this guide accepts both kinds, and most examples use chords. [Sequences](./sequences) covers how sequences match, the time allowed between steps, and sequences that start with the same chord.

## Register a hotkey

Decorate the method that handles the hotkey with `@hotkey`:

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

The method receives the `KeyboardEvent` and a context object. Type the context to match the hotkey, `HotkeyChordCallbackContext` for a chord:

```ts
@hotkey('Mod+S')
save(event: KeyboardEvent, context: HotkeyChordCallbackContext) {
  console.log(context.hotkey) // 'Mod+S'
  console.log(context.parsedChord.modifiers) // ['Meta'] on macOS, ['Control'] elsewhere
}
```

The method runs with the element as `this`, so it reads the element's current properties. The decorator looks the method up each time the hotkey fires, so a subclass that overrides it runs the override. When the subclass also puts `@hotkey` on the override, the subclass's hotkeys replace the parent's for that method: `@hotkey('K')` on both registers K once, and `@hotkey('J')` on the override moves the method from K to J. To keep K and add J, put both on the override. `@hotkey` works with standard and legacy decorators. With standard decorators, it also works on `#private` methods.

Decorator arguments are fixed when the class is defined. When the hotkey or its options change, use `HotkeyController` and pass them as functions. The controller reads them when the element connects and after each update. When only the options change, it updates the existing registration. When the hotkey or its `target` changes, it replaces the registration:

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

Keep the values the functions read in reactive properties, so a change triggers an update. A controller callback receives `HotkeyCallbackContext`, which can belong to either kind of hotkey, so check `context.kind` before reading `context.parsedChord`.

That makes it straightforward to register a hotkey the user chose, such as one from the [hotkey recorder](./custom-hotkey-recording). To let users change hotkeys across your app and save their choices, see [App Hotkeys](./app-hotkeys).

### Optional hotkeys

A hotkey of `undefined`, `null`, or `''` registers nothing in `HotkeyController`, so an element can take an optional shortcut. The `@hotkey` decorator always needs a hotkey. When the hotkey changes to one of these values, its registration is removed. When it changes back to a hotkey, it registers again. Hints for no hotkey are hidden.

To keep a hotkey registered, and listed in devtools and cheat sheets, but stop it from firing, set `enabled: false` instead.

### Write a chord as a string or an object

Write most chords as strings. Your editor autocompletes them, and TypeScript rejects a string that isn't a valid chord:

```ts
@hotkey('Escape')
close() {}

@hotkey('Mod+S') // Command+S on macOS, Control+S elsewhere
save() {}

@hotkey('Mod+Alt+Shift+K') // Modifiers in order: Mod or Control, Alt, Shift, Meta
openCommandLog() {}

@hotkey('[KeyW]') // The W position, whatever the layout types there
moveUp() {}

@hotkey('Shift+Mod+S') // Type error: Mod comes first
saveAs() {}
```

TypeScript accepts the printable keys of a US QWERTY keyboard. To bind a key that other layouts type, such as `Ö` or `§`, register those layouts. See [Keyboard Layouts](./keyboard-layouts).

To build a chord from data, such as a form with a checkbox for each modifier, write it as a `RawHotkeyChord` object:

```ts
@hotkey({ key: 'S', mod: true, shift: true }) // Same as 'Mod+Shift+S'
saveAs() {}

@hotkey({ code: 'KeyW' }) // Same as '[KeyW]'
moveUp() {}

private actionHotkey = new HotkeyController(
  this,
  () => ({ key: this.binding.key, mod: this.binding.mod, shift: this.binding.shift }),
  () => this.runAction(),
)
```

Sequence steps can be strings, objects, or a mix:

```ts
@hotkey(['G', { key: 'H', shift: true }])
goToHistory() {}
```

Every chord and sequence step registers as a string, so `context.hotkey` shows `'Mod+Shift+S'` for the first object above. [Match a key's position instead](../../../guides/sensible-defaults.md#match-a-keys-position-instead) explains codes such as `[KeyW]`.

### Give each platform its own hotkey

`Mod` covers a shortcut that differs only by the Command or Control key. When platforms use different keys for one action, pass an object keyed by platform:

```ts
@hotkey({ default: 'Mod+Y', mac: 'Mod+Shift+Z' })
redo() {}

@hotkey({ default: null, mac: 'Mod+,' }) // macOS only
openPreferences() {}

@hotkey({ default: 'F3', mac: 'Mod+G' })
findNext() {}
```

- Give a `default` and name only the platforms that differ: `mac`, `windows`, or `linux`. An object without a `default` is a type error. So is any other key, such as `macos`.
- `null` leaves a platform without that hotkey. Nothing registers there, unless the object lists [alternates](#add-more-hotkeys-for-one-action) for the platform.
- Each entry is a chord or a sequence, so an array inside the object is still a sequence.

The entry is chosen by the same platform that resolves `Mod`. `context.hotkey` reports the entry that registered. The [devtools](../../../devtools) list the entry of each platform. The [display formatters](./formatting-display) accept the same object and format the entry for their platform. To read the entry yourself, call `resolvePlatformHotkey(hotkey, platform)`.

### Add more hotkeys for one action

To fire one callback from more than one hotkey, list the others in `alternates`:

```ts
@hotkey({ default: 'Space', alternates: ['K', 'MediaPlayPause'] })
togglePlay() {}

@hotkey({ default: 'Mod+K', alternates: ['/', ['G', 'S']] })
openSearch() {}

@hotkey({
  default: 'Mod+Y',
  mac: 'Mod+Shift+Z',
  alternates: [{ default: 'Mod+Shift+Z', mac: null }], // not on macOS
})
redo() {}
```

- Every alternate that has a hotkey on the platform is active together with the first hotkey. Options such as `enabled` and `target` apply to all of them.
- An alternate is a chord, a sequence, or an object with a `default` and platforms. The object resolves the same way as the first hotkey. An alternate can't have `alternates` of its own.
- An array in the list is a sequence. `alternates: ['G', 'P']` is two alternates, G or P. `alternates: [['G', 'P']]` is one alternate, G then P.
- When the hotkeys mix chords and sequences, the callback's `context` can be either kind, so check `context.kind`. Both `requireReset` and `timeout` are then accepted, and each applies to the hotkeys of its kind.
- An alternate equal to the first hotkey on a platform registers once.

`context.hotkey` reports the hotkey that fired. The [display formatters](./formatting-display) show the first hotkey, or every hotkey when you pass `alternatesSeparator`, such as `' or '`. The `aria-keyshortcuts` formatter lists every chord. To read the hotkeys yourself, call `resolveHotkeys(hotkey, platform)`, which returns every hotkey for the platform with the one labels show first. `resolveHotkeyAlternates(hotkey, platform)` returns the ones after it, such as for keycaps next to a label. Each hotkey that registers is its own registration, so the [devtools](../../../devtools) show one row for each and mark the rows after the first as alternates.

## Hotkey options

Pass options as the decorator's second argument, or the controller's fourth:

```ts
// Submit with Enter, even while focus is in a text field
@hotkey('Enter', { ignoreInputs: false })
submit() {}
```

| Option | Default | Description |
| --- | --- | --- |
| `enabled` | `true` | Whether the hotkey responds to key presses. See [Enable and disable hotkeys](#enable-and-disable-hotkeys). |
| `target` | `document` | Where the hotkey listens. See [Hotkey targets](#hotkey-targets). |
| `preventDefault` | `true` | Stops the browser's own action, such as the Save dialog for `Mod+S`. `'always'` also stops it while the hotkey can't fire. |
| `stopPropagation` | `true` | Stops the key press from reaching other listeners |
| `ignoreInputs` | `'auto'` | Skips key presses that type in a text field or operate a focused control. See [Typing in inputs does not trigger shortcuts](../../../guides/sensible-defaults.md#typing-in-inputs-does-not-trigger-shortcuts). |
| `ignoreDefaultPrevented` | `false` | Skips a key press that another listener already handled with `preventDefault()`, such as a component library's dialog closing on Escape. See [Component libraries that handle the same keys](../../../guides/sensible-defaults.md#component-libraries-that-handle-the-same-keys). |
| `eventType` | `'keydown'` | Fires on `'keydown'` or `'keyup'` |
| `capture` | `false` | Runs before the keyboard handlers of elements inside the target. See [Hotkeys run after the page's own handlers](../../../guides/sensible-defaults.md#hotkeys-run-after-the-pages-own-handlers). |
| `requireReset` | `false` | Chords only. Fires once per press instead of again on each automatic repeat while the key is held. |
| `timeout` | `1000` | Sequences only. Milliseconds allowed between steps. |
| `conflictBehavior` | `'warn'` | What happens when the same hotkey is already registered. See [Handle duplicate hotkeys](#handle-duplicate-hotkeys). |
| `scope` | `'global'` | The scope the hotkey belongs to. See [Add scopes](../quick-start#add-scopes-optional). |
| `platform` | Detected | The platform that decides what `Mod` means: `'mac'`, `'windows'`, or `'linux'`. Useful in tests. |
| `meta` | None | A name, a description, and a group. See [Describe hotkeys with `meta`](#describe-hotkeys-with-meta). |

The defaults suit most hotkeys. [Sensible Defaults](../../../guides/sensible-defaults.md) explains why each one was chosen and when to change it. The [`HotkeyControllerOptions` reference](../reference/type-aliases/HotkeyControllerOptions.md) lists the types.

Lit has no provider for app-wide defaults, so pass options to each hotkey. To give several hotkeys the same options, share an options object. See [Share options](#share-options).

### Chord and sequence options

Most options apply to both kinds of hotkey. `requireReset` applies only to chords, and `timeout` only to sequences. The decorator's option types follow the hotkey you pass, so TypeScript rejects options for the other kind:

```ts
@hotkey('Escape', { requireReset: true }) // OK
close() {}

@hotkey(['G', 'G'], { timeout: 500 }) // OK
scrollToTop() {}

@hotkey('Escape', { timeout: 500 }) // Type error
cancel() {}
```

When the kind isn't known until runtime, such as a `Hotkey` loaded from settings, the decorator accepts only the options that both kinds share.

## Register multiple hotkeys

Decorate one method for each hotkey. Each decorator registers its own hotkey:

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

### Share options

Keep options that several hotkeys share in one object. Pass it to each hotkey, or spread it to add more options:

```ts
import type { HotkeyControllerChordOptions } from '@tanstack/lit-hotkeys'

// The formatting hotkeys toggle, so each fires once per press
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

### Build the list from data

Each decorator and controller registers one hotkey, and Lit has no API for a list whose length changes. When the list is known when the element is created, create one `HotkeyController` for each item in the constructor.

To add an item later, create its controller then. It registers right away while the element is connected. To remove an item, call its controller's `dispose()`, which unregisters the hotkey and removes the controller from the element. Lit's `removeController` alone leaves the hotkey registered, even after the element disconnects:

```ts
import { LitElement } from 'lit'
import { customElement } from 'lit/decorators.js'
import { HotkeyController } from '@tanstack/lit-hotkeys'
import type { Hotkey } from '@tanstack/lit-hotkeys'

@customElement('tool-palette')
class ToolPalette extends LitElement {
  private tools = new Map<string, HotkeyController>()

  addTool(id: string, hotkey: Hotkey, run: () => void) {
    this.removeTool(id)
    this.tools.set(id, new HotkeyController(this, hotkey, run))
  }

  removeTool(id: string) {
    this.tools.get(id)?.dispose()
    this.tools.delete(id)
  }
}
```

The other Lit controllers, such as `HotkeyHintController` and `HotkeyRecorderController`, have `dispose()` too.

## Enable and disable hotkeys

A hotkey is on while its element is connected. Most hotkeys need no other on and off logic, so put each one on the element it belongs to:

```ts
@customElement('settings-dialog')
class SettingsDialog extends LitElement {
  // Registered only while the dialog is connected
  @hotkey('Escape')
  close() {
    this.dispatchEvent(new CustomEvent('close'))
  }

  render() {
    return html`<div role="dialog">...</div>`
  }
}
```

`enabled` also takes a function, read each time a key is pressed, for state that lives outside your framework, such as `enabled: () => editor.hasFocus()`. A `keydown` hotkey whose function turns true during a key press doesn't fire on that press, as with `enabled: true` set then; a `keyup` chord still fires on that press's release, to end a mode. A function that throws counts as `false`. Lists that show `status`, such as a cheat sheet, show the function's result as of their last update. Keep the function cheap, because it runs on every key press.

For a condition that doesn't match an element, pass `enabled` from a `HotkeyController` options function:

```ts
private saveHotkey = new HotkeyController(this, 'Mod+S', () => this.save(), () => ({
  enabled: this.hasUnsavedChanges,
}))
```

A disabled hotkey stays registered, and changing `enabled` doesn't register it again. While disabled, it ignores key presses, so pressing `Mod+S` opens the browser's Save dialog. To keep the dialog closed, set `preventDefault: 'always'`:

```ts
private saveHotkey = new HotkeyController(this, 'Mod+S', () => this.save(), () => ({
  enabled: this.hasUnsavedChanges,
  preventDefault: 'always',
}))
```

With `'always'`, a hotkey that can't fire, because it's disabled or its scope is inactive or suspended, still prevents the browser's action. It doesn't stop propagation, and when another hotkey handles the key, that hotkey's options apply instead. Sequences treat `'always'` as `true`. To apply it to several hotkeys, put it in a [shared options object](#share-options). We recommend it for most hotkeys, but not for hotkeys you turn off to hand the key back to the browser, such as `Mod+C` or `Tab`. See [Hotkeys that can't fire leave the key alone](../../../guides/sensible-defaults.md#hotkeys-that-cant-fire-leave-the-key-alone).

`enabled` works the same way for sequences. A disabled sequence ignores its steps.

> [!NOTE]
> Single-key hotkeys, such as `K`, need a setting that lets users turn them off. Pass that setting as `enabled`. See [Single-key shortcuts need an off switch](../../../guides/sensible-defaults.md#single-key-shortcuts-need-an-off-switch).

When a group of hotkeys turns on and off together, put them in a scope instead of passing `enabled` to each one. A scope can turn off the hotkeys in a tab panel that stays connected, or suspend the rest of the page while a dialog is open. See [Add scopes](../quick-start#add-scopes-optional).

## Hotkey targets

A hotkey listens on `document` by default, so it works wherever focus is on the page. Set `target` to an element, `document`, or `window` to listen somewhere else. For an element the hotkey's element renders, pass the options as a function on a `HotkeyController`:

```ts
import { LitElement, html } from 'lit'
import { customElement } from 'lit/decorators.js'
import { createRef, ref } from 'lit/directives/ref.js'
import { HotkeyController } from '@tanstack/lit-hotkeys'

@customElement('my-panel')
class MyPanel extends LitElement {
  private panel = createRef<HTMLDivElement>()

  // Fires only while the panel, or something inside it, has focus
  private closeHotkey = new HotkeyController(this, 'Escape', () => this.closePanel(), () => ({
    target: this.panel.value,
  }))

  render() {
    return html`<div ${ref(this.panel)} tabindex="0">Panel content</div>`
  }
}
```

A `null` or `undefined` target waits until the element renders. Only an omitted `target` listens on `document`. Set `target: document` to choose it explicitly.

The controller reads the options function when its element connects and after each of its element's updates. Render the target in the controller's own element, as above, so each render that adds or replaces the target also updates the hotkey.

When another element renders the target, such as a child that shows it from its own state, the controller's element doesn't update, so the hotkey keeps the old target or none. Either keep the element in a reactive property, for example set from an event the child dispatches, or call `this.requestUpdate()` on the controller's element after the target changes. Another option is to register the hotkey in the child, with its own `HotkeyController`.

> [!NOTE]
> An element receives key presses only while it, or something inside it, has focus. Give it a `tabindex` if it isn't focusable already.

While focus is inside the element, its hotkeys run before hotkeys on `document`. With the default `stopPropagation: true`, a `document` hotkey for the same key doesn't run at all. A sequence with a target advances only on key presses inside the target.

### A target is not a scope

A target and a scope both limit when a hotkey works, in different ways:

- A target decides which key presses the hotkey receives, based on where focus is.
- A scope decides whether the hotkey is on, based on which parts of your app are active, such as an open dialog. Focus doesn't matter.

Use a target for hotkeys that belong to a focusable element, such as a list or a code editor. Use a scope for hotkeys that belong to a part of your app, whether or not it has focus. A hotkey can have both. See [Add scopes](../quick-start#add-scopes-optional).

## Handle duplicate hotkeys

Registering a hotkey that already exists on the same target, in the same scope, and for the same event type logs a warning in development, and both callbacks run. Set `conflictBehavior` to change that:

- `'warn'` (default) logs a warning in development and keeps both registrations.
- `'error'` throws an error.
- `'allow'` keeps both without a warning.

The comparison resolves modifiers first, so `Mod+S` and `Meta+S` are duplicates on macOS. Two sequences are duplicates when all their steps match. Sequences that only start with the same chord, such as `['G', 'H']` and `['G', 'S']`, are not duplicates.

The same hotkey in two different scopes is not a duplicate either. When both scopes are active, the scope with higher precedence handles overlapping chords and a sequence that completes in both. Sequences in both scopes still advance, so a dialog's `['G', 'G']` doesn't stop a page's `['G', 'I']`.

## Describe hotkeys with `meta`

Give a hotkey a name, a description, and a group with `meta`:

```ts
@hotkey('Mod+S', {
  meta: { name: 'Save', description: 'Save the document', group: 'File' },
})
save() {}
```

`meta` doesn't change how a hotkey behaves. It appears in devtools and feeds UI lists such as help dialogs. See [Cheat Sheets](./cheat-sheet-ui-helpers).
