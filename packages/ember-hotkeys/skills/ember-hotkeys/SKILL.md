---
name: ember-hotkeys
description: >-
  For Ember features that respond to key presses or show keyboard shortcuts in the UI or ARIA attributes,
  including command palettes, shortcut hints on buttons, dialog controls,
  held keys, cheat sheets, shortcut settings, recording, conflicts, saved bindings,
  rebinding, and keydown or keyup listeners.
metadata:
  purpose: >-
    Ember bindings for TanStack Hotkeys: template helpers, element modifiers,
    owner-bound state readers, manager-activated scopes, and Ember-specific
    pitfalls to avoid.
  type: framework
  framework: ember
  library: '@tanstack/ember-hotkeys'
  library_version: '0.25.0'
sources:
  - src/useHotkey.ts
  - src/useHotkeys.ts
  - src/onHotkey.ts
  - src/onHotkeys.ts
  - src/createHotkeysScope.ts
  - src/useHotkeyRecorder.ts
  - src/useAppHotkeys.ts
  - TanStack/hotkeys:docs/framework/ember/quick-start.md
  - TanStack/hotkeys:docs/framework/ember/guides/app-hotkeys.md
  - TanStack/hotkeys:docs/framework/ember/guides/custom-hotkeys.md
requires: []
---

# TanStack Hotkeys in Ember

Use TanStack Ember Hotkeys for keyboard shortcuts and keydown or keyup handlers. If users can rebind shortcuts, read the active binding from the app catalog for both registration and labels.

## API discovery

Find the public export in `node_modules/@tanstack/ember-hotkeys/dist/index.d.ts`. Read the declaration with its JSDoc. For registration see `useHotkey.d.ts`. See `types.d.ts` for state shapes.

Helpers are template helpers, not plain JS functions. State readers take the component (`this`) as owner and expose `.value` (or `.hotkeys` for registrations).

- **Template helpers & element modifiers:** `{{useHotkey}}`, `{{useHotkeys}}` (document), `{{onHotkey}}`, `{{onHotkeys}}` (element-scoped modifiers), `defineHotkey` (type-checks standalone items for `useHotkeys`/`onHotkeys`).
- **Shared defaults & startup:** `createHotkeysScope(defaults?)` (returns default-configured `useHotkey`/`useHotkeys`/`onHotkey`/`onHotkeys`), `provideAppHotkeys(appHotkeys, options?)` (call before app boot), `getHotkeyManager().activateScope(scope, options?)` (returns release function).
- **Labels:** `useFormatForDisplay(scope?)`, `useFormatForAria(scope?)`.
- **App catalog & recording:** `useAppHotkeys(this)`, `useAppHotkeyList(this)`, `useCustomHotkeys(this)`, `useHotkeyRecorder(this, options, scope?)` (standalone function, not on `createHotkeysScope`).
- **Live inspection & key state:** `useHotkeyRegistrations(this)` (`.hotkeys`), `useHotkeyScopesState(this)`, `useHotkeyHint(this, hotkey, options?)`, `useHotkeyHints(this)` (`.hotkeys`: every hint showing now, for a list of next keys), `useKeyHold(this, key)`, `useKeyLockState(this, key)` (use for Caps/Num/Scroll Lock instead of `useKeyHold`), `useHeldKeys(this)`, `useHeldKeyCodes(this)`.
- **App-wide preferences:** `useHotkeyHintMode(this)` (`'off'`, `'matching'`, `'active'`, or `'all'`) and `useSuspendCharacterKeys(this)`. Assign `.value` to change one, and save it yourself.

Follow `HotkeyOptions` to `@tanstack/hotkeys/dist/hotkey-manager.d.ts` for `ignoreInputs`. With pnpm, resolve core from the adapter.

## Register and display keyboard shortcuts

Use the template helper in an Ember 4.12+ strict-mode component. Import `hash` and `array` from `@ember/helper` for object and array arguments.

- String `{{useHotkey 'Mod+S' this.save}}`
- Raw object (`RawHotkeyChord`) `{{useHotkey (hash key='S' mod=true) this.save}}`
- Platform override `{{useHotkey (hash default='Mod+Y' mac='Mod+Shift+Z') this.redo}}`
- One action, two keys `{{useHotkey (hash default='Space' alternates=(array 'K')) this.togglePlay}}`
- Multiple actions `{{useHotkeys this.shortcuts requireReset=true}}`

Reuse the registered binding for the visible label and, when appropriate, `aria-keyshortcuts`.

