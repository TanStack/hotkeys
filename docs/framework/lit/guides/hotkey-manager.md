---
title: Use the Hotkey Manager Outside Lit Elements
id: hotkey-manager
description: Register hotkeys, inspect registrations, activate scopes, match sequences standalone, and parse or validate hotkey strings outside Lit elements.
---

Inside Lit elements, the `@hotkey` decorator and `HotkeyController` handle registration, cleanup, and binding callbacks to the host element for you. Reach for `HotkeyManager` directly for code outside Lit elements (such as a third-party chart, canvas library, or imperative modal wrapper) and for activating scopes.

Every shortcut on the page shares a single `HotkeyManager` instance that owns the DOM event listeners, matches key presses, tracks sequence progress, and evaluates scopes. Access it with `getHotkeyManager()`:

```ts
import { getHotkeyManager } from '@tanstack/lit-hotkeys'

const manager = getHotkeyManager()
```

## Register a hotkey

`manager.register` accepts the same hotkeys and options as `@hotkey` and `HotkeyController`, and returns a handle you can update or unregister:

```ts
const handle = manager.register('Mod+K', () => openCommandPalette())

handle.setOptions({ enabled: false }) // Merges updated options
handle.callback = () => openSearch() // Updates callback in place
handle.unregister() // Removes the registration
```

Keep these differences from `@hotkey` and `HotkeyController` in mind:

- **Manual cleanup:** registrations stay active until you call `handle.unregister()`.
- **Read once:** the manager does not re-read the hotkey or options object, so call `handle.setOptions(...)` to change options later. `enabled` can still be a function that runs on each keypress.
- **DOM targets only:** pass a DOM element, `document`, or `window`. A `null` target returns a no-op handle, while omitting `target` (or passing `target: undefined`) listens on `document`.
- **SSR safe:** during server rendering, `register` returns a no-op handle.

For example, attaching shortcuts inside a vanilla chart plugin:

```ts
import { getHotkeyManager } from '@tanstack/lit-hotkeys'

export function attachChartHotkeys(chart: Chart, element: HTMLElement) {
  const manager = getHotkeyManager()
  const handles = [
    manager.register('I', () => chart.zoomIn(), { target: element }),
    manager.register('O', () => chart.zoomOut(), { target: element }),
  ]

  return () => handles.forEach((handle) => handle.unregister())
}
```

## Read registrations

