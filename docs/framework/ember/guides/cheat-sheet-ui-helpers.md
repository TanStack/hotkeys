---
title: Cheat Sheets & Command Palettes in Ember
id: cheat-sheet-ui-helpers
description: Build a keyboard shortcut cheat sheet, help dialog, or command palette in Ember directly from your registered or declared hotkeys so the UI never drifts out of sync.
---

Hand-maintained shortcut tables almost always drift out of sync with real handlers. Instead, build cheat sheets and command palettes directly from the hotkeys TanStack Hotkeys already tracks, formatted with `useFormatForDisplay` (see [Formatting & Display](./formatting-display)).

Two utilities cover the two common setups (pass the component `this` as the owner of each):

- **`useHotkeyRegistrations(this)`** exposes currently rendered registrations on `.hotkeys` from `useHotkey`, `useHotkeys`, `onHotkey`, and `onHotkeys`. Use it for smaller apps, context-sensitive help lists, and command palettes that run active actions.
- **`useAppHotkeyList(this)`** exposes every declared [App (Global) Hotkey](./app-hotkeys) on `.value`, including shortcuts on routes that have not rendered yet. Use it for app-wide cheat sheets and settings screens.

## Add display metadata with `meta`

Attach `meta` (`name`, plus optional `description` and `group`) to shortcuts you want to display:

```ts
shortcuts: Array<EmberHotkeyDefinition> = [
  {
    hotkey: 'Mod+S',
    callback: () => save(),
    options: { meta: { name: 'Save', group: 'File' } },
  },
  {
    hotkey: 'Mod+Shift+S',
    callback: () => saveAs(),
    options: { meta: { name: 'Save as', group: 'File' } },
  },
  {
    hotkey: ['G', 'H'],
    callback: () => goHome(),
    options: { meta: { name: 'Go home', group: 'Navigation' } },
  },
]
```

`meta` has no effect on key matching. You can pass it inline without memoizing, and keep its fields primitive (`string`, `number`, `boolean`) so cheat sheets update cleanly whenever a label changes.

To add custom fields such as `icon`, augment `HotkeyMeta`:

```ts
export {} // Makes this file a module, so it extends the package instead of replacing it

declare module '@tanstack/ember-hotkeys' {
  interface HotkeyMeta {
    icon?: string
  }
}
```

## List the hotkeys on screen

`useHotkeyRegistrations(this)` subscribes to rendered registrations and updates automatically as components render, tear down, or change scopes:

```gts
import Component from '@glimmer/component'
import {
  useFormatForDisplay,
  useHotkeyRegistrations,
} from '@tanstack/ember-hotkeys'

export default class ShortcutList extends Component {
  formatForDisplay = useFormatForDisplay()
  registrations = useHotkeyRegistrations(this)

  get named() {
    return this.registrations.hotkeys.filter(
      (reg) => reg.options.meta?.name && reg.status === 'active',
    )
  }

  <template>
    <dl>
      {{#each this.named key='id' as |reg|}}
        <div>
          <dt>{{reg.options.meta.name}}</dt>
          <dd>
            <kbd>{{this.formatForDisplay reg.hotkey}}</kbd>
          </dd>
        </div>
      {{/each}}
    </dl>
  </template>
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
get unique() {
  const seen = new Set<string>()
  return this.named.filter((reg) => {
    const groupId = reg.alternateOf ?? reg.id
    if (seen.has(groupId)) return false
    seen.add(groupId)
    return true
  })
}
```

Filtering by `status` before deduplicating ensures an active alternate still appears if the primary binding is suspended.

## List every app hotkey

`useAppHotkeyList(this)` returns every declared [App (Global) Hotkey](./app-hotkeys) in declaration order on `.value`, even when nothing has rendered it yet, deduplicated to one item per ID:

