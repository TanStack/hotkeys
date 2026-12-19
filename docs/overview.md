---
title: Overview
id: overview
description: TanStack Hotkeys is a type-safe keyboard shortcut library for React, Preact, Solid, Angular, Vue, Svelte, Lit, Alpine, Ember, Octane, and vanilla JavaScript.
---

TanStack Hotkeys is a type-safe, framework-agnostic keyboard shortcut library for modern web apps. It handles cross-platform modifiers, multi-key sequences, scopes, centralized app hotkeys, shortcut recording, display formatting, and live key state through one shared core, with first-class adapters for React, Preact, Solid, Angular, Vue, Svelte, Lit, Alpine, Ember, Octane, and vanilla JavaScript.

Keyboard shortcuts sound like a small problem until you try to ship them properly. We have spent nearly a year working to get keyboard shortcuts right across operating systems, international keyboard layouts, browsers, and assistive technology. The problem goes much deeper than a `keydown` handler, and even AI coding tools routinely miss the subtle browser quirks and accessibility rules that break shortcuts for real users.

TanStack Hotkeys exists so you do not have to rediscover those edge cases yourself. You can start with a single shortcut and zero configuration, and get sensible behavior out of the box:

<!-- ::start:framework -->

# React

```tsx
import { useHotkey } from '@tanstack/react-hotkeys'

function Editor() {
  // Maps to Cmd+S on macOS and Ctrl+S on Windows/Linux, blocks the browser's
  // Save Page dialog, still fires inside the textarea, and cleans up on unmount
  useHotkey('Mod+S', () => saveDocument())

  return <textarea />
}
```

# Preact

```tsx
import { useHotkey } from '@tanstack/preact-hotkeys'

function Editor() {
  // Maps to Cmd+S on macOS and Ctrl+S on Windows/Linux, blocks the browser's
  // Save Page dialog, still fires inside the textarea, and cleans up on unmount
  useHotkey('Mod+S', () => saveDocument())

  return <textarea />
}
```

# Solid

```tsx
import { createHotkey } from '@tanstack/solid-hotkeys'

function Editor() {
  // Maps to Cmd+S on macOS and Ctrl+S on Windows/Linux, blocks the browser's
  // Save Page dialog, still fires inside the textarea, and cleans up on dispose
  createHotkey('Mod+S', () => saveDocument())

  return <textarea />
}
```

# Angular

```ts
import { Component } from '@angular/core'
import { injectHotkey } from '@tanstack/angular-hotkeys'

@Component({
  selector: 'app-editor',
  template: `<textarea></textarea>`,
})
export class EditorComponent {
  constructor() {
    // Maps to Cmd+S on macOS and Ctrl+S on Windows/Linux, blocks the browser's
    // Save Page dialog, still fires inside the textarea, and cleans up on destroy
    injectHotkey('Mod+S', () => saveDocument())
  }
}
```

# Vue

```vue
<script setup lang="ts">
import { useHotkey } from '@tanstack/vue-hotkeys'

// Maps to Cmd+S on macOS and Ctrl+S on Windows/Linux, blocks the browser's
// Save Page dialog, still fires inside the textarea, and cleans up on unmount
useHotkey('Mod+S', () => saveDocument())
</script>

<template>
  <textarea />
</template>
```

# Svelte

```svelte
<script lang="ts">
  import { createHotkey } from '@tanstack/svelte-hotkeys'

  // Maps to Cmd+S on macOS and Ctrl+S on Windows/Linux, blocks the browser's
  // Save Page dialog, still fires inside the textarea, and cleans up on destroy
  createHotkey('Mod+S', () => saveDocument())
</script>

<textarea></textarea>
```

# Lit

```ts
import { LitElement, html } from 'lit'
import { customElement } from 'lit/decorators.js'
import { hotkey } from '@tanstack/lit-hotkeys'

@customElement('my-editor')
class MyEditor extends LitElement {
  // Maps to Cmd+S on macOS and Ctrl+S on Windows/Linux, blocks the browser's
  // Save Page dialog, still fires inside the textarea, and cleans up on disconnect
  @hotkey('Mod+S')
  save() {
    saveDocument()
  }

  render() {
    return html`<textarea></textarea>`
  }
}
```

# Alpine

```ts
import Alpine from 'alpinejs'
import { createHotkeysScope, hotkeysPlugin } from '@tanstack/alpine-hotkeys'

Alpine.plugin(hotkeysPlugin)

Alpine.data('editor', () => ({
  hotkeys: createHotkeysScope(),
  init() {
    // Maps to Cmd+S on macOS and Ctrl+S on Windows/Linux, blocks the browser's
    // Save Page dialog, and still fires inside the textarea
    this.hotkeys.createHotkey('Mod+S', () => saveDocument())
  },
  destroy() {
    this.hotkeys.destroy()
  },
}))
```

# Ember

```gts
import Component from '@glimmer/component'
import { useHotkey } from '@tanstack/ember-hotkeys'

export default class Editor extends Component {
  save = () => saveDocument()

  <template>
    {{! Maps to Cmd+S on macOS and Ctrl+S on Windows/Linux, blocks Save Page, and cleans up on teardown }}
    {{useHotkey 'Mod+S' this.save}}
    <textarea></textarea>
  </template>
}
```

# Octane

```tsx
import { useHotkey } from '@tanstack/octane-hotkeys'

function Editor() @{
  // Maps to Cmd+S on macOS and Ctrl+S on Windows/Linux, blocks the browser's
  // Save Page dialog, still fires inside the textarea, and cleans up on unmount
  useHotkey('Mod+S', () => saveDocument())

  <textarea />
}
```

# Vanilla

```ts
import { getHotkeyManager } from '@tanstack/hotkeys'

// Maps to Cmd+S on macOS and Ctrl+S on Windows/Linux, blocks the browser's
// Save Page dialog, and still fires inside a textarea
const saveHotkey = getHotkeyManager().register('Mod+S', () => saveDocument())

// Later, when the editor goes away
saveHotkey.unregister()
```

<!-- ::end:framework -->

## Why not write your own `keydown` listeners?

On the surface, a keyboard shortcut looks like a three-line `addEventListener('keydown', ...)` call. For one shortcut on a US Mac in Chrome, it works. Then real users show up, and a pile of browser, OS, and accessibility edge cases hits all at once.

Here is what TanStack Hotkeys handles for you under the hood:

1. **Cross-platform `Mod` resolution:** maps `Mod` to `Command` on macOS and `Control` on Windows and Linux without manual `isMac` checks.
2. **Smart text-input protection:** ignores typing keys like `K` or `?` inside `<input>`, `<textarea>`, `<select>`, `contenteditable`, and open shadow roots while letting `Mod+S`, `Escape`, function keys, and media keys through.
3. **Native control and ARIA widget safety:** stops global shortcuts from hijacking `Space`, `Enter`, and arrow keys when focus is on buttons, checkboxes, sliders, links, menus, listboxes, tabs, or grids.
4. **International keyboard layouts:** matches logical characters on QWERTY, AZERTY, QWERTZ, and Dvorak, and falls back cleanly on Russian, Greek, Hebrew, and other non-Latin layouts so shortcuts keep working without switching languages.
5. **macOS `Option` and `Command+Shift` quirks:** compensates for macOS transforming characters when `Option` is held (`Option+S` typing `ß`) and reporting unshifted keys under `Command+Shift`.
6. **Dead keys and the digit row:** keeps `Mod+1` working on layouts like French AZERTY where unshifted number keys type `&` or `é`, without breaking browser zoom (`Mod+-` / `Mod++`).
7. **`AltGr` character input:** prevents Windows and Linux `AltGr` characters like `@` or `€` from accidentally firing `Control+Alt` shortcuts while typing.
8. **IME composition safety:** pauses hotkeys while users compose Japanese, Chinese, or Korean text, including the extra `Enter` Safari fires right after composition finishes.
9. **Stuck-key recovery:** clears held keys when the user switches apps, hides the tab, opens a native context menu, or releases `Command` on macOS (where the OS swallows `keyup` events).
10. **Exact modifier matching and auto-repeat control:** keeps `Mod+Z` from firing on `Mod+Shift+Z`, prevents key repeat on toggles with `requireReset`, and supports reliable `keyup` triggers.
11. **Multi-key sequence state machines:** tracks Vim-style sequences (`G H`, `Mod+K` then `Mod+C`) with timeouts, shared prefixes, and automatic resets without auto-repeat double-triggering.
12. **Open overlay and UI library coordination:** lets native `<dialog>`, `popover`, and ARIA dialogs or menus claim `Escape` first, and, with `ignoreDefaultPrevented`, skips keys already handled by libraries like Radix UI, shadcn/ui, Tiptap, or CodeMirror.
13. **Nested and exclusive scopes:** lets dialogs, drawers, and tabs override `Escape` or `Mod+S` cleanly and pause background shortcuts without threading `enabled` flags everywhere.
14. **WCAG 2.1.4 accessibility compliance:** provides a single `suspendCharacterKeys` switch so speech-input users and people with motor tremors can disable single-key shortcuts without breaking `Mod` shortcuts.
15. **Screen reader announcements:** formats valid `aria-keyshortcuts` attributes that appear only while a shortcut can actually fire.
16. **Platform and layout-aware display labels:** renders `⌘ S` on macOS and `Ctrl+S` elsewhere, translates physical codes like `[KeyW]` to the user's real layout in Chromium, and prevents label reversal on right-to-left (`dir="rtl"`) pages.
17. **SSR and hydration safety:** pass `detectPlatform(userAgent)` from the request on the server, and server-rendered shortcut labels match the browser without hydration warnings or layout flashes.
18. **Single shared DOM listeners and fresh closures:** attaches at most one `keydown` and `keyup` listener per target regardless of how many shortcuts you register, and always calls your latest framework callback without dependency arrays.
19. **App-wide registries and user rebinding:** keeps cheat sheets, command palettes, and conflict checks accurate even for shortcuts on routes that have not mounted yet.

...and much, much more that you do not even want to think about. Did your eyes start to glaze over while reading this? 😴

You should not have to think about problems like these, but today's browsers make them unavoidable. Let TanStack Hotkeys handle these edge cases so you can focus on building your app instead of debugging keyboard shortcuts.

See [Sensible Defaults](./guides/sensible-defaults) to read the reasoning behind every default.

## Start small, add more when you need it

Nothing in TanStack Hotkeys requires upfront boilerplate or a root provider. Start by registering shortcuts inside the components that own an action, and layer in the rest of the library only as your app grows.

### Multiple shortcuts and multi-key sequences