Inside Lit elements, subscribe with `HotkeyRegistrationsController` (see [Cheat Sheets & Command Palettes](./cheat-sheet-ui-helpers#list-the-hotkeys-on-screen)). Outside elements, query or subscribe to the manager directly:

```ts
manager.getRegistrationCount() // Total registered hotkeys
manager.isRegistered('Mod+S') // Whether any registration matches
manager.isRegistered('Escape', panelElement) // Whether one matches on that target
```

`isRegistered` uses canonical matching just like duplicate detection, so `'Meta+S'` matches a `'Mod+S'` registration on macOS.

`manager.registrations` is a [TanStack Store](https://tanstack.com/store) holding a `Map` of registrations by ID:

```ts
const subscription = manager.registrations.subscribe((registrations) => {
  console.log(`${registrations.size} hotkeys registered`)
})

subscription.unsubscribe()
```

Keep subscribers lightweight because this store updates whenever a hotkey fires or a sequence step advances. Raw registrations include `callback`; pass one to `toHotkeyRegistrationView` if you want the callback-free view shape returned by `HotkeyRegistrationsController`.

## Activate a scope

Lit has no provider component, so `getHotkeyManager().activateScope` is how you turn scopes on and off, both inside Lit elements (see [Add scopes](../quick-start#add-scopes-optional)) and for non-Lit UI such as an imperative dialog library:

```ts
const releaseScope = manager.activateScope('image-viewer', { exclusive: true })
const close = manager.register('Escape', () => viewer.close(), {
  scope: 'image-viewer',
})

// Clean up when the viewer closes
close.unregister()
releaseScope()
```

`activateScope` returns a release function, and a scope stays active until every activation of it is released. It accepts `exclusive` (`true` or `{ allow: [...] }` to keep listed scopes active) and `parent` (to give it precedence over an ancestor scope, defaulting to `'global'`).

An exclusive scope suspends every other scope, including `'global'`, until it is released. Scopes nested in it stay active, and `{ allow: ['global'] }` keeps the listed scopes working too. When two active scopes share a hotkey, a nested scope beats its parent, and otherwise the most recently activated scope wins. The same order picks the exclusive scope when several are active, and only that scope's `allow` list applies.

### Read scope state

Call `manager.isScopeActive(scope)` to check whether a scope can currently fire, or read the reactive `manager.scopes` store:

- `active`: active scopes ordered lowest-to-highest precedence (`'global'` is always active and omitted here)
- `exclusive`: currently controlling exclusive scope, or `null`
- `allowed`: active scopes permitted by the exclusive scope
- `suspended`: active scopes paused by an exclusive scope (may include `'global'`)
- `characterKeysSuspended`: whether character-key shortcuts are suspended

Inside Lit elements, subscribe to the same state with `HotkeyScopesStateController`:

```ts
import { LitElement, html, nothing } from 'lit'
import { customElement } from 'lit/decorators.js'
import { HotkeyScopesStateController } from '@tanstack/lit-hotkeys'

@customElement('keyboard-owner')
class KeyboardOwner extends LitElement {
  private scopes = new HotkeyScopesStateController(this)

  render() {
    const { exclusive } = this.scopes.value
    return exclusive ? html`<p>Shortcuts belong to ${exclusive}</p>` : nothing
  }
}
```

See the [Scopes example](../examples/scopes) for nested, exclusive, and allowed scopes.

### Suspend character-key shortcuts

Call `manager.setSuspendCharacterKeys(true)` to pause document-level character-key shortcuts (`K`, `?`, `['G', 'H']`), and pass `false` to turn them back on:

```ts
manager.setSuspendCharacterKeys(true)
manager.setSuspendCharacterKeys(false)
```

Hotkeys with `Control`, `Alt`, or `Meta`, non-character keys like `Escape`, and element-targeted hotkeys keep working. The setting is app-wide, and the last call wins. Read it from `manager.scopes.state.characterKeysSuspended`. Inside Lit, use `SuspendCharacterKeysController` instead (see [Accessibility](./accessibility#let-users-turn-off-character-key-shortcuts)).

## Reset sequence progress

Call `manager.resetSequenceProgress()` to clear partial progress on all active sequences (for example, when an external UI action cancels a pending command).

## Match a sequence on your own

To match a multi-step sequence inside your own `keydown` listener without registering on `HotkeyManager`, use `createSequenceMatcher`:

```ts
import { createSequenceMatcher } from '@tanstack/lit-hotkeys'

const matcher = createSequenceMatcher(['G', 'G'], { timeout: 1000 })

document.addEventListener('keydown', (event) => {
  if (matcher.match(event)) scrollToTop()
})
```

The matcher tracks its own state via `getProgress()` and `reset()`. Standalone matchers do not check `ignoreInputs`, call `preventDefault()`, or evaluate scopes, so handle those in your listener if needed.

## Core hotkey utilities

When building custom persistence, import/export flows, or validation outside elements, `@tanstack/lit-hotkeys` re-exports the core string helpers:

```ts
import {
  areHotkeysEqual,
  normalizeHotkey,
  parseHotkey,
  validateHotkey,
} from '@tanstack/lit-hotkeys'

const parsed = parseHotkey('Mod+[KeyS]', 'mac')
if (parsed.code !== undefined) {
  console.log(parsed.code) // 'KeyS' (parsed.key is undefined)
}
const stored = normalizeHotkey(parsed, 'mac') // 'Mod+[KeyS]'
```

- **Normalize before saving:** `parseHotkey` resolves `Mod` for a specific platform (`meta: true` on macOS). Pass that same platform to `normalizeHotkey` to restore `'Mod+...'` before saving portable bindings. (Keep the original string if an explicit `Meta+S` must stay platform-specific.)
- **Compare and narrow bindings:** `areHotkeysEqual(a, b)` checks semantic equality after resolving modifiers (`'Mod+S'` equals `'Meta+S'` on macOS). `isHotkeySequence` narrows a `Hotkey` to a sequence, and `simplifyHotkey` unwraps a one-step sequence into a chord.
- **Validate untrusted strings:** `validateHotkey` checks syntax on strings loaded from storage or user input and returns `{ valid, errors, warnings }`, where each issue includes a machine-readable `reason` (such as `'unknown-modifier'`), the offending `part`, and the zero-based `step` index for sequences.

For resetting singletons in unit tests, see [Testing](./testing). For the complete method list, see the [`HotkeyManager` reference](../../../reference/classes/HotkeyManager.md).