```gts
import Component from '@glimmer/component'
import { useAppHotkeyList, useFormatForDisplay } from '@tanstack/ember-hotkeys'
import type { AppHotkey } from '@tanstack/ember-hotkeys'

export default class CheatSheet extends Component {
  formatForDisplay = useFormatForDisplay()
  items = useAppHotkeyList(this)

  label = (appHotkey: AppHotkey) =>
    (appHotkey.hotkey && this.formatForDisplay(appHotkey.hotkey)) ||
    'Unassigned'

  <template>
    <ul>
      {{#each this.items.value key='appHotkey.id' as |item|}}
        <li data-status={{item.status}}>
          {{item.appHotkey.meta.name}}: {{this.label item.appHotkey}}
          {{#if item.isCustom}} (custom){{/if}}
        </li>
      {{/each}}
    </ul>
  </template>
}
```

| Status | Meaning |
| --- | --- |
| `'active'` | At least one registration is `'active'` |
| `'suspended'` | Enabled registrations exist, but none can fire (scope or character keys suspended) |
| `'disabled'` | Registered, but every registration has `enabled: false` |
| `'inactive'` | Has a hotkey assigned, but no component has rendered it yet |
| `'unbound'` | No hotkey assigned (`null`), or none for the current platform |

`useAppHotkeyList` reads declarations published with `provideAppHotkeys`. If your app mixes declared app hotkeys with local component hotkeys, combine both lists by filtering out registrations that already have an `appHotkeyId`:

```ts
get localOnly() {
  return this.registrations.hotkeys.filter(
    (reg) => reg.options.appHotkeyId === undefined && reg.options.meta?.name,
  )
}
```

### Group the list by section

Group items by `meta.group` for scannable cheat sheet sections:

```gts
export default class GroupedCheatSheet extends Component {
  items = useAppHotkeyList(this)

  get groups() {
    const items = this.items.value
    const names = [...new Set(items.map((item) => item.appHotkey.meta?.group))]
    return names.map((group) => ({
      name: group ?? 'Other',
      items: items.filter((item) => item.appHotkey.meta?.group === group),
    }))
  }

  <template>
    {{#each this.groups key='name' as |group|}}
      <section>
        <h3>{{group.name}}</h3>
        <ul>
          {{#each group.items key='appHotkey.id' as |item|}}
            <li>...</li>
          {{/each}}
        </ul>
      </section>
    {{/each}}
  </template>
}
```

