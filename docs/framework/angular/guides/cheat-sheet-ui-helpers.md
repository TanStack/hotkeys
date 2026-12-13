---
title: Cheat Sheets & Command Palettes in Angular
id: cheat-sheet-ui-helpers
description: Build a keyboard shortcut cheat sheet, help dialog, or command palette in Angular directly from your registered or declared hotkeys so the UI never drifts out of sync.
---

Hand-maintained shortcut tables almost always drift out of sync with real handlers. Instead, build cheat sheets and command palettes directly from the hotkeys TanStack Hotkeys already tracks, formatted with `injectFormatForDisplay` (see [Formatting & Display](./formatting-display)).

Two functions cover the two common setups (both return signals):

- **`injectHotkeyRegistrations()`** returns currently live registrations from `injectHotkey` and `injectHotkeys`. Use it for smaller apps, context-sensitive help lists, and command palettes that run active actions.
- **`injectAppHotkeyList()`** returns every declared [App (Global) Hotkey](./app-hotkeys), including shortcuts on routes that have not rendered yet. Use it for app-wide cheat sheets and settings screens.

## Add display metadata with `meta`

Attach `meta` (`name`, plus optional `description` and `group`) to shortcuts you want to display:

```ts
injectHotkeys([
  {
    hotkey: 'Mod+S',
    callback: () => this.save(),
    options: { meta: { name: 'Save', group: 'File' } },
  },
  {
    hotkey: 'Mod+Shift+S',
    callback: () => this.saveAs(),
    options: { meta: { name: 'Save as', group: 'File' } },
  },
  {
    hotkey: ['G', 'H'],
    callback: () => this.goHome(),
    options: { meta: { name: 'Go home', group: 'Navigation' } },
  },
])
```

`meta` has no effect on key matching. You can pass it inline. Keep its fields primitive (`string`, `number`, `boolean`) so cheat sheets update cleanly whenever a label changes.

To add custom fields such as `icon`, augment `HotkeyMeta`:

```ts
export {} // Makes this file a module, so it extends the package instead of replacing it

declare module '@tanstack/angular-hotkeys' {
  interface HotkeyMeta {
    icon?: string
  }
}
```

## List the hotkeys on screen

`injectHotkeyRegistrations()` subscribes to live registrations and updates automatically as components are created, destroyed, or change scopes:

```ts
import { Component, computed } from '@angular/core'
import {
  injectFormatForDisplay,
  injectHotkeyRegistrations,
} from '@tanstack/angular-hotkeys'

@Component({
  selector: 'app-shortcut-list',
  template: `
    <dl>
      @for (reg of named(); track reg.id) {
        <div>
          <dt>{{ reg.options.meta?.name }}</dt>
          <dd>
            <kbd>{{ formatForDisplay(reg.hotkey) }}</kbd>
          </dd>
        </div>
      }
    </dl>
  `,
})
export class ShortcutListComponent {
  readonly formatForDisplay = injectFormatForDisplay()
  private readonly registrations = injectHotkeyRegistrations()
  readonly named = computed(() =>
    this.registrations().filter(
      (reg) => reg.options.meta?.name && reg.status === 'active',
    ),
  )
}
```

Filtering by `meta?.name` leaves out unnamed helper shortcuts like a dialog's `Escape`. Each registration's `status` tells you whether it can currently fire:

- **`'active'`:** enabled and nothing suspends it.
- **`'suspended'`:** enabled, but its [scope](./provide-hotkeys-and-scopes) is inactive/suspended or [character keys are suspended](./accessibility#turn-them-off).
- **`'disabled'`:** `enabled` is `false`.

Each entry also includes `id`, `hotkey`, `options`, `target`, `triggerCount`, `trigger()`, and (for platform-object registrations) `platformHotkeys`. Chord entries (`kind === 'chord'`) add `parsedChord`; sequence entries (`kind === 'sequence'`) add `parsedSequence` and `matchedStepCount`.

### Deduplicating alternates in a list

When a hotkey declares [alternates](./hotkeys#add-more-hotkeys-for-one-action), each active binding registers as its own entry, and every alternate entry sets `alternateOf` to the primary entry's `id`. To display one row per action, filter first and keep the first entry per `alternateOf ?? id` group:

```ts
readonly unique = computed(() => {
  const seen = new Set<string>()
  return this.named().filter((reg) => {
    const groupId = reg.alternateOf ?? reg.id
    if (seen.has(groupId)) return false
    seen.add(groupId)
    return true
  })
})
```

Filtering by `status` before deduplicating ensures an active alternate still appears if the primary binding is suspended.

## List every app hotkey

`injectAppHotkeyList()` returns every declared [App (Global) Hotkey](./app-hotkeys) in declaration order, even when nothing has registered it yet, deduplicated to one item per ID:

```ts
import { Component } from '@angular/core'
import {
  injectAppHotkeyList,
  injectFormatForDisplay,
} from '@tanstack/angular-hotkeys'

@Component({
  selector: 'app-cheat-sheet',
  template: `
    <ul>
      @for (item of items(); track item.appHotkey.id) {
        <li [attr.data-status]="item.status">
          {{ item.appHotkey.meta?.name }}:
          {{
            (item.appHotkey.hotkey && formatForDisplay(item.appHotkey.hotkey)) ||
              'Unassigned'
          }}
          @if (item.isCustom) {
            (custom)
          }
        </li>
      }
    </ul>
  `,
})
export class CheatSheetComponent {
  readonly items = injectAppHotkeyList()
  readonly formatForDisplay = injectFormatForDisplay()
}
```

| Status | Meaning |
| --- | --- |
| `'active'` | At least one registration is `'active'` |
| `'suspended'` | Enabled registrations exist, but none can fire (scope or character keys suspended) |
| `'disabled'` | Registered, but every registration has `enabled: false` |
| `'inactive'` | Has a hotkey assigned, but no component has registered it yet |
| `'unbound'` | No hotkey assigned (`null`), or none for the current platform |

`injectAppHotkeyList` reads declarations from `provideHotkeys`. If your app mixes declared app hotkeys with local component hotkeys, combine both lists by filtering out registrations that already have an `appHotkeyId`:

```ts
readonly localOnly = computed(() =>
  this.registrations().filter(
    (reg) => reg.options.appHotkeyId === undefined && reg.options.meta?.name,
  ),
)
```

### Group the list by section

Group items by `meta.group` for scannable cheat sheet sections:

```ts
@Component({
  selector: 'app-grouped-cheat-sheet',
  template: `
    @for (group of groups(); track group) {
      <section>
        <h3>{{ group ?? 'Other' }}</h3>
        <ul>
          @for (item of itemsIn(group); track item.appHotkey.id) {
            <li>...</li>
          }
        </ul>
      </section>
    }
  `,
})
export class GroupedCheatSheetComponent {
  readonly items = injectAppHotkeyList()
  readonly groups = computed(() => [
    ...new Set(this.items().map((item) => item.appHotkey.meta?.group)),
  ])

  itemsIn(group: string | undefined) {
    return this.items().filter((item) => item.appHotkey.meta?.group === group)
  }
}
```

For individual keycap styling, pass `parts: true` to `formatForDisplay`. On RTL pages, add `dir="ltr"` to `<kbd>` or the keycap wrapper (see [Keep labels in order on right-to-left pages](./formatting-display#keep-labels-in-order-on-right-to-left-pages)).

## Open a cheat sheet with a hotkey

Give your cheat sheet dialog an `exclusive` scope so pressing shortcuts while browsing the list does not trigger actions behind the modal:

```ts
import { Component, output, signal } from '@angular/core'
import {
  injectAppHotkeys,
  injectHotkey,
  injectHotkeys,
  provideHotkeys,
} from '@tanstack/angular-hotkeys'

// Declared with defineAppHotkeys:
// 'help.shortcuts': { hotkey: 'Mod+/', meta: { name: 'Keyboard shortcuts', group: 'Help' } }

@Component({
  selector: 'app-cheat-sheet-dialog',
  providers: [provideHotkeys({ scope: 'cheat-sheet', exclusive: true })],
  imports: [CheatSheetComponent],
  template: `
    <div role="dialog" aria-label="Keyboard shortcuts">
      <app-cheat-sheet />
    </div>
  `,
})
export class CheatSheetDialogComponent {
  readonly closed = output()
  readonly appHotkeys = injectAppHotkeys()

  constructor() {
    injectHotkeys(() => [
      { hotkey: 'Escape', callback: () => this.closed.emit() },
      // Register the toggle inside too because exclusive suspends outer hotkeys
      {
        hotkey: this.appHotkeys()['help.shortcuts'],
        callback: () => this.closed.emit(),
      },
    ])
  }
}

@Component({
  selector: 'app-root',
  imports: [CheatSheetDialogComponent],
  template: `
    <app-main />
    @if (isOpen()) {
      <app-cheat-sheet-dialog (closed)="isOpen.set(false)" />
    }
  `,
})
export class AppComponent {
  readonly appHotkeys = injectAppHotkeys()
  readonly isOpen = signal(false)

  constructor() {
    injectHotkey(
      () => this.appHotkeys()['help.shortcuts'],
      () => this.isOpen.set(true),
    )
  }
}
```

While the dialog is open, `injectAppHotkeyList` still lists every shortcut (marking background ones as `'suspended'`). If you bind `?` to open your cheat sheet, remember WCAG 2.1.4 requires a way to turn off or remap single-key shortcuts (see [Accessibility](./accessibility#let-users-turn-off-character-key-shortcuts)).

### Show every shortcut on the page

While a cheat sheet is open, the page behind it can show its shortcuts too, next to the buttons they belong to. Set the [hint mode](./hotkey-hints#always-show-hints-or-turn-them-off) to `'all'` on the dialog's `provideHotkeys`:

```ts
providers: [
  provideHotkeys({
    scope: 'cheat-sheet',
    exclusive: true,
    hotkeyHintMode: 'all',
  }),
]
```

`'all'` shows every `injectHotkeyHint` on the page, including hotkeys that the exclusive scope suspends. When the dialog closes, the earlier mode applies again.

## Build a command palette with `trigger()`

Every entry from `injectHotkeyRegistrations()` includes a `trigger()` method that runs its registered callback programmatically without a keypress. That lets you build a command palette directly from your live hotkeys:

```ts
import { Component, computed } from '@angular/core'
import { injectHotkeyRegistrations } from '@tanstack/angular-hotkeys'

@Component({
  selector: 'app-palette-commands',
  template: `
    <ul>
      @for (reg of commands(); track reg.id) {
        <li>
          <button type="button" (click)="reg.trigger()">
            {{ reg.options.meta?.name }}
          </button>
        </li>
      }
    </ul>
  `,
})
export class PaletteCommandsComponent {
  private readonly registrations = injectHotkeyRegistrations()
  readonly commands = computed(() =>
    this.registrations().filter(
      (reg) => reg.options.meta?.name && reg.status !== 'disabled',
    ),
  )
}
```

Notice the filter uses `status !== 'disabled'` instead of `status === 'active'`. A command palette usually opens in its own `exclusive` scope, which marks page hotkeys as `'suspended'`. `trigger()` checks only `enabled` so suspended page actions can still run when chosen from the palette, returns whether the callback ran, increments `triggerCount`, and, for a sequence, ends its attempt in progress.

By default, `trigger()` passes a synthetic `KeyboardEvent` (with `target: null`) and does not call `preventDefault` or `stopPropagation`. Pass your own event (`reg.trigger(event)`) if your callback inspects it.

See the [Kitchen Sink example](../examples/kitchen-sink) for a complete grouped cheat sheet with live statuses and rebinding.