When a component needs several shortcuts (including dynamic lists from state or props), register them together in one call. Pass an array of chords anywhere a hotkey is accepted to create Vim-style or multi-step sequences:

<!-- ::start:framework -->

# React

```tsx
import { useHotkeys } from '@tanstack/react-hotkeys'

function Workspace({ isReadOnly }: { isReadOnly: boolean }) {
  useHotkeys(
    [
      { hotkey: 'Mod+K', callback: () => openSearch() },
      // Sequences press one step after another within 1 second by default
      { hotkey: ['G', 'H'], callback: () => goHome() },
      { hotkey: ['Mod+K', 'Mod+C'], callback: () => commentSelection() },
    ],
    // Shared options apply to every item in the list
    { enabled: !isReadOnly },
  )
}
```

See [Hotkeys](./framework/react/guides/hotkeys) and [Sequences](./framework/react/guides/sequences).

# Preact

```tsx
import { useHotkeys } from '@tanstack/preact-hotkeys'

function Workspace({ isReadOnly }: { isReadOnly: boolean }) {
  useHotkeys(
    [
      { hotkey: 'Mod+K', callback: () => openSearch() },
      // Sequences press one step after another within 1 second by default
      { hotkey: ['G', 'H'], callback: () => goHome() },
      { hotkey: ['Mod+K', 'Mod+C'], callback: () => commentSelection() },
    ],
    // Shared options apply to every item in the list
    { enabled: !isReadOnly },
  )
}
```

See [Hotkeys](./framework/preact/guides/hotkeys) and [Sequences](./framework/preact/guides/sequences).

# Solid

```tsx
import { createHotkeys } from '@tanstack/solid-hotkeys'

function Workspace(props: { isReadOnly: boolean }) {
  createHotkeys(
    [
      { hotkey: 'Mod+K', callback: () => openSearch() },
      // Sequences press one step after another within 1 second by default
      { hotkey: ['G', 'H'], callback: () => goHome() },
      { hotkey: ['Mod+K', 'Mod+C'], callback: () => commentSelection() },
    ],
    // Pass shared options as an accessor to react to props or signals
    () => ({ enabled: !props.isReadOnly }),
  )
}
```

See [Hotkeys](./framework/solid/guides/hotkeys) and [Sequences](./framework/solid/guides/sequences).

# Angular

```ts
import { Component, input } from '@angular/core'
import { injectHotkeys } from '@tanstack/angular-hotkeys'

@Component({ selector: 'app-workspace', template: `` })
export class WorkspaceComponent {
  readonly isReadOnly = input(false)

  constructor() {
    injectHotkeys(
      [
        { hotkey: 'Mod+K', callback: () => openSearch() },
        // Sequences press one step after another within 1 second by default
        { hotkey: ['G', 'H'], callback: () => goHome() },
        { hotkey: ['Mod+K', 'Mod+C'], callback: () => commentSelection() },
      ],
      // Shared options read signals reactively
      () => ({ enabled: !this.isReadOnly() }),
    )
  }
}
```

See [Hotkeys](./framework/angular/guides/hotkeys) and [Sequences](./framework/angular/guides/sequences).

# Vue

```vue
<script setup lang="ts">
import { useHotkeys } from '@tanstack/vue-hotkeys'

const props = defineProps<{ isReadOnly: boolean }>()

useHotkeys(
  [
    { hotkey: 'Mod+K', callback: () => openSearch() },
    // Sequences press one step after another within 1 second by default
    { hotkey: ['G', 'H'], callback: () => goHome() },
    { hotkey: ['Mod+K', 'Mod+C'], callback: () => commentSelection() },
  ],
  // Shared options react to refs and getters
  () => ({ enabled: !props.isReadOnly }),
)
</script>
```

See [Hotkeys](./framework/vue/guides/hotkeys) and [Sequences](./framework/vue/guides/sequences).

# Svelte

```svelte
<script lang="ts">
  import { createHotkeys } from '@tanstack/svelte-hotkeys'

  let { isReadOnly }: { isReadOnly: boolean } = $props()

  createHotkeys(
    [
      { hotkey: 'Mod+K', callback: () => openSearch() },
      // Sequences press one step after another within 1 second by default
      { hotkey: ['G', 'H'], callback: () => goHome() },
      { hotkey: ['Mod+K', 'Mod+C'], callback: () => commentSelection() },
    ],
    // Shared options follow reactive state via a getter
    () => ({ enabled: !isReadOnly }),
  )
</script>
```

See [Hotkeys](./framework/svelte/guides/hotkeys) and [Sequences](./framework/svelte/guides/sequences).

# Lit

```ts
import { LitElement } from 'lit'
import { customElement } from 'lit/decorators.js'
import { hotkey } from '@tanstack/lit-hotkeys'

@customElement('my-workspace')
class MyWorkspace extends LitElement {
  @hotkey('Mod+K')
  search() {
    openSearch()
  }

  // Sequences press one step after another within 1 second by default
  @hotkey(['G', 'H'])
  home() {
    goHome()
  }

  @hotkey(['Mod+K', 'Mod+C'])
  comment() {
    commentSelection()
  }
}
```

See [Hotkeys](./framework/lit/guides/hotkeys) and [Sequences](./framework/lit/guides/sequences).

# Alpine

```ts
import Alpine from 'alpinejs'
import { createHotkeysScope } from '@tanstack/alpine-hotkeys'

Alpine.data('workspace', () => ({
  isReadOnly: false,
  hotkeys: createHotkeysScope(),
  init() {
    this.hotkeys.createHotkeys(
      [
        { hotkey: 'Mod+K', callback: () => openSearch() },
        // Sequences press one step after another within 1 second by default
        { hotkey: ['G', 'H'], callback: () => goHome() },
        { hotkey: ['Mod+K', 'Mod+C'], callback: () => commentSelection() },
      ],
      () => ({ enabled: !this.isReadOnly }),
    )
  },
  destroy() {
    this.hotkeys.destroy()
  },
}))
```

See [Hotkeys](./framework/alpine/guides/hotkeys) and [Sequences](./framework/alpine/guides/sequences).

# Ember

```gts
import Component from '@glimmer/component'
import { useHotkeys } from '@tanstack/ember-hotkeys'
import type { EmberHotkeyDefinition } from '@tanstack/ember-hotkeys'

export default class Workspace extends Component<{ Args: { isReadOnly: boolean } }> {
  shortcuts: Array<EmberHotkeyDefinition> = [
    { hotkey: 'Mod+K', callback: () => openSearch() },
    // Sequences press one step after another within 1 second by default
    { hotkey: ['G', 'H'], callback: () => goHome() },
    { hotkey: ['Mod+K', 'Mod+C'], callback: () => commentSelection() },
  ]

  get enabled() {
    return !this.args.isReadOnly
  }

  <template>
    {{useHotkeys this.shortcuts enabled=this.enabled}}
  </template>
}
```

See [Hotkeys](./framework/ember/guides/hotkeys) and [Sequences](./framework/ember/guides/sequences).

# Octane

```tsx
import { useHotkeys } from '@tanstack/octane-hotkeys'

function Workspace({ isReadOnly }: { isReadOnly: boolean }) @{
  useHotkeys(
    [
      { hotkey: 'Mod+K', callback: () => openSearch() },
      // Sequences press one step after another within 1 second by default
      { hotkey: ['G', 'H'], callback: () => goHome() },
      { hotkey: ['Mod+K', 'Mod+C'], callback: () => commentSelection() },
    ],
    // Shared options apply to every item in the list
    { enabled: !isReadOnly },
  )
}
```

See [Hotkeys](./framework/octane/guides/hotkeys) and [Sequences](./framework/octane/guides/sequences).

# Vanilla

```ts
import { getHotkeyManager } from '@tanstack/hotkeys'

const manager = getHotkeyManager()

const handles = [
  manager.register('Mod+K', () => openSearch()),
  // Sequences press one step after another within 1 second by default
  manager.register(['G', 'H'], () => goHome()),
  manager.register(['Mod+K', 'Mod+C'], () => commentSelection()),
]

// Later, when the workspace goes away
handles.forEach((handle) => handle.unregister())
```

See [Hotkeys](./framework/vanilla/guides/hotkeys) and [Sequences](./framework/vanilla/guides/sequences).

<!-- ::end:framework -->

### Type-safe, cross-platform bindings

TypeScript autocompletes valid chord strings and catches invalid modifier order, typos, and ambiguous `Shift+symbol` strings while you type. Use logical characters (`Mod+S`) to follow the user's keyboard layout, physical bracketed codes (`[KeyW]`) to follow key positions in games or canvas tools, or platform objects when operating systems expect completely different keys:

<!-- ::start:framework -->

# React

```tsx
// Logical binding follows the character printed on the user's keyboard
useHotkey('Mod+S', () => save())

// Physical binding follows the US W key position (Z on French AZERTY)
useHotkey('[KeyW]', () => moveUp())

// Different defaults per OS, plus alternates that fire the same callback
useHotkey({ default: 'Mod+Y', mac: 'Mod+Shift+Z' }, () => redo())
useHotkey({ default: 'Space', alternates: ['K', 'MediaPlayPause'] }, () => togglePlay())

// Compile-time errors catch mistakes before runtime:
// useHotkey('Shift+Mod+S', save) -> Mod must come before Shift
// useHotkey('Shift+/', openHelp) -> write '?' for the character or 'Shift+[Slash]' for position
```

See [Choosing Valid Hotkeys](./framework/react/guides/choosing-valid-hotkeys) and [Key Matching & Layouts](./guides/key-matching-and-layouts).

# Preact

```tsx
// Logical binding follows the character printed on the user's keyboard
useHotkey('Mod+S', () => save())

// Physical binding follows the US W key position (Z on French AZERTY)
useHotkey('[KeyW]', () => moveUp())

// Different defaults per OS, plus alternates that fire the same callback
useHotkey({ default: 'Mod+Y', mac: 'Mod+Shift+Z' }, () => redo())
useHotkey({ default: 'Space', alternates: ['K', 'MediaPlayPause'] }, () => togglePlay())

// Compile-time errors catch mistakes before runtime:
// useHotkey('Shift+Mod+S', save) -> Mod must come before Shift
// useHotkey('Shift+/', openHelp) -> write '?' for the character or 'Shift+[Slash]' for position
```

See [Choosing Valid Hotkeys](./framework/preact/guides/choosing-valid-hotkeys) and [Key Matching & Layouts](./guides/key-matching-and-layouts).

# Solid

