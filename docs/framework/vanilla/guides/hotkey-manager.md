---
title: Use the Hotkey Manager in JavaScript
id: hotkey-manager
description: Inspect registrations, activate scopes, suspend character-key shortcuts, match key events in your own listeners, and parse or validate hotkey strings with the HotkeyManager in plain JavaScript.
---

Every shortcut on the page shares a single `HotkeyManager` instance that owns the DOM event listeners, matches key presses, tracks sequence progress, and evaluates scopes. Access it with `getHotkeyManager()`:

```ts
import { getHotkeyManager } from '@tanstack/hotkeys'

const manager = getHotkeyManager()
```

[Hotkeys](./hotkeys) covers `manager.register`, its options, and the handle it returns. This guide covers the rest of the manager: reading registrations, scopes, and sequence progress. It also covers the helpers that match key events in listeners you already have, and the string utilities for stored bindings.

## Read registrations

Query the manager directly:

```ts
manager.getRegistrationCount() // Total registered hotkeys
manager.isRegistered('Mod+S') // Whether any registration matches
manager.isRegistered('Escape', panelElement) // Whether one matches on that target
manager.hasActiveRegistration('Mod+S') // Whether one can fire right now
```

`isRegistered` uses canonical matching just like duplicate detection, so `'Meta+S'` matches a `'Mod+S'` registration on macOS. `hasActiveRegistration` also checks that the registration is enabled, that its scope is active, and, for an element target, that focus is inside the element.