```gts
import Component from '@glimmer/component'
import { on } from '@ember/modifier'
import {
  useFormatForAria,
  useFormatForDisplay,
  useHotkey,
  type HotkeyChord,
} from '@tanstack/ember-hotkeys'

export default class SaveButton extends Component<{ Args: { save: () => void } }> {
  binding: HotkeyChord = 'Mod+S'
  formatForDisplay = useFormatForDisplay()
  formatForAria = useFormatForAria()

  <template>
    {{useHotkey this.binding @save}}
    <button type="button" {{on "click" @save}} aria-keyshortcuts={{this.formatForAria this.binding}}>
      Save <kbd>{{this.formatForDisplay this.binding}}</kbd>
    </button>
  </template>
}
```

For separate keycaps, render each part of `formatForDisplay(binding, { parts: true })` in a `<kbd>`. Include `layoutMap` for physical keys if supplied.

## Keep defaults unless the shortcut needs an override

`Mod+K` works while typing. Keep native text undo and target Enter to the message field.

```hbs
{{useHotkey 'Mod+K' this.openCommands}}
{{useHotkey 'Mod+Z' this.undo ignoreInputs=true}}
<textarea {{onHotkey 'Enter' this.send}}></textarea>
```

<!-- shared-guidance:start -->

Keep native typing and button activation. For focused controls, sequences and browser actions, read [Input handling and browser defaults](references/inputs-and-browser-defaults.md).

## Choosing and displaying shortcuts

Use `hotkey(...)` for reusable typed constants. Register sequences as arrays of steps. Overlapping prefixes can fire both actions. Validate user strings with `validateHotkey`.

- `Mod` means Command on macOS and Control elsewhere. Use `?` for Shift+/ and `Mod+?` for Mod+Shift+/. Both `Shift+/` and `Shift+?` are invalid. `Shift+A` follows the letter (`event.key`). Reserve `Shift+[KeyA]` for a required physical position (`event.code`). For layouts, reserved keys and alternates, read [Choosing valid hotkeys](references/choosing-hotkeys.md).
- For global character shortcuts, check whether users can disable or remap them. Flag missing WCAG 2.1.4 controls and suggest `suspendCharacterKeys` or remapping. Keep new settings UI within scope. For labels, keycaps and ARIA, read [Display and accessibility](references/display-and-accessibility.md).

## Activation and testing

- Keep a shortcut registered only while its action exists. Use `enabled` for temporary changes, `target` for focus and a scope to switch a group together. Named scopes can still handle Escape in unrelated ARIA dialogs. For nested dialogs, unique scopes and focus loss, read [Scopes and overlays](references/scopes-and-overlays.md).
- Chords repeat by default. Use `requireReset: true` for one toggle per press. For release events, platform checks and sequence timers, read [Testing hotkeys](references/testing.md).

## Command palettes, cheat sheets and rebinding

- Build a live palette from mounted registrations. For settings that include closed pages, use `defineAppHotkeys` with stable IDs and register the whole action object. See [Provider setup and examples](references/app-hotkeys.md).
- Replace saved overrides on each change so resets persist. For suspended commands, alternates and persistence, read [Catalogs and mounted commands](references/catalog.md).
- Forward the recorder context when checking and saving bindings. For validation, conflicts and retry, read [Recording a shortcut](references/recording.md).

<!-- shared-guidance:end -->

## Template helpers, callbacks and FastBoot

- **Bind callbacks with arrow-function fields or `@action`.** Helpers invoke callbacks without the component as `this`, so plain methods throw on keypress.
- **Build sequences in templates with `array`.** `{{useHotkey "G G" ...}}` registers a single key literally named `"G G"`; use `{{useHotkey (array "G" "G") ...}}`.
- **`createHotkeysScope` is not a hotkey scope.** It only shares default options for its helpers. For a dialog, call `const release = getHotkeyManager().activateScope(name, { exclusive: true })` in the constructor, register cleanup with `registerDestructor(this, release)`, and pass `scope=name` to the dialog's hotkeys. Use a unique name per open dialog.
- **Read dotted app hotkey IDs through class getters.** Glimmer templates cannot index IDs containing dots directly.
- **Wrap external `useHotkeys`/`onHotkeys` items in `defineHotkey`.** Call `defineHotkey({ hotkey, callback, options })` for items defined outside inline arrays.
- **UI libraries that call `preventDefault()`.** With `ember-headlessui` menus, pass `ignoreDefaultPrevented: true` via `createHotkeysScope({ hotkey: { ignoreDefaultPrevented: true } })`.
- **FastBoot SSR platform.** Pass `platform: detectPlatform(userAgent)` to `createHotkeysScope` from FastBoot's request header, then pass that scope to `useFormatForDisplay(this.hotkeys)`.