```tsx
// Logical binding follows the character printed on the user's keyboard
createHotkey('Mod+S', () => save())

// Physical binding follows the US W key position (Z on French AZERTY)
createHotkey('[KeyW]', () => moveUp())

// Different defaults per OS, plus alternates that fire the same callback
createHotkey({ default: 'Mod+Y', mac: 'Mod+Shift+Z' }, () => redo())
createHotkey({ default: 'Space', alternates: ['K', 'MediaPlayPause'] }, () => togglePlay())

// Compile-time errors catch mistakes before runtime:
// createHotkey('Shift+Mod+S', save) -> Mod must come before Shift
// createHotkey('Shift+/', openHelp) -> write '?' for the character or 'Shift+[Slash]' for position
```

See [Choosing Valid Hotkeys](./framework/solid/guides/choosing-valid-hotkeys) and [Key Matching & Layouts](./guides/key-matching-and-layouts).

# Angular

```ts
// Logical binding follows the character printed on the user's keyboard
injectHotkey('Mod+S', () => save())

// Physical binding follows the US W key position (Z on French AZERTY)
injectHotkey('[KeyW]', () => moveUp())

// Different defaults per OS, plus alternates that fire the same callback
injectHotkey({ default: 'Mod+Y', mac: 'Mod+Shift+Z' }, () => redo())
injectHotkey({ default: 'Space', alternates: ['K', 'MediaPlayPause'] }, () => togglePlay())

// Compile-time errors catch mistakes before runtime:
// injectHotkey('Shift+Mod+S', save) -> Mod must come before Shift
// injectHotkey('Shift+/', openHelp) -> write '?' for the character or 'Shift+[Slash]' for position
```

See [Choosing Valid Hotkeys](./framework/angular/guides/choosing-valid-hotkeys) and [Key Matching & Layouts](./guides/key-matching-and-layouts).

# Vue

```ts
// Logical binding follows the character printed on the user's keyboard
useHotkey('Mod+S', () => save())

// Physical binding follows the US W key position (Z on French AZERTY)
useHotkey('[KeyW]', () => moveUp())

// Different defaults per OS, plus alternates that fire the same callback
useHotkey({ default: 'Mod+Y', mac: 'Mod+Shift+Z' }, () => redo())
useHotkey({ default: 'Space', alternates: ['K', 'MediaPlayPause'] }, () => togglePlay())

// Compile-time errors catch mistakes before runtime:
// useHotkey('Shift+Mod+S', save) -> Mod must come before Shift
// useHotkey('Shift+/', openHelp) -> write '?' for the character or 'Shift+[Slash]' for position
```

See [Choosing Valid Hotkeys](./framework/vue/guides/choosing-valid-hotkeys) and [Key Matching & Layouts](./guides/key-matching-and-layouts).

# Svelte

```ts
// Logical binding follows the character printed on the user's keyboard
createHotkey('Mod+S', () => save())

// Physical binding follows the US W key position (Z on French AZERTY)
createHotkey('[KeyW]', () => moveUp())

// Different defaults per OS, plus alternates that fire the same callback
createHotkey({ default: 'Mod+Y', mac: 'Mod+Shift+Z' }, () => redo())
createHotkey({ default: 'Space', alternates: ['K', 'MediaPlayPause'] }, () => togglePlay())

// Compile-time errors catch mistakes before runtime:
// createHotkey('Shift+Mod+S', save) -> Mod must come before Shift
// createHotkey('Shift+/', openHelp) -> write '?' for the character or 'Shift+[Slash]' for position
```

See [Choosing Valid Hotkeys](./framework/svelte/guides/choosing-valid-hotkeys) and [Key Matching & Layouts](./guides/key-matching-and-layouts).

# Lit

```ts
// Logical binding follows the character printed on the user's keyboard
@hotkey('Mod+S') save() {}

// Physical binding follows the US W key position (Z on French AZERTY)
@hotkey('[KeyW]') moveUp() {}

// Different defaults per OS, plus alternates that fire the same callback
@hotkey({ default: 'Mod+Y', mac: 'Mod+Shift+Z' }) redo() {}
@hotkey({ default: 'Space', alternates: ['K', 'MediaPlayPause'] }) togglePlay() {}

// Compile-time errors catch mistakes before runtime:
// @hotkey('Shift+Mod+S') -> Mod must come before Shift
// @hotkey('Shift+/') -> write '?' for the character or 'Shift+[Slash]' for position
```

See [Choosing Valid Hotkeys](./framework/lit/guides/choosing-valid-hotkeys) and [Key Matching & Layouts](./guides/key-matching-and-layouts).

# Alpine

```ts
// Logical binding follows the character printed on the user's keyboard
hotkeys.createHotkey('Mod+S', () => save())

// Physical binding follows the US W key position (Z on French AZERTY)
hotkeys.createHotkey('[KeyW]', () => moveUp())

// Different defaults per OS, plus alternates that fire the same callback
hotkeys.createHotkey({ default: 'Mod+Y', mac: 'Mod+Shift+Z' }, () => redo())
hotkeys.createHotkey({ default: 'Space', alternates: ['K', 'MediaPlayPause'] }, () => togglePlay())

// Compile-time errors catch mistakes before runtime:
// hotkeys.createHotkey('Shift+Mod+S', save) -> Mod must come before Shift
// hotkeys.createHotkey('Shift+/', openHelp) -> write '?' for the character or 'Shift+[Slash]' for position
```

See [Choosing Valid Hotkeys](./framework/alpine/guides/choosing-valid-hotkeys) and [Key Matching & Layouts](./guides/key-matching-and-layouts).

# Ember

```gts
import type { RegisterableHotkey } from '@tanstack/ember-hotkeys'

const saveKey: RegisterableHotkey = 'Mod+S' // Logical character on any layout
const moveUpKey: RegisterableHotkey = '[KeyW]' // Physical W slot (Z on French AZERTY)
const redoKey: RegisterableHotkey = { default: 'Mod+Y', mac: 'Mod+Shift+Z' }
const playKey: RegisterableHotkey = { default: 'Space', alternates: ['K', 'MediaPlayPause'] }

// Compile-time errors catch mistakes before runtime:
// const bad1: RegisterableHotkey = 'Shift+Mod+S' -> Mod must come before Shift
// const bad2: RegisterableHotkey = 'Shift+/' -> write '?' or 'Shift+[Slash]'
```

See [Choosing Valid Hotkeys](./framework/ember/guides/choosing-valid-hotkeys) and [Key Matching & Layouts](./guides/key-matching-and-layouts).

# Octane

```tsx
// Logical binding follows the character printed on the user's keyboard
useHotkey('Mod+S', () => save())

// Physical binding follows the US W key position (Z on French AZERTY)
useHotkey('[KeyW]', () => moveUp())

// Different defaults per OS, plus alternates that fire the same callback
useHotkey({ default: 'Mod+Y', mac: 'Mod+Shift+Z' }, () => redo())
useHotkey({ default: 'Space', alternates: ['K', 'MediaPlayPause'] }, () => togglePlay())

// Compile-time errors catch mistakes before runtime:
// useHotkey('Shift+Mod+S', save) -> Mod must come before Shift
// useHotkey('Shift+/', openHelp) -> write '?' for the character or 'Shift+[Slash]' for position
```

See [Choosing Valid Hotkeys](./framework/octane/guides/choosing-valid-hotkeys) and [Key Matching & Layouts](./guides/key-matching-and-layouts).

# Vanilla

```ts
import { getHotkeyManager } from '@tanstack/hotkeys'

const manager = getHotkeyManager()

// Logical binding follows the character printed on the user's keyboard
manager.register('Mod+S', () => save())

// Physical binding follows the US W key position (Z on French AZERTY)
manager.register('[KeyW]', () => moveUp())

// Different defaults per OS, plus alternates that fire the same callback
manager.register({ default: 'Mod+Y', mac: 'Mod+Shift+Z' }, () => redo())
manager.register({ default: 'Space', alternates: ['K', 'MediaPlayPause'] }, () => togglePlay())

// Compile-time errors catch mistakes before runtime:
// manager.register('Shift+Mod+S', ...) -> Mod must come before Shift
// manager.register('Shift+/', ...) -> write '?' for the character or 'Shift+[Slash]' for position
```

See [Choosing Valid Hotkeys](./framework/vanilla/guides/choosing-valid-hotkeys) and [Key Matching & Layouts](./guides/key-matching-and-layouts).

<!-- ::end:framework -->

### Display formatting and accessibility

Store and register raw hotkey strings like `'Mod+S'`, then format them at render time for both visible labels and `aria-keyshortcuts`. Labels adapt to the user's OS and keyboard layout while staying in sync with your real bindings:

<!-- ::start:framework -->

# React

```tsx
import { useFormatForAria, useFormatForDisplay, useHotkey } from '@tanstack/react-hotkeys'

function SaveButton() {
  useHotkey('Mod+S', () => save())
  const formatForDisplay = useFormatForDisplay()
  const formatForAria = useFormatForAria()

  return (
    // Announces "Meta+S" on macOS or "Control+S" elsewhere to screen readers
    <button onClick={save} aria-keyshortcuts={formatForAria('Mod+S')}>
      {/* Renders "⌘ S" on macOS and "Ctrl+S" on Windows/Linux */}
      Save <kbd>{formatForDisplay('Mod+S')}</kbd>
    </button>
  )
}
```

See [Formatting & Display](./framework/react/guides/formatting-display) and [Accessibility](./framework/react/guides/accessibility).

# Preact

```tsx
import { useFormatForAria, useFormatForDisplay, useHotkey } from '@tanstack/preact-hotkeys'

function SaveButton() {
  useHotkey('Mod+S', () => save())
  const formatForDisplay = useFormatForDisplay()
  const formatForAria = useFormatForAria()

  return (
    // Announces "Meta+S" on macOS or "Control+S" elsewhere to screen readers
    <button onClick={save} aria-keyshortcuts={formatForAria('Mod+S')}>
      {/* Renders "⌘ S" on macOS and "Ctrl+S" on Windows/Linux */}
      Save <kbd>{formatForDisplay('Mod+S')}</kbd>
    </button>
  )
}
```

See [Formatting & Display](./framework/preact/guides/formatting-display) and [Accessibility](./framework/preact/guides/accessibility).

# Solid

```tsx
import { createFormatForAria, createFormatForDisplay, createHotkey } from '@tanstack/solid-hotkeys'

function SaveButton() {
  createHotkey('Mod+S', () => save())
  const formatForDisplay = createFormatForDisplay()
  const formatForAria = createFormatForAria()

  return (
    // Announces "Meta+S" on macOS or "Control+S" elsewhere to screen readers
    <button onClick={save} aria-keyshortcuts={formatForAria('Mod+S')}>
      {/* Renders "⌘ S" on macOS and "Ctrl+S" on Windows/Linux */}
      Save <kbd>{formatForDisplay('Mod+S')}</kbd>
    </button>
  )
}
```

