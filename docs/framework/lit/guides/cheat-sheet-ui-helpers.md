---
title: Cheat Sheets & Command Palettes in Lit
id: cheat-sheet-ui-helpers
description: Build a keyboard shortcut cheat sheet, help dialog, or command palette in Lit directly from your registered or declared hotkeys so the UI never drifts out of sync.
---

Hand-maintained shortcut tables almost always drift out of sync with real handlers. Instead, build cheat sheets and command palettes directly from the hotkeys TanStack Hotkeys already tracks, formatted with `FormatForDisplayController` (see [Formatting & Display](./formatting-display)).

Two controllers cover the two common setups:

- **`HotkeyRegistrationsController`** returns currently connected registrations from `@hotkey` and `HotkeyController`. Use it for smaller apps, context-sensitive help lists, and command palettes that run active actions.
- **`AppHotkeysController`** returns every declared [App (Global) Hotkey](./app-hotkeys), including shortcuts on views that have not connected yet. Use it for app-wide cheat sheets and settings screens.

## Add display metadata with `meta`

Attach `meta` (`name`, plus optional `description` and `group`) to shortcuts you want to display:

```ts
@hotkey('Mod+S', { meta: { name: 'Save', group: 'File' } })
save() {}

@hotkey('Mod+Shift+S', { meta: { name: 'Save as', group: 'File' } })
saveAs() {}

@hotkey(['G', 'H'], { meta: { name: 'Go home', group: 'Navigation' } })
goHome() {}
```

`meta` has no effect on key matching. You can pass it inline. Keep its fields primitive (`string`, `number`, `boolean`) so cheat sheets update cleanly whenever a label changes.

To add custom fields such as `icon`, augment `HotkeyMeta`:

```ts
export {} // Makes this file a module, so it extends the package instead of replacing it

declare module '@tanstack/lit-hotkeys' {
  interface HotkeyMeta {
    icon?: string
  }
}
```

## List the hotkeys on screen

`HotkeyRegistrationsController` subscribes to connected registrations in its `hotkeys` property and updates its host automatically as elements connect, disconnect, or change scopes:

```ts
import { LitElement, html } from 'lit'
import { customElement } from 'lit/decorators.js'
import {
  FormatForDisplayController,
  HotkeyRegistrationsController,
} from '@tanstack/lit-hotkeys'

@customElement('shortcut-list')
class ShortcutList extends LitElement {
  private registrations = new HotkeyRegistrationsController(this)
  private formatForDisplay = new FormatForDisplayController(this)

  render() {
    const active = this.registrations.hotkeys.filter(
      (reg) => reg.options.meta?.name && reg.status === 'active',
    )

    return html`
      <dl>
        ${active.map(
          (reg) => html`
            <div>
              <dt>${reg.options.meta?.name}</dt>
              <dd><kbd>${this.formatForDisplay.format(reg.hotkey)}</kbd></dd>
            </div>
          `,
        )}
      </dl>
    `
  }
}
```

Filtering by `meta?.name` leaves out unnamed helper shortcuts like a dialog's `Escape`. Each registration's `status` tells you whether it can currently fire:

