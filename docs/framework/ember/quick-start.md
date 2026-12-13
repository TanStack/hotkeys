---
title: Quick Start
id: quick-start
description: Add keyboard shortcuts to an Ember app with TanStack Hotkeys. Register hotkeys with template helpers, show them in your UI, and group them into scopes.
---

This guide walks through adding keyboard shortcuts to an Ember app. If you have not installed `@tanstack/ember-hotkeys` yet, start with [Installation](../../installation).

## Register your first hotkey

You do not need a provider or global setup to start. Import the `useHotkey` helper into a strict-mode `.gts` component and invoke it in the template:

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

`useHotkey` is a template helper, not a JavaScript function you call. With no extra options, this single helper handles the common edge cases for you. `Mod` resolves to Command on macOS and Control on Windows and Linux. Pressing `Mod+S` runs `saveDocument()`, blocks the browser's Save Page dialog, and still works while the user is typing inside the `<textarea>`. When the helper is removed from the template, the listener cleans itself up.

See [Sensible Defaults](../../guides/sensible-defaults) for every built-in rule and how to change it.

## Register several hotkeys at once

When a component needs more than one shortcut, register them together with the `useHotkeys` helper:

```gts
import Component from '@glimmer/component'
import { useHotkeys } from '@tanstack/ember-hotkeys'
import type { EmberHotkeyDefinition } from '@tanstack/ember-hotkeys'

export default class Editor extends Component {
  shortcuts: Array<EmberHotkeyDefinition> = [
    { hotkey: 'Mod+S', callback: () => save() },
    { hotkey: 'Mod+Enter', callback: () => publish() },
    { hotkey: 'Mod+D', callback: () => duplicate() },
  ]

  <template>
    {{useHotkeys this.shortcuts}}
    <textarea></textarea>
  </template>
}
```

Because `useHotkeys` takes an array, you can also drive shortcuts from a tracked array or getter whose length changes as state updates.

## Register a sequence

Pass an array of chords anywhere a hotkey is accepted to create a multi-step sequence, pressed one key after another. In a template, build the array with the `array` helper from `@ember/helper`:

```hbs
{{useHotkey (array 'G' 'G') this.scrollToTop}}
```

By default, the user has 1 second between steps. `useHotkeys` accepts chords and sequences in the same array:

```ts
shortcuts: Array<EmberHotkeyDefinition> = [
  { hotkey: 'Mod+K', callback: () => openSearch() },
  { hotkey: ['G', 'H'], callback: () => goHome() },
  { hotkey: ['G', 'S'], callback: () => goToSettings() },
]
```

## Show shortcuts in your UI

Keep your UI labels in sync with your registered shortcuts by passing the same binding to `useFormatForDisplay`:

```gts
import Component from '@glimmer/component'
import { on } from '@ember/modifier'
import { useFormatForDisplay, useHotkey } from '@tanstack/ember-hotkeys'
import type { HotkeyChord } from '@tanstack/ember-hotkeys'

const saveHotkey: HotkeyChord = 'Mod+S'

export default class SaveButton extends Component {
  formatForDisplay = useFormatForDisplay()
  save = () => saveDocument()

  <template>
    {{useHotkey saveHotkey this.save}}
    <button type="button" {{on 'click' this.save}}>
      Save <kbd>{{this.formatForDisplay saveHotkey}}</kbd>
    </button>
  </template>
}
```

This renders `⌘ S` on macOS and `Ctrl+S` on Windows and Linux. Typing the constant as `HotkeyChord` catches typos and invalid modifier order at compile time. Use `Hotkey` if the binding can also be a sequence.

With FastBoot, pass `useFormatForDisplay` a scope from `createHotkeysScope` whose `platform` is set from the request, so server HTML matches the browser on the first paint. Prember builds pages ahead of time with no request, so render labels in the browser instead. See [SSR & Hydration](./guides/ssr).

## Control when hotkeys run

Hotkeys follow component lifecycles. Put a shortcut inside the component it belongs to so it only exists while that UI is rendered:

```gts
// settings-dialog.gts
import Component from '@glimmer/component'
import { useHotkey } from '@tanstack/ember-hotkeys'

interface SettingsDialogSignature {
  Args: { onClose: () => void }
}

export default class SettingsDialog extends Component<SettingsDialogSignature> {
  <template>
    {{! Active only while the dialog is rendered }}
    {{useHotkey 'Escape' @onClose}}
    <div role="dialog">...</div>
  </template>
}
```

```gts
// settings-button.gts
import Component from '@glimmer/component'
import { tracked } from '@glimmer/tracking'
import { on } from '@ember/modifier'
import SettingsDialog from './settings-dialog'

export default class SettingsButton extends Component {
  @tracked isOpen = false
  open = () => (this.isOpen = true)
  close = () => (this.isOpen = false)

  <template>
    <button type="button" {{on 'click' this.open}}>Settings</button>
    {{#if this.isOpen}}
      <SettingsDialog @onClose={{this.close}} />
    {{/if}}
  </template>
}
```

When a component stays rendered but its shortcut should pause under certain conditions, pass `enabled`:

```hbs
{{useHotkey 'Mod+S' this.save enabled=this.hasUnsavedChanges}}
```

### Limit a hotkey to one element

Hotkeys listen on `document` by default so they work regardless of focus. To limit a shortcut to a single region of the page, attach the `onHotkey` modifier to that element:

```gts
import Component from '@glimmer/component'
import { onHotkey } from '@tanstack/ember-hotkeys'

export default class Panel extends Component {
  close = () => closePanel()

  <template>
    {{! Fires only while the panel or something inside it has focus }}
    <div tabindex="0" {{onHotkey 'Escape' this.close}}>...</div>
  </template>
}
```

`onHotkeys` does the same for an array of hotkeys. An element only receives keyboard events while it or a descendant has focus, so add `tabindex="0"` if the container is not natively focusable.

## Add defaults and scopes (optional)

Everything above works without shared configuration. When you want to change default options across a group of components, pass defaults to `createHotkeysScope` and use the helpers and modifiers it returns:

```gts
import Component from '@glimmer/component'
import { array } from '@ember/helper'
import { createHotkeysScope } from '@tanstack/ember-hotkeys'

export default class Editor extends Component {
  hotkeys = createHotkeysScope({ hotkey: { timeout: 1500 } })
  scrollToTop = () => window.scrollTo({ top: 0 })

  <template>
    {{this.hotkeys.useHotkey (array 'G' 'G') this.scrollToTop}}
  </template>
}
```

Pass the scope to child components (for example `@hotkeys={{this.hotkeys}}`) so they share the same defaults.

To turn a group of shortcuts on and off together, assign them a `scope` and activate it through `getHotkeyManager().activateScope`. Passing `exclusive: true` suspends every other scope while that scope is active, which keeps modals and confirmation dialogs from triggering background shortcuts:

```gts
import Component from '@glimmer/component'
import { registerDestructor } from '@ember/destroyable'
import { getHotkeyManager, useHotkeys } from '@tanstack/ember-hotkeys'
import type Owner from '@ember/owner'
import type { EmberHotkeyDefinition } from '@tanstack/ember-hotkeys'

interface ConfirmDialogSignature {
  Args: { onConfirm: () => void; onCancel: () => void }
}

export default class ConfirmDialog extends Component<ConfirmDialogSignature> {
  shortcuts: Array<EmberHotkeyDefinition> = [
    { hotkey: 'Enter', callback: () => this.args.onConfirm() },
    { hotkey: 'Escape', callback: () => this.args.onCancel() },
  ]

  constructor(owner: Owner, args: ConfirmDialogSignature['Args']) {
    super(owner, args)
    const releaseScope = getHotkeyManager().activateScope('confirm-dialog', {
      exclusive: true,
    })
    registerDestructor(this, releaseScope)
  }

  <template>
    {{useHotkeys this.shortcuts scope='confirm-dialog'}}
    <div role="dialog">...</div>
  </template>
}
```

While `ConfirmDialog` is rendered, `Enter` and `Escape` belong exclusively to it, and background shortcuts resume automatically when the component is destroyed and `releaseScope` runs.

> [!NOTE]
> Despite its name, `createHotkeysScope` only sets shared defaults for the helpers and modifiers it returns. It does not create or activate a hotkey scope. Use `getHotkeyManager().activateScope` to manage runtime scopes.

See [Activate a scope](./guides/hotkey-manager#activate-a-scope) for scope activation, reference counting, and reading active scopes with `useHotkeyScopesState`.

## Where to go next

Core guides:

- [Hotkeys](./guides/hotkeys): chords, options, dynamic lists, targets, platform overrides, and alternates
- [Sequences](./guides/sequences): multi-key shortcuts, timeouts, and overlapping prefixes
- [Choosing Valid Hotkeys](./guides/choosing-valid-hotkeys): why some strings are type errors and which keys browsers reserve

Sensible defaults:

- [Defaults Overview](../../guides/sensible-defaults): what works out of the box and how to override it
- [Inputs & Browser Behavior](../../guides/inputs-and-browser-defaults): text fields, native controls, and `preventDefault`
- [Key Matching & Layouts](../../guides/key-matching-and-layouts): `Mod`, exact modifiers, physical keys, and layout fallbacks

App Hotkeys & UI:

- [App (Global) Hotkeys](./guides/app-hotkeys): declare shortcuts in one place across routes
- [Custom (User) Hotkeys](./guides/custom-hotkeys): let users rebind, reset, and persist custom shortcuts
- [Hotkey Recording](./guides/custom-hotkey-recording): let users record custom shortcuts by pressing keys
- [Formatting & Display](./guides/formatting-display): platform labels, keycaps, RTL pages, and `aria-keyshortcuts`
- [Cheat Sheets & Command Palettes](./guides/cheat-sheet-ui-helpers): list shortcuts and trigger actions from a palette
- [Hotkey Hints](./guides/hotkey-hints): reveal shortcut badges while holding a modifier or partway through a sequence
- [Held Keys](./guides/held-key-state-helpers) & [Lock Keys](./guides/key-lock-state): track live key and lock state
- [Accessibility](./guides/accessibility): screen readers and WCAG 2.1.4 compliance

Advanced & Integration:

- [SSR & Hydration](./guides/ssr): server-render platform labels with FastBoot and Prember
- [Keyboard Layouts](./guides/keyboard-layouts): type-check keys from international layouts
- [Testing](./guides/testing): reset singletons, pin platforms, and test lock keys
- [Hotkey Manager](./guides/hotkey-manager): register hotkeys, activate scopes, and use core utilities outside Ember components
- [UI Libraries & Overlays](../../guides/ui-libraries-and-overlays): coordinate with dialog libraries and editors
- [Devtools](../../devtools): inspect registered hotkeys, scopes, and held keys live