See [Formatting & Display](./framework/solid/guides/formatting-display) and [Accessibility](./framework/solid/guides/accessibility).

# Angular

```ts
import { Component } from '@angular/core'
import { injectFormatForAria, injectFormatForDisplay, injectHotkey } from '@tanstack/angular-hotkeys'

@Component({
  selector: 'app-save-button',
  // Announces "Meta+S" / "Control+S" and renders "⌘ S" / "Ctrl+S"
  template: `
    <button (click)="save()" [attr.aria-keyshortcuts]="formatForAria('Mod+S')">
      Save <kbd>{{ formatForDisplay('Mod+S') }}</kbd>
    </button>
  `,
})
export class SaveButtonComponent {
  readonly formatForDisplay = injectFormatForDisplay()
  readonly formatForAria = injectFormatForAria()

  constructor() {
    injectHotkey('Mod+S', () => this.save())
  }

  save() {}
}
```

See [Formatting & Display](./framework/angular/guides/formatting-display) and [Accessibility](./framework/angular/guides/accessibility).

# Vue

```vue
<script setup lang="ts">
import { useFormatForAria, useFormatForDisplay, useHotkey } from '@tanstack/vue-hotkeys'

useHotkey('Mod+S', () => save())
const formatForDisplay = useFormatForDisplay()
const formatForAria = useFormatForAria()
</script>

<template>
  <!-- Announces "Meta+S" / "Control+S" and renders "⌘ S" / "Ctrl+S" -->
  <button @click="save" :aria-keyshortcuts="formatForAria('Mod+S')">
    Save <kbd>{{ formatForDisplay('Mod+S') }}</kbd>
  </button>
</template>
```

See [Formatting & Display](./framework/vue/guides/formatting-display) and [Accessibility](./framework/vue/guides/accessibility).

# Svelte

```svelte
<script lang="ts">
  import { createHotkey, getFormatForAria, getFormatForDisplay } from '@tanstack/svelte-hotkeys'

  createHotkey('Mod+S', () => save())
  const formatForDisplay = getFormatForDisplay()
  const formatForAria = getFormatForAria()
</script>

<!-- Announces "Meta+S" / "Control+S" and renders "⌘ S" / "Ctrl+S" -->
<button onclick={save} aria-keyshortcuts={formatForAria('Mod+S')}>
  Save <kbd>{formatForDisplay('Mod+S')}</kbd>
</button>
```

See [Formatting & Display](./framework/svelte/guides/formatting-display) and [Accessibility](./framework/svelte/guides/accessibility).

# Lit

```ts
import { LitElement, html } from 'lit'
import { customElement } from 'lit/decorators.js'
import { ifDefined } from 'lit/directives/if-defined.js'
import { FormatForAriaController, FormatForDisplayController, hotkey } from '@tanstack/lit-hotkeys'

@customElement('save-button')
class SaveButton extends LitElement {
  private formatForDisplay = new FormatForDisplayController(this)
  private formatForAria = new FormatForAriaController(this)

  @hotkey('Mod+S')
  save() {}

  render() {
    // Announces "Meta+S" / "Control+S" and renders "⌘ S" / "Ctrl+S"
    return html`
      <button @click=${this.save} aria-keyshortcuts=${ifDefined(this.formatForAria.format('Mod+S'))}>
        Save <kbd>${this.formatForDisplay.format('Mod+S')}</kbd>
      </button>
    `
  }
}
```

See [Formatting & Display](./framework/lit/guides/formatting-display) and [Accessibility](./framework/lit/guides/accessibility).

# Alpine

```ts
import Alpine from 'alpinejs'
import { createHotkeysScope } from '@tanstack/alpine-hotkeys'

Alpine.data('saveButton', () => {
  const hotkeys = createHotkeysScope()
  const formatForDisplay = hotkeys.createFormatForDisplay()
  const formatForAria = hotkeys.createFormatForAria()
  hotkeys.createHotkey('Mod+S', () => save())

  return {
    // Renders "⌘ S" on macOS and "Ctrl+S" on Windows/Linux
    get label() { return formatForDisplay('Mod+S') },
    // Announces "Meta+S" on macOS and "Control+S" elsewhere
    get aria() { return formatForAria('Mod+S') },
    save,
    destroy() { hotkeys.destroy() },
  }
})
```

See [Formatting & Display](./framework/alpine/guides/formatting-display) and [Accessibility](./framework/alpine/guides/accessibility).

# Ember

```gts
import Component from '@glimmer/component'
import { on } from '@ember/modifier'
import { useFormatForAria, useFormatForDisplay, useHotkey } from '@tanstack/ember-hotkeys'

export default class SaveButton extends Component {
  formatForDisplay = useFormatForDisplay()
  formatForAria = useFormatForAria()
  save = () => saveDocument()

  <template>
    {{useHotkey 'Mod+S' this.save}}
    {{! Announces "Meta+S" / "Control+S" and renders "⌘ S" / "Ctrl+S" }}
    <button type="button" {{on 'click' this.save}} aria-keyshortcuts={{this.formatForAria 'Mod+S'}}>
      Save <kbd>{{this.formatForDisplay 'Mod+S'}}</kbd>
    </button>
  </template>
}
```

See [Formatting & Display](./framework/ember/guides/formatting-display) and [Accessibility](./framework/ember/guides/accessibility).

# Octane

```tsx
import { useFormatForAria, useFormatForDisplay, useHotkey } from '@tanstack/octane-hotkeys'

function SaveButton() @{
  useHotkey('Mod+S', () => save())
  const formatForDisplay = useFormatForDisplay()
  const formatForAria = useFormatForAria()

  // Announces "Meta+S" on macOS or "Control+S" elsewhere to screen readers
  <button onClick={save} aria-keyshortcuts={formatForAria('Mod+S')}>
    {/* Renders "⌘ S" on macOS and "Ctrl+S" on Windows/Linux */}
    Save <kbd>{formatForDisplay('Mod+S')}</kbd>
  </button>
}
```

See [Formatting & Display](./framework/octane/guides/formatting-display) and [Accessibility](./framework/octane/guides/accessibility).

# Vanilla

```ts
import { formatForAria, formatForDisplay, getHotkeyManager } from '@tanstack/hotkeys'

const button = document.querySelector<HTMLButtonElement>('#save')!

getHotkeyManager().register('Mod+S', () => save())
button.addEventListener('click', () => save())

// Renders "⌘ S" / "Ctrl+S" and announces "Meta+S" / "Control+S"
button.querySelector('kbd')!.textContent = formatForDisplay('Mod+S')
const ariaShortcut = formatForAria('Mod+S')
if (ariaShortcut) button.setAttribute('aria-keyshortcuts', ariaShortcut)
```

See [Formatting & Display](./framework/vanilla/guides/formatting-display) and [Accessibility](./framework/vanilla/guides/accessibility).

<!-- ::end:framework -->

### Scopes and exclusive modals

As an app grows, different views reuse the same keys. Group shortcuts for dialogs, panels, or tabs into scopes so they turn on and off together. Marking a scope `exclusive` suspends background shortcuts while a modal is open:

<!-- ::start:framework -->

# React

```tsx
import { HotkeysProvider, useHotkeys } from '@tanstack/react-hotkeys'

function ConfirmDialog({ onConfirm, onCancel }: ConfirmDialogProps) {
  return (
    // Suspends 'global' and outer scopes until this dialog unmounts
    <HotkeysProvider scope="confirm-dialog" exclusive>
      <ConfirmDialogBody onConfirm={onConfirm} onCancel={onCancel} />
    </HotkeysProvider>
  )
}

function ConfirmDialogBody({ onConfirm, onCancel }: ConfirmDialogProps) {
  useHotkeys([
    { hotkey: 'Enter', callback: onConfirm },
    { hotkey: 'Escape', callback: onCancel },
  ])
  return <div role="dialog">...</div>
}
```

See [HotkeysProvider & Scopes](./framework/react/guides/hotkeys-provider-and-scopes).

# Preact

```tsx
import { HotkeysProvider, useHotkeys } from '@tanstack/preact-hotkeys'

function ConfirmDialog({ onConfirm, onCancel }: ConfirmDialogProps) {
  return (
    // Suspends 'global' and outer scopes until this dialog unmounts
    <HotkeysProvider scope="confirm-dialog" exclusive>
      <ConfirmDialogBody onConfirm={onConfirm} onCancel={onCancel} />
    </HotkeysProvider>
  )
}

function ConfirmDialogBody({ onConfirm, onCancel }: ConfirmDialogProps) {
  useHotkeys([
    { hotkey: 'Enter', callback: onConfirm },
    { hotkey: 'Escape', callback: onCancel },
  ])
  return <div role="dialog">...</div>
}
```

See [HotkeysProvider & Scopes](./framework/preact/guides/hotkeys-provider-and-scopes).

# Solid

```tsx
import { HotkeysProvider, createHotkeys } from '@tanstack/solid-hotkeys'

function ConfirmDialog(props: ConfirmDialogProps) {
  return (
    // Suspends 'global' and outer scopes until this dialog disposes
    <HotkeysProvider scope="confirm-dialog" exclusive>
      <ConfirmDialogBody {...props} />
    </HotkeysProvider>
  )
}

function ConfirmDialogBody(props: ConfirmDialogProps) {
  createHotkeys([
    { hotkey: 'Enter', callback: () => props.onConfirm() },
    { hotkey: 'Escape', callback: () => props.onCancel() },
  ])
  return <div role="dialog">...</div>
}
```

See [HotkeysProvider & Scopes](./framework/solid/guides/hotkeys-provider-and-scopes).

# Angular

```ts
import { Component, output } from '@angular/core'
import { injectHotkeys, provideHotkeys } from '@tanstack/angular-hotkeys'

@Component({
  selector: 'app-confirm-dialog',
  // Suspends 'global' and outer scopes while this dialog exists
  providers: [provideHotkeys({ scope: 'confirm-dialog', exclusive: true })],
  template: `<div role="dialog">...</div>`,
})
export class ConfirmDialogComponent {
  readonly confirmed = output()
  readonly cancelled = output()

  constructor() {
    injectHotkeys([
      { hotkey: 'Enter', callback: () => this.confirmed.emit() },
      { hotkey: 'Escape', callback: () => this.cancelled.emit() },
    ])
  }
}
```