`manager.registrations` is a store compatible with [TanStack Store](https://tanstack.com/store), holding a `Map` of registrations by ID. Read `manager.registrations.state`, or subscribe to changes:

```ts
const subscription = manager.registrations.subscribe((registrations) => {
  console.log(`${registrations.size} hotkeys registered`)
})

subscription.unsubscribe()
```

Keep subscribers lightweight because this store updates whenever a hotkey fires or a sequence step advances. Raw registrations include `callback`. Pass one to `toHotkeyRegistrationView` to get a view without the callback, with a `status` of `'active'`, `'suspended'`, or `'disabled'` and a `trigger()` function. To render the list as a cheat sheet, see [Cheat Sheets & Command Palettes](./cheat-sheet-ui-helpers#list-the-hotkeys-on-screen).

## Activate a scope

Every hotkey belongs to a scope, `'global'` unless you pass `scope`. `'global'` is always active. Any other scope is active only while you activate it with `manager.activateScope`, so its hotkeys fire only during that time:

```ts
const releaseScope = manager.activateScope('image-viewer', { exclusive: true })
const close = manager.register('Escape', () => viewer.close(), {
  scope: 'image-viewer',
})

// Clean up when the viewer closes
close.unregister()
releaseScope()
```

`activateScope` returns a release function, and a scope stays active until every activation of it is released. You can register a scope's hotkeys before or after you activate it. They wait, suspended, while the scope is inactive. `activateScope` accepts these options:

- `exclusive`: `true` to suspend every other scope while this one is active, or `{ allow: [...] }` to keep the listed scopes active too.
- `parent`: the scope this one is nested in, which gives it precedence over that ancestor. Defaults to `'global'`.

An exclusive scope suspends every other scope, including `'global'`, until it is released. Scopes nested in it stay active, and `{ allow: ['global'] }` keeps the listed scopes working too. When two active scopes share a hotkey, a nested scope beats its parent, and otherwise the most recently activated scope wins. The same order picks the exclusive scope when several are active, and only that scope's `allow` list applies.

The key press that activates a scope does not fire that scope's hotkeys. For example, if `Enter` opens a dialog and activates its scope, the dialog's own `Enter` hotkey waits for the next press.

### Nest scopes

Pass `parent` when one piece of UI opens inside another, such as a confirmation inside a settings dialog:

```ts
const releaseSettings = manager.activateScope('settings', { exclusive: true })
const releaseConfirm = manager.activateScope('confirm-reset', {
  parent: 'settings',
})

// 'confirm-reset' stays active inside the exclusive 'settings' scope,
// and its Escape hotkey beats the one in 'settings'
manager.register('Escape', () => closeSettings(), { scope: 'settings' })
manager.register('Escape', () => cancelReset(), { scope: 'confirm-reset' })
```

A nested scope outranks its parent even when you activate it first.

### Read scope state

Call `manager.isScopeActive(scope)` to check whether a scope can currently fire, or read the reactive `manager.scopes` store:

- `active`: active scopes ordered lowest-to-highest precedence (`'global'` is always active and omitted here)
- `exclusive`: currently controlling exclusive scope, or `null`
- `allowed`: active scopes permitted by the exclusive scope
- `suspended`: active scopes paused by an exclusive scope (may include `'global'`)
- `characterKeysSuspended`: whether character-key shortcuts are suspended

Subscribe to it to keep the page in sync:

```html
<p id="keyboard-owner" hidden></p>
```

```ts
const owner = document.querySelector<HTMLElement>('#keyboard-owner')!

function renderOwner({ exclusive }: HotkeyScopesState) {
  owner.hidden = exclusive === null
  owner.textContent = exclusive ? `Shortcuts belong to ${exclusive}` : ''
}

renderOwner(manager.scopes.state)
const subscription = manager.scopes.subscribe(renderOwner)
```

`subscribe` does not call the listener right away, so render the current state once yourself. Call `subscription.unsubscribe()` when the element goes away.

### Suspend character-key shortcuts

Call `manager.setSuspendCharacterKeys(true)` to pause document-level character-key shortcuts (`K`, `?`, `['G', 'H']`), and pass `false` to turn them back on:

```ts
manager.setSuspendCharacterKeys(true)
manager.setSuspendCharacterKeys(false)
manager.setSuspendCharacterKeys((suspended) => !suspended) // Toggle
```

Hotkeys with `Control`, `Alt`, or `Meta`, non-character keys like `Escape`, and element-targeted hotkeys keep working. The setting is app-wide, and the last call wins. Read it from `manager.scopes.state.characterKeysSuspended`. To build the settings toggle that WCAG 2.1.4 calls for, see [Accessibility](./accessibility#let-users-turn-off-character-key-shortcuts).

## Reset sequence progress

Call `manager.resetSequenceProgress()` to clear partial progress on all active sequences (for example, when an external UI action cancels a pending command).

## Match key events in your own listeners

When code already has its own `keydown` listener, such as a canvas or a third-party editor, you can match chords there without registering them on the manager.

`matchesKeyboardEvent` returns whether an event matches a chord, using the same matching rules as `register`:

```ts
import { matchesKeyboardEvent } from '@tanstack/hotkeys'

canvas.addEventListener('keydown', (event) => {
  if (matchesKeyboardEvent(event, 'Mod+Z')) {
    event.preventDefault()
    undo()
  }
})
```

`createHotkeyChordHandler` wraps that check in a listener. It calls `preventDefault()` and `stopPropagation()` on a match unless you pass `false` for them. `createMultiHotkeyChordHandler` takes a map of chords to callbacks and runs only the first match:

```ts
import {
  createHotkeyChordHandler,
  createMultiHotkeyChordHandler,
} from '@tanstack/hotkeys'

canvas.addEventListener(
  'keydown',
  createHotkeyChordHandler('Mod+S', () => saveDrawing()),
)

canvas.addEventListener(
  'keydown',
  createMultiHotkeyChordHandler({
    'Mod+Z': () => undo(),
    'Mod+Shift+Z': () => redo(),
  }),
)
```

These helpers match one event at a time. They do not check `ignoreInputs`, scopes, or `enabled`, do not detect conflicts, and do not appear in `manager.registrations` or devtools. Prefer `register` with a `target` unless the listener must stay in your own code.

## Match a sequence on your own

To match a multi-step sequence inside your own `keydown` listener without registering on `HotkeyManager`, use `createSequenceMatcher`:

```ts
import { createSequenceMatcher } from '@tanstack/hotkeys'

const matcher = createSequenceMatcher(['G', 'G'], { timeout: 1000 })

document.addEventListener('keydown', (event) => {
  if (matcher.match(event)) scrollToTop()
})
```

The matcher tracks its own state via `getProgress()` and `reset()`. Standalone matchers do not check `ignoreInputs`, call `preventDefault()`, or evaluate scopes, so handle those in your listener if needed.

## Core hotkey utilities

When building custom persistence, import and export flows, or validation, use the core string helpers:

```ts
import {
  areHotkeysEqual,
  normalizeHotkey,
  parseHotkey,
  validateHotkey,
} from '@tanstack/hotkeys'

const parsed = parseHotkey('Mod+[KeyS]', 'mac')
if (parsed.code !== undefined) {
  console.log(parsed.code) // 'KeyS' (parsed.key is undefined)
}
const stored = normalizeHotkey(parsed, 'mac') // 'Mod+[KeyS]'
```

- **Normalize before saving:** `parseHotkey` resolves `Mod` for a specific platform (`meta: true` on macOS). Pass that same platform to `normalizeHotkey` to restore `'Mod+...'` before saving portable bindings. Keep the original string if an explicit `Meta+S` must stay platform-specific.
- **Compare and narrow bindings:** `areHotkeysEqual(a, b)` checks semantic equality after resolving modifiers (`'Mod+S'` equals `'Meta+S'` on macOS). `isHotkeySequence` narrows a `Hotkey` to a sequence, and `simplifyHotkey` unwraps a one-step sequence into a chord.
- **Validate untrusted strings:** `validateHotkey` checks syntax on strings loaded from storage or user input and returns `{ valid, errors, warnings }`, where each issue includes a machine-readable `reason` (such as `'unknown-modifier'`), the offending `part`, and the zero-based `step` index for sequences.

For resetting singletons in unit tests, see [Testing](./testing). For the complete method list, see the [`HotkeyManager` reference](../../../reference/classes/HotkeyManager.md).