- **`'active'`:** enabled and nothing suspends it.
- **`'suspended'`:** enabled, but its [scope](./hotkey-manager#activate-a-scope) is inactive/suspended or [character keys are suspended](./accessibility#turn-them-off).
- **`'disabled'`:** `enabled` is `false`.

Each entry also includes `id`, `hotkey`, `options`, `target`, `triggerCount`, `trigger()`, and (for platform-object registrations) `platformHotkeys`. Chord entries (`kind === 'chord'`) add `parsedChord`; sequence entries (`kind === 'sequence'`) add `parsedSequence` and `matchedStepCount`.

### Deduplicating alternates in a list

When a hotkey declares [alternates](./hotkeys#add-more-hotkeys-for-one-action), each active binding registers as its own entry, and every alternate entry sets `alternateOf` to the primary entry's `id`. To display one row per action, filter first and keep the first entry per `alternateOf ?? id` group:

```ts
const seen = new Set<string>()
const active = this.registrations.hotkeys.filter((reg) => reg.status === 'active')
const unique = active.filter((reg) => {
  const groupId = reg.alternateOf ?? reg.id
  if (seen.has(groupId)) return false
  seen.add(groupId)
  return true
})
```

Filtering by `status` before deduplicating ensures an active alternate still appears if the primary binding is suspended.

## List every app hotkey

`AppHotkeysController.list` returns every declared [App (Global) Hotkey](./app-hotkeys) in declaration order, even when nothing has connected it yet, deduplicated to one item per ID:

```ts
import { LitElement, html } from 'lit'
import { customElement } from 'lit/decorators.js'
import {
  AppHotkeysController,
  FormatForDisplayController,
} from '@tanstack/lit-hotkeys'

@customElement('cheat-sheet')
class CheatSheet extends LitElement {
  private app = new AppHotkeysController(this)
  private formatForDisplay = new FormatForDisplayController(this)

  render() {
    return html`
      <ul>
        ${this.app.list.map(
          ({ appHotkey, status, isCustom }) => html`
            <li data-status=${status}>
              ${appHotkey.meta?.name}:
              ${(appHotkey.hotkey &&
                this.formatForDisplay.format(appHotkey.hotkey)) ||
              'Unassigned'}
              ${isCustom ? ' (custom)' : ''}
            </li>
          `,
        )}
      </ul>
    `
  }
}
```

| Status | Meaning |
| --- | --- |
| `'active'` | At least one registration is `'active'` |
| `'suspended'` | Enabled registrations exist, but none can fire (scope or character keys suspended) |
| `'disabled'` | Registered, but every registration has `enabled: false` |
| `'inactive'` | Has a hotkey assigned, but no element has connected it yet |
| `'unbound'` | No hotkey assigned (`null`), or none for the current platform |

`AppHotkeysController` reads declarations published with `provideAppHotkeys`. If your app mixes declared app hotkeys with local element hotkeys, combine both lists by filtering out registrations that already have an `appHotkeyId`:

```ts
const localOnly = this.registrations.hotkeys.filter(
  (reg) => reg.options.appHotkeyId === undefined && reg.options.meta?.name,
)
```

### Group the list by section

Group items by `meta.group` for scannable cheat sheet sections:

```ts
render() {
  const items = this.app.list
  const groups = [...new Set(items.map((item) => item.appHotkey.meta?.group))]

  return groups.map(
    (group) => html`
      <section>
        <h3>${group ?? 'Other'}</h3>
        <ul>
          ${items
            .filter((item) => item.appHotkey.meta?.group === group)
            .map(() => html`<li>...</li>`)}
        </ul>
      </section>
    `,
  )
}
```

For individual keycap styling, pass `parts: true` to `this.formatForDisplay.format(...)`. On RTL pages, add `dir="ltr"` to `<kbd>` or the keycap wrapper (see [Keep labels in order on right-to-left pages](./formatting-display#keep-labels-in-order-on-right-to-left-pages)).

## Open a cheat sheet with a hotkey

Activate an `exclusive` scope while your cheat sheet dialog is connected so pressing shortcuts while browsing the list does not trigger actions behind the modal:

```ts
import { LitElement, html, nothing } from 'lit'
import { customElement, state } from 'lit/decorators.js'
import { getHotkeyManager, hotkey } from '@tanstack/lit-hotkeys'
import { appHotkeys } from './app-hotkeys'

// Declared with defineAppHotkeys:
// 'help.shortcuts': { hotkey: 'Mod+/', meta: { name: 'Keyboard shortcuts', group: 'Help' } }

@customElement('my-app')
class MyApp extends LitElement {
  @state() private isOpen = false

  @hotkey(appHotkeys['help.shortcuts'])
  openCheatSheet() {
    this.isOpen = true
  }

  render() {
    return html`
      <main-view></main-view>
      ${this.isOpen
        ? html`<cheat-sheet-dialog
            @close=${() => (this.isOpen = false)}
          ></cheat-sheet-dialog>`
        : nothing}
    `
  }
}

@customElement('cheat-sheet-dialog')
class CheatSheetDialog extends LitElement {
  private releaseScope?: () => void

  connectedCallback() {
    super.connectedCallback()
    this.releaseScope = getHotkeyManager().activateScope('cheat-sheet', {
      exclusive: true,
    })
  }

  disconnectedCallback() {
    super.disconnectedCallback()
    this.releaseScope?.()
  }

  @hotkey('Escape', { scope: 'cheat-sheet' })
  closeOnEscape() {
    this.close()
  }

  // Register the toggle inside too because exclusive suspends outer hotkeys
  @hotkey(appHotkeys['help.shortcuts'], { scope: 'cheat-sheet' })
  closeOnToggle() {
    this.close()
  }

  close() {
    this.dispatchEvent(new CustomEvent('close'))
  }

  render() {
    return html`
      <div role="dialog" aria-label="Keyboard shortcuts">
        <cheat-sheet></cheat-sheet>
      </div>
    `
  }
}
```

While the dialog is open, `AppHotkeysController.list` still lists every shortcut (marking background ones as `'suspended'`). If you bind `?` to open your cheat sheet, remember WCAG 2.1.4 requires a way to turn off or remap single-key shortcuts (see [Accessibility](./accessibility#let-users-turn-off-character-key-shortcuts)).

### Show every shortcut on the page

While a cheat sheet is open, the page behind it can show its shortcuts too, next to the buttons they belong to. Set the [hint mode](./hotkey-hints#always-show-hints-or-turn-them-off) to `'all'` while the dialog is open, and put the earlier mode back when it closes:

```ts
@customElement('cheat-sheet-dialog')
class CheatSheetDialog extends LitElement {
  private hintMode = new HotkeyHintModeController(this)
  private previousMode = this.hintMode.value

  connectedCallback() {
    super.connectedCallback()
    this.previousMode = this.hintMode.value
    this.hintMode.value = 'all'
  }

  disconnectedCallback() {
    super.disconnectedCallback()
    this.hintMode.value = this.previousMode
  }
}
```

`'all'` shows every `HotkeyHintController` on the page, including hotkeys that the exclusive scope suspends.

## Build a command palette with `trigger()`

Every entry from `HotkeyRegistrationsController.hotkeys` includes a `trigger()` method that runs its registered callback programmatically without a keypress. That lets you build a command palette directly from your connected hotkeys:

```ts
import { LitElement, html } from 'lit'
import { customElement } from 'lit/decorators.js'
import { HotkeyRegistrationsController } from '@tanstack/lit-hotkeys'

@customElement('palette-commands')
class PaletteCommands extends LitElement {
  private registrations = new HotkeyRegistrationsController(this)

  render() {
    const commands = this.registrations.hotkeys.filter(
      (reg) => reg.options.meta?.name && reg.status !== 'disabled',
    )

    return html`
      <ul>
        ${commands.map(
          (reg) => html`
            <li>
              <button type="button" @click=${() => reg.trigger()}>
                ${reg.options.meta?.name}
              </button>
            </li>
          `,
        )}
      </ul>
    `
  }
}
```

Notice the filter uses `status !== 'disabled'` instead of `status === 'active'`. A command palette usually opens in its own `exclusive` scope, which marks page hotkeys as `'suspended'`. `trigger()` checks only `enabled` so suspended page actions can still run when chosen from the palette, returns whether the callback ran, increments `triggerCount`, and, for a sequence, ends its attempt in progress.

By default, `trigger()` passes a synthetic `KeyboardEvent` (with `target: null`) and does not call `preventDefault` or `stopPropagation`. Pass your own event (`reg.trigger(event)`) if your callback inspects it.

See the [Kitchen Sink example](../examples/kitchen-sink) for a complete grouped cheat sheet with live statuses and rebinding.