See [provideHotkeys & Scopes](./framework/angular/guides/provide-hotkeys-and-scopes).

# Vue

```vue
<!-- ConfirmDialog.vue -->
<script setup lang="ts">
import { HotkeysProvider } from '@tanstack/vue-hotkeys'
import ConfirmDialogBody from './ConfirmDialogBody.vue'
</script>

<template>
  <!-- Suspends 'global' and outer scopes while mounted -->
  <HotkeysProvider scope="confirm-dialog" exclusive>
    <ConfirmDialogBody />
  </HotkeysProvider>
</template>
```

See [HotkeysProvider & Scopes](./framework/vue/guides/hotkeys-provider-and-scopes).

# Svelte

```svelte
<!-- ConfirmDialog.svelte -->
<script lang="ts">
  import { HotkeysProvider } from '@tanstack/svelte-hotkeys'
  import ConfirmDialogBody from './ConfirmDialogBody.svelte'
</script>

<!-- Suspends 'global' and outer scopes while mounted -->
<HotkeysProvider scope="confirm-dialog" exclusive>
  <ConfirmDialogBody />
</HotkeysProvider>
```

See [HotkeysProvider & Scopes](./framework/svelte/guides/hotkeys-provider-and-scopes).

# Lit

```ts
import { getHotkeyManager } from '@tanstack/lit-hotkeys'

const manager = getHotkeyManager()
// Suspends 'global' and outer scopes until released
const release = manager.activateScope('confirm-dialog', { exclusive: true })
const close = manager.register('Escape', () => closeDialog(), { scope: 'confirm-dialog' })

// Clean up when the dialog closes
close.unregister()
release()
```