For individual keycap styling, pass `parts: true` to `formatForDisplay`. On RTL pages, add `dir="ltr"` to `<kbd>` or the keycap wrapper (see [Keep labels in order on right-to-left pages](./formatting-display#keep-labels-in-order-on-right-to-left-pages)).

## Open a cheat sheet with a hotkey

Activate an `exclusive` scope while the cheat sheet dialog is open so pressing shortcuts while browsing the list does not trigger actions behind the modal:

```gts
import Component from '@glimmer/component'
import { tracked } from '@glimmer/tracking'
import { registerDestructor } from '@ember/destroyable'
import {
  getHotkeyManager,
  useAppHotkeys,
  useHotkey,
  useHotkeys,
} from '@tanstack/ember-hotkeys'
import type Owner from '@ember/owner'
import type { EmberHotkeyDefinition } from '@tanstack/ember-hotkeys'

// Declared with defineAppHotkeys:
// 'help.shortcuts': { hotkey: 'Mod+/', meta: { name: 'Keyboard shortcuts', group: 'Help' } }

interface CheatSheetDialogSignature {
  Args: { onClose: () => void }
}

class CheatSheetDialog extends Component<CheatSheetDialogSignature> {
  appHotkeys = useAppHotkeys(this)

  constructor(owner: Owner, args: CheatSheetDialogSignature['Args']) {
    super(owner, args)
    const releaseScope = getHotkeyManager().activateScope('cheat-sheet', {
      exclusive: true,
    })
    registerDestructor(this, releaseScope)
  }

  get shortcuts(): Array<EmberHotkeyDefinition> {
    return [
      { hotkey: 'Escape', callback: () => this.args.onClose() },
      // Register the toggle inside too because exclusive suspends outer hotkeys
      {
        hotkey: this.appHotkeys.value['help.shortcuts'],
        callback: () => this.args.onClose(),
      },
    ]
  }

  <template>
    {{useHotkeys this.shortcuts scope='cheat-sheet'}}
    <div role="dialog" aria-label="Keyboard shortcuts">
      <CheatSheet />
    </div>
  </template>
}

export default class App extends Component {
  @tracked isOpen = false
  appHotkeys = useAppHotkeys(this)

  get helpHotkey() {
    return this.appHotkeys.value['help.shortcuts']
  }

  open = () => (this.isOpen = true)
  close = () => (this.isOpen = false)

  <template>
    {{useHotkey this.helpHotkey this.open}}
    <Main />
    {{#if this.isOpen}}
      <CheatSheetDialog @onClose={{this.close}} />
    {{/if}}
  </template>
}
```

While the dialog is open, `useAppHotkeyList` still lists every shortcut (marking background ones as `'suspended'`). If you bind `?` to open your cheat sheet, remember WCAG 2.1.4 requires a way to turn off or remap single-key shortcuts (see [Accessibility](./accessibility#let-users-turn-off-character-key-shortcuts)).

### Show every shortcut on the page

While a cheat sheet is open, the page behind it can show its shortcuts too, next to the buttons they belong to. Set the [hint mode](./hotkey-hints#always-show-hints-or-turn-them-off) to `'all'` while the dialog is open, and put the earlier mode back when it closes:

```gts
class CheatSheetDialog extends Component<CheatSheetDialogSignature> {
  hintMode = useHotkeyHintMode(this)

  constructor(owner: Owner, args: CheatSheetDialogSignature['Args']) {
    super(owner, args)
    const previousMode = getHotkeyHintModeSetting().store.state
    setHotkeyHintMode('all')
    registerDestructor(this, () => setHotkeyHintMode(previousMode))
  }
}
```

`'all'` shows every `useHotkeyHint` on the page, including hotkeys that the exclusive scope suspends.

## Build a command palette with `trigger()`

Every entry from `useHotkeyRegistrations(this)` includes a `trigger()` method that runs its registered callback programmatically without a keypress. That lets you build a command palette directly from your rendered hotkeys:

```gts
import Component from '@glimmer/component'
import { fn } from '@ember/helper'
import { on } from '@ember/modifier'
import { useHotkeyRegistrations } from '@tanstack/ember-hotkeys'
import type { HotkeyRegistrationView } from '@tanstack/ember-hotkeys'

export default class PaletteCommands extends Component {
  registrations = useHotkeyRegistrations(this)

  run = (reg: HotkeyRegistrationView) => {
    reg.trigger()
  }

  get commands() {
    return this.registrations.hotkeys.filter(
      (reg) => reg.options.meta?.name && reg.status !== 'disabled',
    )
  }

  <template>
    <ul>
      {{#each this.commands key='id' as |reg|}}
        <li>
          <button type="button" {{on 'click' (fn this.run reg)}}>
            {{reg.options.meta.name}}
          </button>
        </li>
      {{/each}}
    </ul>
  </template>
}
```

Notice the filter uses `status !== 'disabled'` instead of `status === 'active'`. A command palette usually opens in its own `exclusive` scope, which marks page hotkeys as `'suspended'`. `trigger()` checks only `enabled` so suspended page actions can still run when chosen from the palette, returns whether the callback ran, increments `triggerCount`, and, for a sequence, ends its attempt in progress.

By default, `trigger()` passes a synthetic `KeyboardEvent` (with `target: null`) and does not call `preventDefault` or `stopPropagation`. Pass your own event (`reg.trigger(event)`) if your callback inspects it. That is also why `run` calls `reg.trigger()` itself: handing `reg.trigger` straight to `{{on}}` would pass the click's `MouseEvent` to your hotkey callback.

See the [Kitchen Sink example](../examples/kitchen-sink) for a complete grouped cheat sheet with live statuses and rebinding.