See [Activate a scope](./framework/lit/guides/hotkey-manager#activate-a-scope).

# Alpine

```ts
import { getHotkeyManager } from '@tanstack/alpine-hotkeys'

const manager = getHotkeyManager()
// Suspends 'global' and outer scopes until released
const release = manager.activateScope('confirm-dialog', { exclusive: true })
const close = manager.register('Escape', () => closeDialog(), { scope: 'confirm-dialog' })

// Clean up when the dialog closes
close.unregister()
release()
```

See [Activate a scope](./framework/alpine/guides/hotkey-manager#activate-a-scope).

# Ember

```ts
import { getHotkeyManager } from '@tanstack/ember-hotkeys'

const manager = getHotkeyManager()
// Suspends 'global' and outer scopes until released
const release = manager.activateScope('confirm-dialog', { exclusive: true })
const close = manager.register('Escape', () => closeDialog(), { scope: 'confirm-dialog' })

// Clean up when the dialog closes
close.unregister()
release()
```

See [Activate a scope](./framework/ember/guides/hotkey-manager#activate-a-scope).

# Octane

```tsx
import { HotkeysProvider, useHotkeys } from '@tanstack/octane-hotkeys'

function ConfirmDialog({ onConfirm, onCancel }: ConfirmDialogProps) @{
  // Suspends 'global' and outer scopes until this dialog unmounts
  <HotkeysProvider scope="confirm-dialog" exclusive>
    <ConfirmDialogBody onConfirm={onConfirm} onCancel={onCancel} />
  </HotkeysProvider>
}

function ConfirmDialogBody({ onConfirm, onCancel }: ConfirmDialogProps) @{
  useHotkeys([
    { hotkey: 'Enter', callback: onConfirm },
    { hotkey: 'Escape', callback: onCancel },
  ])
  <div role="dialog">...</div>
}
```

See [HotkeysProvider & Scopes](./framework/octane/guides/hotkeys-provider-and-scopes).

# Vanilla

```ts
import { getHotkeyManager } from '@tanstack/hotkeys'

const manager = getHotkeyManager()
// Suspends 'global' and outer scopes until released
const release = manager.activateScope('confirm-dialog', { exclusive: true })
const close = manager.register('Escape', () => closeDialog(), { scope: 'confirm-dialog' })

// Clean up when the dialog closes
close.unregister()
release()
```

See [Activate a scope](./framework/vanilla/guides/hotkey-manager#activate-a-scope).

<!-- ::end:framework -->

### App (Global) Hotkeys, cheat sheets, and command palettes

Component-level registrations only exist while their components are mounted. Declare your app's shortcuts in one module with `defineAppHotkeys` so cheat sheets and settings screens see every shortcut (including on unmounted routes), conflict checks cover the entire app, and users can rebind shortcuts using your preferred storage:

<!-- ::start:framework -->

# React

```tsx
// app-hotkeys.ts: declare IDs, defaults, and metadata once
export const appHotkeys = defineAppHotkeys({
  'doc.save': { hotkey: 'Mod+S', meta: { name: 'Save', group: 'Document' } },
  'nav.home': { hotkey: ['G', 'H'], meta: { name: 'Go home', group: 'Navigation' } },
})

// Editor.tsx: attach callbacks where actions live (automatically uses user overrides)
function Editor() {
  const hotkeys = useAppHotkeys()
  useHotkey(hotkeys['doc.save'], () => saveDocument())
}
```

See [App (Global) Hotkeys](./framework/react/guides/app-hotkeys), [Custom (User) Hotkeys](./framework/react/guides/custom-hotkeys), and [Cheat Sheets & Command Palettes](./framework/react/guides/cheat-sheet-ui-helpers).

# Preact

```tsx
// app-hotkeys.ts: declare IDs, defaults, and metadata once
export const appHotkeys = defineAppHotkeys({
  'doc.save': { hotkey: 'Mod+S', meta: { name: 'Save', group: 'Document' } },
  'nav.home': { hotkey: ['G', 'H'], meta: { name: 'Go home', group: 'Navigation' } },
})

// Editor.tsx: attach callbacks where actions live (automatically uses user overrides)
function Editor() {
  const hotkeys = useAppHotkeys()
  useHotkey(hotkeys['doc.save'], () => saveDocument())
}
```

See [App (Global) Hotkeys](./framework/preact/guides/app-hotkeys), [Custom (User) Hotkeys](./framework/preact/guides/custom-hotkeys), and [Cheat Sheets & Command Palettes](./framework/preact/guides/cheat-sheet-ui-helpers).

# Solid

```tsx
// app-hotkeys.ts: declare IDs, defaults, and metadata once
export const appHotkeys = defineAppHotkeys({
  'doc.save': { hotkey: 'Mod+S', meta: { name: 'Save', group: 'Document' } },
  'nav.home': { hotkey: ['G', 'H'], meta: { name: 'Go home', group: 'Navigation' } },
})

// Editor.tsx: attach callbacks where actions live (automatically uses user overrides)
function Editor() {
  const hotkeys = useAppHotkeys()
  createHotkey(() => hotkeys()['doc.save'], () => saveDocument())
}
```

See [App (Global) Hotkeys](./framework/solid/guides/app-hotkeys), [Custom (User) Hotkeys](./framework/solid/guides/custom-hotkeys), and [Cheat Sheets & Command Palettes](./framework/solid/guides/cheat-sheet-ui-helpers).

# Angular

```ts
// app-hotkeys.ts: declare IDs, defaults, and metadata once
export const appHotkeys = defineAppHotkeys({
  'doc.save': { hotkey: 'Mod+S', meta: { name: 'Save', group: 'Document' } },
  'nav.home': { hotkey: ['G', 'H'], meta: { name: 'Go home', group: 'Navigation' } },
})

// editor.component.ts: attach callbacks where actions live (automatically uses user overrides)
const hotkeys = injectAppHotkeys()
injectHotkey(() => hotkeys()['doc.save'], () => saveDocument())
```

See [App (Global) Hotkeys](./framework/angular/guides/app-hotkeys), [Custom (User) Hotkeys](./framework/angular/guides/custom-hotkeys), and [Cheat Sheets & Command Palettes](./framework/angular/guides/cheat-sheet-ui-helpers).

# Vue

```ts
// app-hotkeys.ts: declare IDs, defaults, and metadata once
export const appHotkeys = defineAppHotkeys({
  'doc.save': { hotkey: 'Mod+S', meta: { name: 'Save', group: 'Document' } },
  'nav.home': { hotkey: ['G', 'H'], meta: { name: 'Go home', group: 'Navigation' } },
})

// Editor.vue: attach callbacks where actions live (automatically uses user overrides)
const hotkeys = useAppHotkeys()
useHotkey(() => hotkeys.value['doc.save'], () => saveDocument())
```

See [App (Global) Hotkeys](./framework/vue/guides/app-hotkeys), [Custom (User) Hotkeys](./framework/vue/guides/custom-hotkeys), and [Cheat Sheets & Command Palettes](./framework/vue/guides/cheat-sheet-ui-helpers).

# Svelte

```ts
// app-hotkeys.ts: declare IDs, defaults, and metadata once
export const appHotkeys = defineAppHotkeys({
  'doc.save': { hotkey: 'Mod+S', meta: { name: 'Save', group: 'Document' } },
  'nav.home': { hotkey: ['G', 'H'], meta: { name: 'Go home', group: 'Navigation' } },
})

// Editor.svelte: attach callbacks where actions live (automatically uses user overrides)
const hotkeys = getAppHotkeys()
createHotkey(() => hotkeys.current['doc.save'], () => saveDocument())
```

See [App (Global) Hotkeys](./framework/svelte/guides/app-hotkeys), [Custom (User) Hotkeys](./framework/svelte/guides/custom-hotkeys), and [Cheat Sheets & Command Palettes](./framework/svelte/guides/cheat-sheet-ui-helpers).

# Lit

```ts
// app-hotkeys.ts: declare IDs, defaults, and metadata once
export const appHotkeys = defineAppHotkeys({
  'doc.save': { hotkey: 'Mod+S', meta: { name: 'Save', group: 'Document' } },
  'nav.home': { hotkey: ['G', 'H'], meta: { name: 'Go home', group: 'Navigation' } },
})

// my-editor.ts: attach callbacks where actions live (automatically uses user overrides)
@hotkey(appHotkeys['doc.save'])
save() {
  saveDocument()
}
```

See [App (Global) Hotkeys](./framework/lit/guides/app-hotkeys), [Custom (User) Hotkeys](./framework/lit/guides/custom-hotkeys), and [Cheat Sheets & Command Palettes](./framework/lit/guides/cheat-sheet-ui-helpers).

# Alpine

```ts
// app-hotkeys.ts: declare IDs, defaults, and metadata once
export const appHotkeys = defineAppHotkeys({
  'doc.save': { hotkey: 'Mod+S', meta: { name: 'Save', group: 'Document' } },
  'nav.home': { hotkey: ['G', 'H'], meta: { name: 'Go home', group: 'Navigation' } },
})

// Provide once at startup, then register in any Alpine component
provideAppHotkeys(appHotkeys)
hotkeys.createHotkey(appHotkeys['doc.save'], () => saveDocument())
```

See [App (Global) Hotkeys](./framework/alpine/guides/app-hotkeys), [Custom (User) Hotkeys](./framework/alpine/guides/custom-hotkeys), and [Cheat Sheets & Command Palettes](./framework/alpine/guides/cheat-sheet-ui-helpers).

# Ember

```gts
// app-hotkeys.ts: declare IDs, defaults, and metadata once
export const appHotkeys = defineAppHotkeys({
  'doc.save': { hotkey: 'Mod+S', meta: { name: 'Save', group: 'Document' } },
  'nav.home': { hotkey: ['G', 'H'], meta: { name: 'Go home', group: 'Navigation' } },
})

// editor.gts: attach callbacks in templates (automatically uses user overrides)
export default class Editor extends Component {
  appHotkeys = useAppHotkeys(this)
  save = () => saveDocument()

  get saveHotkey() {
    return this.appHotkeys.value['doc.save']
  }

  <template>
    {{useHotkey this.saveHotkey this.save}}
  </template>
}
```

See [App (Global) Hotkeys](./framework/ember/guides/app-hotkeys), [Custom (User) Hotkeys](./framework/ember/guides/custom-hotkeys), and [Cheat Sheets & Command Palettes](./framework/ember/guides/cheat-sheet-ui-helpers).

# Octane

```tsx
// app-hotkeys.ts: declare IDs, defaults, and metadata once
export const appHotkeys = defineAppHotkeys({
  'doc.save': { hotkey: 'Mod+S', meta: { name: 'Save', group: 'Document' } },
  'nav.home': { hotkey: ['G', 'H'], meta: { name: 'Go home', group: 'Navigation' } },
})

// Editor.tsrx: attach callbacks where actions live (automatically uses user overrides)
function Editor() @{
  const hotkeys = useAppHotkeys()
  useHotkey(hotkeys['doc.save'], () => saveDocument())
}
```

See [App (Global) Hotkeys](./framework/octane/guides/app-hotkeys), [Custom (User) Hotkeys](./framework/octane/guides/custom-hotkeys), and [Cheat Sheets & Command Palettes](./framework/octane/guides/cheat-sheet-ui-helpers).

# Vanilla

```ts
// app-hotkeys.ts: declare IDs, defaults, and metadata once
export const appHotkeys = defineAppHotkeys({
  'doc.save': { hotkey: 'Mod+S', meta: { name: 'Save', group: 'Document' } },
  'nav.home': { hotkey: ['G', 'H'], meta: { name: 'Go home', group: 'Navigation' } },
})

// Publish one store so cheat sheets, settings screens, and devtools see every shortcut
export const { store: appHotkeysStore } = provideAppHotkeys(appHotkeys)

// editor.ts: attach callbacks where actions live
let saveHandle: HotkeyRegistrationHandle | undefined

function registerSave() {
  saveHandle?.unregister()
  // The effective hotkey: the user's custom hotkey, or the default
  const appHotkey = appHotkeysStore.appHotkeys['doc.save']
  saveHandle = appHotkey.hotkey
    ? getHotkeyManager().register(appHotkey.hotkey, () => saveDocument(), getAppHotkeyRegistrationOptions(appHotkey))
    : undefined
}

registerSave()
// Register again when the user rebinds a shortcut
appHotkeysStore.store.subscribe(registerSave)
```

See [App (Global) Hotkeys](./framework/vanilla/guides/app-hotkeys), [Custom (User) Hotkeys](./framework/vanilla/guides/custom-hotkeys), and [Cheat Sheets & Command Palettes](./framework/vanilla/guides/cheat-sheet-ui-helpers).

<!-- ::end:framework -->

### Hotkey recording

Let users customize shortcuts in a settings screen by pressing keys directly. The recorder pauses active hotkeys while listening, outputs portable `Mod` strings, supports multi-step sequences, and checks for conflicts before saving:

<!-- ::start:framework -->

# React

```tsx
import { useFormatForDisplay, useHotkeyRecorder } from '@tanstack/react-hotkeys'
import type { Hotkey } from '@tanstack/react-hotkeys'

function ShortcutInput({ onSave }: { onSave: (hotkey: Hotkey) => void }) {
  const formatForDisplay = useFormatForDisplay()
  const recorder = useHotkeyRecorder({
    maxSteps: Infinity, // Allow both single chords and sequences
    detectConflicts: true, // Reject keys already registered on the page
    onRecord: onSave,
  })

  return (
    <button onClick={recorder.startRecording}>
      {recorder.isRecording
        ? 'Press keys...'
        : recorder.recordedHotkey
          ? formatForDisplay(recorder.recordedHotkey)
          : 'Click to record'}
    </button>
  )
}
```

See [Hotkey Recording](./framework/react/guides/custom-hotkey-recording).

# Preact

```tsx
import { useFormatForDisplay, useHotkeyRecorder } from '@tanstack/preact-hotkeys'
import type { Hotkey } from '@tanstack/preact-hotkeys'

function ShortcutInput({ onSave }: { onSave: (hotkey: Hotkey) => void }) {
  const formatForDisplay = useFormatForDisplay()
  const recorder = useHotkeyRecorder({
    maxSteps: Infinity, // Allow both single chords and sequences
    detectConflicts: true, // Reject keys already registered on the page
    onRecord: onSave,
  })

  return (
    <button onClick={recorder.startRecording}>
      {recorder.isRecording
        ? 'Press keys...'
        : recorder.recordedHotkey
          ? formatForDisplay(recorder.recordedHotkey)
          : 'Click to record'}
    </button>
  )
}
```

See [Hotkey Recording](./framework/preact/guides/custom-hotkey-recording).

# Solid

```tsx
import { createFormatForDisplay, createHotkeyRecorder } from '@tanstack/solid-hotkeys'
import type { Hotkey } from '@tanstack/solid-hotkeys'

function ShortcutInput(props: { onSave: (hotkey: Hotkey) => void }) {
  const formatForDisplay = createFormatForDisplay()
  const recorder = createHotkeyRecorder({
    maxSteps: Infinity, // Allow both single chords and sequences
    detectConflicts: true, // Reject keys already registered on the page
    onRecord: (hotkey) => props.onSave(hotkey),
  })

  return (
    <button onClick={recorder.startRecording}>
      {recorder.isRecording()
        ? 'Press keys...'
        : recorder.recordedHotkey()
          ? formatForDisplay(recorder.recordedHotkey()!)
          : 'Click to record'}
    </button>
  )
}
```

See [Hotkey Recording](./framework/solid/guides/custom-hotkey-recording).

# Angular

```ts
import { Component, output } from '@angular/core'
import { injectFormatForDisplay, injectHotkeyRecorder } from '@tanstack/angular-hotkeys'
import type { Hotkey } from '@tanstack/angular-hotkeys'

@Component({
  selector: 'app-shortcut-input',
  template: `
    <button (click)="recorder.startRecording()">
      {{ recorder.isRecording() ? 'Press keys...' : recorder.recordedHotkey() ? formatForDisplay(recorder.recordedHotkey()!) : 'Click to record' }}
    </button>
  `,
})
export class ShortcutInputComponent {
  readonly saved = output<Hotkey>()
  readonly formatForDisplay = injectFormatForDisplay()
  readonly recorder = injectHotkeyRecorder({
    maxSteps: Infinity, // Allow both single chords and sequences
    detectConflicts: true, // Reject keys already registered on the page
    onRecord: (hotkey) => this.saved.emit(hotkey),
  })
}
```

See [Hotkey Recording](./framework/angular/guides/custom-hotkey-recording).

# Vue

```vue
<script setup lang="ts">
import { useFormatForDisplay, useHotkeyRecorder } from '@tanstack/vue-hotkeys'
import type { Hotkey } from '@tanstack/vue-hotkeys'

const emit = defineEmits<{ save: [hotkey: Hotkey] }>()
const formatForDisplay = useFormatForDisplay()
const { isRecording, recordedHotkey, startRecording } = useHotkeyRecorder({
  maxSteps: Infinity, // Allow both single chords and sequences
  detectConflicts: true, // Reject keys already registered on the page
  onRecord: (hotkey) => emit('save', hotkey),
})
</script>

<template>
  <button @click="startRecording">
    {{ isRecording ? 'Press keys...' : recordedHotkey ? formatForDisplay(recordedHotkey) : 'Click to record' }}
  </button>
</template>
```

See [Hotkey Recording](./framework/vue/guides/custom-hotkey-recording).

# Svelte

```svelte
<script lang="ts">
  import { createHotkeyRecorder, getFormatForDisplay } from '@tanstack/svelte-hotkeys'
  import type { Hotkey } from '@tanstack/svelte-hotkeys'

  let { onSave }: { onSave: (hotkey: Hotkey) => void } = $props()
  const formatForDisplay = getFormatForDisplay()
  const recorder = createHotkeyRecorder({
    maxSteps: Infinity, // Allow both single chords and sequences
    detectConflicts: true, // Reject keys already registered on the page
    onRecord: onSave,
  })
</script>

<button onclick={recorder.startRecording}>
  {recorder.isRecording ? 'Press keys...' : recorder.recordedHotkey ? formatForDisplay(recorder.recordedHotkey) : 'Click to record'}
</button>
```

See [Hotkey Recording](./framework/svelte/guides/custom-hotkey-recording).

# Lit

```ts
import { LitElement, html } from 'lit'
import { customElement } from 'lit/decorators.js'
import { FormatForDisplayController, HotkeyRecorderController } from '@tanstack/lit-hotkeys'

@customElement('shortcut-input')
class ShortcutInput extends LitElement {
  private formatForDisplay = new FormatForDisplayController(this)
  private recorder = new HotkeyRecorderController(this, {
    maxSteps: Infinity, // Allow both single chords and sequences
    detectConflicts: true, // Reject keys already registered on the page
    onRecord: (hotkey) => console.log('Recorded:', hotkey),
  })

  render() {
    return html`
      <button @click=${() => this.recorder.startRecording()}>
        ${this.recorder.isRecording
          ? 'Press keys...'
          : this.recorder.recordedHotkey
            ? this.formatForDisplay.format(this.recorder.recordedHotkey)
            : 'Click to record'}
      </button>
    `
  }
}
```

See [Hotkey Recording](./framework/lit/guides/custom-hotkey-recording).

# Alpine

```ts
import { createHotkeyRecorder, createHotkeysScope } from '@tanstack/alpine-hotkeys'

const hotkeys = createHotkeysScope()
const recorder = createHotkeyRecorder(hotkeys, {
  maxSteps: Infinity, // Allow both single chords and sequences
  detectConflicts: true, // Reject keys already registered on the page
  onRecord: (hotkey) => saveCustomHotkey(hotkey),
})
```

See [Hotkey Recording](./framework/alpine/guides/custom-hotkey-recording).

# Ember

```gts
import Component from '@glimmer/component'
import { on } from '@ember/modifier'
import { useFormatForDisplay, useHotkeyRecorder } from '@tanstack/ember-hotkeys'

export default class ShortcutInput extends Component {
  formatForDisplay = useFormatForDisplay()
  recorder = useHotkeyRecorder(this, {
    maxSteps: Infinity, // Allow both single chords and sequences
    detectConflicts: true, // Reject keys already registered on the page
    onRecord: (hotkey) => console.log('Recorded:', hotkey),
  })

  <template>
    <button type="button" {{on 'click' this.recorder.startRecording}}>
      {{#if this.recorder.isRecording}}
        Press keys...
      {{else if this.recorder.recordedHotkey}}
        {{this.formatForDisplay this.recorder.recordedHotkey}}
      {{else}}
        Click to record
      {{/if}}
    </button>
  </template>
}
```

See [Hotkey Recording](./framework/ember/guides/custom-hotkey-recording).

# Octane

```tsx
import { useFormatForDisplay, useHotkeyRecorder } from '@tanstack/octane-hotkeys'
import type { Hotkey } from '@tanstack/octane-hotkeys'

function ShortcutInput({ onSave }: { onSave: (hotkey: Hotkey) => void }) @{
  const formatForDisplay = useFormatForDisplay()
  const recorder = useHotkeyRecorder({
    maxSteps: Infinity, // Allow both single chords and sequences
    detectConflicts: true, // Reject keys already registered on the page
    onRecord: onSave,
  })

  <button onClick={recorder.startRecording}>
    {recorder.isRecording
      ? 'Press keys...'
      : recorder.recordedHotkey
        ? formatForDisplay(recorder.recordedHotkey)
        : 'Click to record'}
  </button>
}
```

See [Hotkey Recording](./framework/octane/guides/custom-hotkey-recording).

# Vanilla

```ts
import { HotkeyRecorder, formatForDisplay } from '@tanstack/hotkeys'

const button = document.querySelector<HTMLButtonElement>('#record')!

const recorder = new HotkeyRecorder({
  maxSteps: Infinity, // Allow both single chords and sequences
  detectConflicts: true, // Reject keys already registered on the page
  onRecord: (hotkey) => console.log('Recorded:', hotkey),
})

button.addEventListener('click', () => recorder.start())
recorder.store.subscribe(() => {
  const { isRecording, recordedHotkey } = recorder.store.state
  button.textContent = isRecording
    ? 'Press keys...'
    : recordedHotkey
      ? formatForDisplay(recordedHotkey)
      : 'Click to record'
})

// When the settings screen closes
recorder.destroy()
```

See [Hotkey Recording](./framework/vanilla/guides/custom-hotkey-recording).

<!-- ::end:framework -->

### Held keys, lock keys, and modifier hints

React to live key state for modifier-reveal shortcut badges, Shift-modified actions, or Caps Lock warnings on password fields. Hints also show the next keys of a sequence the user has started, and one app-wide setting can show them all the time:

<!-- ::start:framework -->

# React

```tsx
import { useFormatForDisplay, useHotkey, useHotkeyHint, useKeyHold, useKeyLockState } from '@tanstack/react-hotkeys'

function Toolbar() {
  useHotkey('Mod+S', save)
  const formatForDisplay = useFormatForDisplay()

  const showSaveHint = useHotkeyHint('Mod+S') // True once Mod is held for a moment
  const isShiftHeld = useKeyHold('Shift') // True while Shift is physically down
  const capsLock = useKeyLockState('CapsLock') // true, false, or null until input

  return (
    <div>
      <button onClick={save}>
        Save {showSaveHint && <kbd>{formatForDisplay('Mod+S')}</kbd>}
      </button>
      <button>{isShiftHeld ? 'Delete permanently' : 'Move to trash'}</button>
      {capsLock && <span role="status">Caps Lock is on</span>}
    </div>
  )
}
```

See [Hotkey Hints](./framework/react/guides/hotkey-hints), [Held Keys](./framework/react/guides/held-key-state-helpers), and [Lock Keys](./framework/react/guides/key-lock-state).

# Preact

```tsx
import { useFormatForDisplay, useHotkey, useHotkeyHint, useKeyHold, useKeyLockState } from '@tanstack/preact-hotkeys'

function Toolbar() {
  useHotkey('Mod+S', save)
  const formatForDisplay = useFormatForDisplay()

  const showSaveHint = useHotkeyHint('Mod+S') // True once Mod is held for a moment
  const isShiftHeld = useKeyHold('Shift') // True while Shift is physically down
  const capsLock = useKeyLockState('CapsLock') // true, false, or null until input

  return (
    <div>
      <button onClick={save}>
        Save {showSaveHint && <kbd>{formatForDisplay('Mod+S')}</kbd>}
      </button>
      <button>{isShiftHeld ? 'Delete permanently' : 'Move to trash'}</button>
      {capsLock && <span role="status">Caps Lock is on</span>}
    </div>
  )
}
```

See [Hotkey Hints](./framework/preact/guides/hotkey-hints), [Held Keys](./framework/preact/guides/held-key-state-helpers), and [Lock Keys](./framework/preact/guides/key-lock-state).

# Solid

```tsx
import { Show } from 'solid-js'
import { createFormatForDisplay, createHotkey, createHotkeyHint, createKeyHold, createKeyLockState } from '@tanstack/solid-hotkeys'

function Toolbar() {
  createHotkey('Mod+S', save)
  const formatForDisplay = createFormatForDisplay()

  const showSaveHint = createHotkeyHint('Mod+S') // True once Mod is held for a moment
  const isShiftHeld = createKeyHold('Shift') // True while Shift is physically down
  const capsLock = createKeyLockState('CapsLock') // true, false, or null until input

  return (
    <div>
      <button onClick={save}>
        Save <Show when={showSaveHint()}><kbd>{formatForDisplay('Mod+S')}</kbd></Show>
      </button>
      <button>{isShiftHeld() ? 'Delete permanently' : 'Move to trash'}</button>
      <Show when={capsLock()}><span role="status">Caps Lock is on</span></Show>
    </div>
  )
}
```

See [Hotkey Hints](./framework/solid/guides/hotkey-hints), [Held Keys](./framework/solid/guides/held-key-state-helpers), and [Lock Keys](./framework/solid/guides/key-lock-state).

# Angular

```ts
import { Component } from '@angular/core'
import { injectFormatForDisplay, injectHotkey, injectHotkeyHint, injectKeyHold, injectKeyLockState } from '@tanstack/angular-hotkeys'

@Component({
  selector: 'app-toolbar',
  template: `
    <button (click)="save()">
      Save @if (showSaveHint()) { <kbd>{{ formatForDisplay('Mod+S') }}</kbd> }
    </button>
    <button>{{ isShiftHeld() ? 'Delete permanently' : 'Move to trash' }}</button>
    @if (capsLock()) { <span role="status">Caps Lock is on</span> }
  `,
})
export class ToolbarComponent {
  readonly formatForDisplay = injectFormatForDisplay()
  readonly showSaveHint = injectHotkeyHint('Mod+S') // True once Mod is held for a moment
  readonly isShiftHeld = injectKeyHold('Shift') // True while Shift is physically down
  readonly capsLock = injectKeyLockState('CapsLock') // true, false, or null until input

  constructor() {
    injectHotkey('Mod+S', () => this.save())
  }

  save() {}
}
```

See [Hotkey Hints](./framework/angular/guides/hotkey-hints), [Held Keys](./framework/angular/guides/held-key-state-helpers), and [Lock Keys](./framework/angular/guides/key-lock-state).

# Vue

```vue
<script setup lang="ts">
import { useFormatForDisplay, useHotkey, useHotkeyHint, useKeyHold, useKeyLockState } from '@tanstack/vue-hotkeys'

useHotkey('Mod+S', save)
const formatForDisplay = useFormatForDisplay()

const showSaveHint = useHotkeyHint('Mod+S') // True once Mod is held for a moment
const isShiftHeld = useKeyHold('Shift') // True while Shift is physically down
const capsLock = useKeyLockState('CapsLock') // true, false, or null until input
</script>

<template>
  <button @click="save">
    Save <kbd v-if="showSaveHint">{{ formatForDisplay('Mod+S') }}</kbd>
  </button>
  <button>{{ isShiftHeld ? 'Delete permanently' : 'Move to trash' }}</button>
  <span v-if="capsLock" role="status">Caps Lock is on</span>
</template>
```

See [Hotkey Hints](./framework/vue/guides/hotkey-hints), [Held Keys](./framework/vue/guides/held-key-state-helpers), and [Lock Keys](./framework/vue/guides/key-lock-state).

# Svelte

```svelte
<script lang="ts">
  import { createHotkey, getFormatForDisplay, getHotkeyHint, getIsKeyHeld, getKeyLockState } from '@tanstack/svelte-hotkeys'

  createHotkey('Mod+S', save)
  const formatForDisplay = getFormatForDisplay()

  const hint = getHotkeyHint('Mod+S') // hint.visible is true after Mod is held for a moment
  const shift = getIsKeyHeld('Shift') // shift.held is true while Shift is down
  const capsLock = getKeyLockState('CapsLock') // capsLock.value: true, false, or null
</script>

<button onclick={save}>
  Save {#if hint.visible}<kbd>{formatForDisplay('Mod+S')}</kbd>{/if}
</button>
<button>{shift.held ? 'Delete permanently' : 'Move to trash'}</button>
{#if capsLock.value}<span role="status">Caps Lock is on</span>{/if}
```

See [Hotkey Hints](./framework/svelte/guides/hotkey-hints), [Held Keys](./framework/svelte/guides/held-key-state-helpers), and [Lock Keys](./framework/svelte/guides/key-lock-state).

# Lit

```ts
import { LitElement, html } from 'lit'
import { customElement } from 'lit/decorators.js'
import { FormatForDisplayController, HotkeyHintController, KeyHoldController, KeyLockStateController, hotkey } from '@tanstack/lit-hotkeys'

@customElement('my-toolbar')
class MyToolbar extends LitElement {
  private formatForDisplay = new FormatForDisplayController(this)
  private saveHint = new HotkeyHintController(this, 'Mod+S') // True once Mod is held for a moment
  private shift = new KeyHoldController(this, 'Shift') // True while Shift is down
  private capsLock = new KeyLockStateController(this, 'CapsLock') // true, false, or null

  @hotkey('Mod+S')
  save() {}

  render() {
    return html`
      <button @click=${this.save}>
        Save ${this.saveHint.value ? html`<kbd>${this.formatForDisplay.format('Mod+S')}</kbd>` : ''}
      </button>
      <button>${this.shift.value ? 'Delete permanently' : 'Move to trash'}</button>
      ${this.capsLock.value ? html`<span role="status">Caps Lock is on</span>` : ''}
    `
  }
}
```

See [Hotkey Hints](./framework/lit/guides/hotkey-hints), [Held Keys](./framework/lit/guides/held-key-state-helpers), and [Lock Keys](./framework/lit/guides/key-lock-state).

# Alpine

```ts
import Alpine from 'alpinejs'
import { createHotkeysScope } from '@tanstack/alpine-hotkeys'

Alpine.data('toolbar', () => {
  const hotkeys = createHotkeysScope()
  hotkeys.createHotkey('Mod+S', save)
  const hint = hotkeys.createHotkeyHint('Mod+S') // True once Mod is held for a moment
  const shift = hotkeys.createKeyHold('Shift') // True while Shift is down
  const capsLock = hotkeys.createKeyLockState('CapsLock') // true, false, or null

  return {
    get showHint() { return hint.value },
    get isShiftHeld() { return shift.value },
    get capsLockOn() { return capsLock.value === true },
    destroy() { hotkeys.destroy() },
  }
})
```

See [Hotkey Hints](./framework/alpine/guides/hotkey-hints), [Held Keys](./framework/alpine/guides/held-key-state-helpers), and [Lock Keys](./framework/alpine/guides/key-lock-state).

# Ember

```gts
import Component from '@glimmer/component'
import { useFormatForDisplay, useHotkey, useHotkeyHint, useKeyHold, useKeyLockState } from '@tanstack/ember-hotkeys'

export default class Toolbar extends Component {
  formatForDisplay = useFormatForDisplay()
  hint = useHotkeyHint(this, 'Mod+S') // True once Mod is held for a moment
  shift = useKeyHold(this, 'Shift') // True while Shift is down
  capsLock = useKeyLockState(this, 'CapsLock') // true, false, or null
  save = () => saveDocument()

  <template>
    {{useHotkey 'Mod+S' this.save}}
    <button type="button">
      Save {{#if this.hint.value}}<kbd>{{this.formatForDisplay 'Mod+S'}}</kbd>{{/if}}
    </button>
    <button type="button">{{if this.shift.value 'Delete permanently' 'Move to trash'}}</button>
    {{#if this.capsLock.value}}<span role="status">Caps Lock is on</span>{{/if}}
  </template>
}
```

See [Hotkey Hints](./framework/ember/guides/hotkey-hints), [Held Keys](./framework/ember/guides/held-key-state-helpers), and [Lock Keys](./framework/ember/guides/key-lock-state).

# Octane

```tsx
import { useFormatForDisplay, useHotkey, useHotkeyHint, useKeyHold, useKeyLockState } from '@tanstack/octane-hotkeys'

function Toolbar() @{
  useHotkey('Mod+S', save)
  const formatForDisplay = useFormatForDisplay()

  const showSaveHint = useHotkeyHint('Mod+S') // True once Mod is held for a moment
  const isShiftHeld = useKeyHold('Shift') // True while Shift is physically down
  const capsLock = useKeyLockState('CapsLock') // true, false, or null until input

  <div>
    <button onClick={save}>
      Save @if (showSaveHint) { <kbd>{formatForDisplay('Mod+S')}</kbd> }
    </button>
    <button>{isShiftHeld ? 'Delete permanently' : 'Move to trash'}</button>
    @if (capsLock) { <span role="status">Caps Lock is on</span> }
  </div>
}
```

See [Hotkey Hints](./framework/octane/guides/hotkey-hints), [Held Keys](./framework/octane/guides/held-key-state-helpers), and [Lock Keys](./framework/octane/guides/key-lock-state).

# Vanilla

```ts
import {
  formatForDisplay,
  getHotkeyHintStore,
  getHotkeyManager,
  getKeyStateTracker,
  matchesHeldModifiers,
} from '@tanstack/hotkeys'

const manager = getHotkeyManager()
const tracker = getKeyStateTracker()
const hints = getHotkeyHintStore() // Lists held modifiers once held for 250 ms

const saveKey = document.querySelector<HTMLElement>('#save kbd')!
const deleteButton = document.querySelector<HTMLButtonElement>('#delete')!
const capsLockWarning = document.querySelector<HTMLElement>('#caps-lock')!

manager.register('Mod+S', () => save())
saveKey.textContent = formatForDisplay('Mod+S')

function render() {
  // Shows the badge while Mod is held and the hotkey can fire
  saveKey.hidden = !(
    matchesHeldModifiers('Mod+S', hints.state.heldKeys) && manager.hasActiveRegistration('Mod+S')
  )
  deleteButton.textContent = tracker.isKeyHeld('Shift') ? 'Delete permanently' : 'Move to trash'
  // true, false, or null until the browser reports it
  capsLockWarning.hidden = tracker.store.state.locks.CapsLock !== true
}

render()
hints.subscribe(render)
manager.registrations.subscribe(render)
tracker.store.subscribe(render)
```

See [Hotkey Hints](./framework/vanilla/guides/hotkey-hints), [Held Keys](./framework/vanilla/guides/held-key-state-helpers), and [Lock Keys](./framework/vanilla/guides/key-lock-state).

<!-- ::end:framework -->

### Devtools

Inspect active registrations, scopes, declared app hotkeys, held keys, lock keys, and live sequence progress in real time, and trigger callbacks directly from the panel while developing:

<!-- ::start:framework -->

# React

```tsx
import { TanStackDevtools } from '@tanstack/react-devtools'
import { hotkeysDevtoolsPlugin } from '@tanstack/react-hotkeys-devtools'

function App() {
  // Automatically strips to a no-op outside development mode
  return <TanStackDevtools plugins={[hotkeysDevtoolsPlugin()]} />
}
```

See [Devtools](./devtools).

# Preact

```tsx
import { TanStackDevtools } from '@tanstack/preact-devtools'
import { hotkeysDevtoolsPlugin } from '@tanstack/preact-hotkeys-devtools'

function App() {
  // Automatically strips to a no-op outside development mode
  return <TanStackDevtools plugins={[hotkeysDevtoolsPlugin()]} />
}
```

See [Devtools](./devtools).

# Solid

```tsx
import { TanStackDevtools } from '@tanstack/solid-devtools'
import { hotkeysDevtoolsPlugin } from '@tanstack/solid-hotkeys-devtools'

function App() {
  // Automatically strips to a no-op outside development mode
  return <TanStackDevtools plugins={[hotkeysDevtoolsPlugin()]} />
}
```

See [Devtools](./devtools).

# Angular

```ts
import { isDevMode } from '@angular/core'
import { provideTanStackDevtools } from '@tanstack/angular-devtools/provider'
import { hotkeysDevtoolsPlugin } from '@tanstack/angular-hotkeys-devtools'

export const appConfig = {
  providers: [
    ...(isDevMode()
      ? [provideTanStackDevtools(() => ({ plugins: [hotkeysDevtoolsPlugin()] }))]
      : []),
  ],
}
```

See [Devtools](./devtools).

# Vue

```vue
<script setup lang="ts">
import { HotkeysDevtoolsPanel } from '@tanstack/vue-hotkeys-devtools'
</script>

<template>
  <AppContent />
  <!-- Automatically renders as a no-op outside development mode -->
  <HotkeysDevtoolsPanel />
</template>
```

See [Devtools](./devtools).

# Svelte

```svelte
<script lang="ts">
  import { TanStackDevtools } from '@tanstack/svelte-devtools'
  import { hotkeysDevtoolsPlugin } from '@tanstack/svelte-hotkeys-devtools'
</script>

{#if import.meta.env.DEV}
  <TanStackDevtools plugins={[hotkeysDevtoolsPlugin()]} />
{/if}
```

See [Devtools](./devtools).

# Lit

Lit does not currently ship a dedicated Hotkeys devtools adapter. See [Devtools](./devtools) for supported frameworks.

# Alpine

Alpine does not currently ship a dedicated Hotkeys devtools adapter. See [Devtools](./devtools) for supported frameworks.

# Ember

Ember does not currently ship a dedicated Hotkeys devtools adapter. See [Devtools](./devtools) for supported frameworks.

# Octane

Octane does not currently ship a dedicated Hotkeys devtools adapter. See [Devtools](./devtools) for supported frameworks.

# Vanilla

```ts
// devtools.ts: load it only in development, such as behind import.meta.env.DEV
import { TanStackDevtoolsCore } from '@tanstack/devtools'
import { HOTKEYS_DEVTOOLS_PLUGIN_NAME, HotkeysDevtoolsCore } from '@tanstack/hotkeys-devtools'

let panel: InstanceType<typeof HotkeysDevtoolsCore> | undefined

new TanStackDevtoolsCore({
  plugins: [
    {
      name: HOTKEYS_DEVTOOLS_PLUGIN_NAME,
      // The dock calls render again when its theme or open state changes
      render: (el, props) => {
        panel?.unmount()
        panel = new HotkeysDevtoolsCore()
        void panel.mount(el, props)
      },
      destroy: () => {
        panel?.unmount()
        panel = undefined
      },
    },
  ],
}).mount(document.body.appendChild(document.createElement('div')))
```

See [Devtools](./devtools).

<!-- ::end:framework -->

## Get started with your framework

Jump straight to the Quick Start for your framework:

- [React](framework/react/quick-start) · [Preact](framework/preact/quick-start) · [Solid](framework/solid/quick-start) · [Angular](framework/angular/quick-start) · [Vue](framework/vue/quick-start)
- [Svelte](framework/svelte/quick-start) · [Lit](framework/lit/quick-start) · [Alpine](framework/alpine/quick-start) · [Ember](framework/ember/quick-start) · [Octane](framework/octane/quick-start) · [Vanilla](framework/vanilla/quick-start)

Using JavaScript or TypeScript without a framework? Start with the [Vanilla Quick Start](./framework/vanilla/quick-start), which uses `@tanstack/hotkeys` directly.
