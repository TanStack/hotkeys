---
title: Accessible Keyboard Shortcuts
id: accessibility
description: Make keyboard shortcuts accessible with plain JavaScript by announcing them to screen readers with aria-keyshortcuts and letting users disable or remap single-key shortcuts for WCAG 2.1.4.
---

Keyboard shortcuts speed up navigation for keyboard users, but they can interfere with assistive technology when built carelessly. Screen readers cannot announce a shortcut unless its control sets `aria-keyshortcuts`, and speech-input software types spoken words as single keystrokes that can trigger letter shortcuts by accident.

This guide covers what TanStack Hotkeys protects automatically and what your app should add.

## Built-in protections

These accessibility safeguards run out of the box:

- **Text inputs and ARIA widgets stay usable.** Under `ignoreInputs: 'auto'`, single keys and `Shift` or `Alt` chords stay quiet in text fields, `<select>`, and `contenteditable` elements, while buttons, links, menus, listboxes, tabs, and grids keep their own navigation keys. See [Inputs & Browser Behavior](../../../guides/inputs-and-browser-defaults.md).
- **`AltGr` types characters, not shortcuts.** Typing `@` or `€` with `AltGr` never triggers `Control+Alt` bindings.
- **Open overlays keep `Escape`.** While a modal `<dialog>`, light-dismiss `popover`, or ARIA dialog or menu is open, outer `Escape` hotkeys skip the key so the overlay closes first. See [UI Libraries & Overlays](../../../guides/ui-libraries-and-overlays.md).

## Announce shortcuts to screen readers

Screen readers read a control's shortcut from its [`aria-keyshortcuts`](https://w3c.github.io/aria/#aria-keyshortcuts) attribute. A visible `<kbd>` label is not enough, because screen readers may read `<kbd>` as plain text or skip symbols like `⌘`.

Use `formatForAria` to format a hotkey for `aria-keyshortcuts`, and `formatForDisplay` for the visible label:

```ts
import {
  formatForAria,
  formatForDisplay,
  getHotkeyManager,
} from '@tanstack/hotkeys'

const searchHotkey = 'Mod+K'
const button = document.querySelector<HTMLButtonElement>('#search')!

getHotkeyManager().register(searchHotkey, () => openSearch())

const aria = formatForAria(searchHotkey)
if (aria) button.setAttribute('aria-keyshortcuts', aria)

const keycap = document.createElement('kbd')
keycap.textContent = formatForDisplay(searchHotkey)
button.append(' ', keycap)
```

Keep these guidelines in mind:

- **Attach it to the control the shortcut activates.** Put `aria-keyshortcuts` on the button or focusable input. The attribute only announces the binding, so register the hotkey as usual.
- **Pair it with a visible `<kbd>` from the same binding.** Format both from one hotkey, so screen reader users and sighted users get the same shortcut, even after rebinding with [App (Global) Hotkeys](./app-hotkeys).
- **Document sequences in a cheat sheet.** ARIA has no syntax for multi-step sequences (`['G', 'H']`), so `formatForAria` returns `undefined` for them. List sequences in a [cheat sheet](./cheat-sheet-ui-helpers) instead.

See [Format for `aria-keyshortcuts`](./formatting-display#format-for-aria-keyshortcuts) for exact key-name formatting rules.

### Only announce working shortcuts

`formatForAria` formats any hotkey you give it. It does not check whether the hotkey can fire. To announce a shortcut only while an enabled registration in an active scope uses it, check the manager's registrations and update the attribute when they or the scopes change:

```ts
import {
  formatForAria,
  getHotkeyManager,
  toHotkeyRegistrationView,
} from '@tanstack/hotkeys'
import type { RegisterableHotkey } from '@tanstack/hotkeys'

const manager = getHotkeyManager()

function formatLiveForAria(hotkey: RegisterableHotkey): string | undefined {
  const value = formatForAria(hotkey)
  if (value === undefined) return undefined
  const views = [...manager.registrations.state.values()].map(
    toHotkeyRegistrationView,
  )
  // A hotkey with alternates formats as a list, so check each shortcut
  const live = value.split(' ').filter((shortcut) =>
    views.some(
      (view) =>
        view.status === 'active' &&
        formatForAria(view.hotkey, { platform: view.options.platform }) ===
          shortcut,
    ),
  )
  return live.length > 0 ? live.join(' ') : undefined
}

const button = document.querySelector<HTMLButtonElement>('#search')!

function update() {
  const aria = formatLiveForAria('Mod+K')
  if (aria) button.setAttribute('aria-keyshortcuts', aria)
  else button.removeAttribute('aria-keyshortcuts')
}

// Scope changes notify this store too
const subscription = manager.registrations.subscribe(update)
update()

// Later, when the button goes away
subscription.unsubscribe()
```

A registration's `status` is `'suspended'` while its scope is inactive or character keys are suspended, and `'disabled'` while `enabled` is `false`. Focus isn't checked, because the attribute sits on the control the shortcut acts on. An `enabled` getter that changes its result does not notify subscribers, so call `update()` yourself after the state it reads changes. If two controls share the same binding and only one is disabled, remove the attribute from the disabled control yourself.

## Let users turn off character-key shortcuts

[WCAG 2.1.4 (Character Key Shortcuts, Level A)](https://www.w3.org/WAI/WCAG22/Understanding/character-key-shortcuts.html) applies to any shortcut made only of printable characters, including `K`, `?`, `Shift+K`, `Space`, and sequences like `['G', 'H']`. Speech-input users dictate words as individual key presses, and people with motor tremors press keys by accident, so unmodified character shortcuts can fire when the user did not mean them to.

Every character-key shortcut in your app must meet at least one of these conditions:

1. A user setting turns character-key shortcuts off.
2. The user can remap them to include `Control`, `Alt`, or `Meta`.
3. They are scoped to a focused element, so they fire only while that widget has focus.

### Turn them off

Give users a setting, such as **Single-key shortcuts**, that calls `setSuspendCharacterKeys` on the manager. Read the current value from `manager.scopes.state.characterKeysSuspended`, and subscribe to `manager.scopes` to keep the control in sync:

```ts
import { getHotkeyManager } from '@tanstack/hotkeys'

const manager = getHotkeyManager()
const checkbox = document.querySelector<HTMLInputElement>(
  '#single-key-shortcuts',
)!

checkbox.checked = !manager.scopes.state.characterKeysSuspended
manager.scopes.subscribe((scopes) => {
  checkbox.checked = !scopes.characterKeysSuspended
})

checkbox.addEventListener('change', () => {
  manager.setSuspendCharacterKeys(!checkbox.checked)
})
```

```html
<label>
  <input type="checkbox" id="single-key-shortcuts" />
  Single-key shortcuts
</label>
```

While character keys are suspended, document-level character-key shortcuts pause across the app and report `'suspended'` in cheat sheets (the same status as an inactive scope).

Character keys are on each time the page loads. To keep the user's choice, save it when it changes and call `setSuspendCharacterKeys` with the saved value when the app starts:

```ts
const manager = getHotkeyManager()

manager.setSuspendCharacterKeys(
  localStorage.getItem('single-key-shortcuts') === 'off',
)
manager.characterKeySetting.onSet((suspended) => {
  localStorage.setItem('single-key-shortcuts', suspended ? 'off' : 'on')
})
```

`characterKeySetting.onSet` runs after each `setSuspendCharacterKeys` call that changes the value, and returns a function that removes the listener.

Avoid setting `preventDefault: 'always'` on character-key shortcuts that users can turn off, or they will continue swallowing keys while suspended.

These shortcuts keep working while character keys are suspended:

| Hotkey | Why it keeps working |
| --- | --- |
| `Mod+K`, `Control+K`, `Alt+K` | Includes `Control`, `Alt`, or `Meta` |
| `Escape`, `Enter`, `Tab`, `ArrowUp`, `F1` | Does not type a character |
| `['Mod+K', 'C']` | At least one step uses a modifier or non-character key |
| Element-targeted hotkeys (`target` other than `body` or root) | Fires only while focus is inside that widget |

Suspension inspects the _current_ binding, so if a user remaps `K` to `Mod+K`, it continues working even while character keys are suspended.

### Let users remap them

[Custom (User) Hotkeys](./custom-hotkeys) paired with [Hotkey Recording](./custom-hotkey-recording) meet WCAG 2.1.4 on their own as long as users can rebind every character-key shortcut to include `Control`, `Alt`, or `Meta`. Adding `Shift` alone still counts as a character-key shortcut. Offering both a master toggle and per-action remapping gives users the most control.

### Scope them to an element

If a single-key shortcut only makes sense inside one widget (such as `J` and `K` moving through a focused list), pass that element as `target`. See [Hotkey targets](./hotkeys#hotkey-targets).

## Discoverability, RTL, and assistive-technology keys

- **Make shortcuts discoverable.** List shortcuts in a [cheat sheet](./cheat-sheet-ui-helpers) and reveal [hints](./hotkey-hints) while the user holds a modifier or is partway through a sequence. A setting that [always shows hints](./hotkey-hints#always-show-hints-or-turn-them-off) helps people who cannot hold a key down or who forget shortcuts.
- **Right-to-left pages.** Add `dir="ltr"` to visible `<kbd>` labels, or pass `isolate: true` for inline strings, so keys do not reverse on RTL pages (see [Formatting & Display](./formatting-display#keep-labels-in-order-on-right-to-left-pages)). Browsers never render `aria-keyshortcuts`, so pass its value unchanged.
- **Leave screen reader browse-mode keys alone.** Screen readers use single letters in browse mode before the page sees them. For example, NVDA jumps by heading with `H` and by link with `K`. Prefer `Mod` chords for app-wide actions, keep single-key shortcuts opt-in or widget-scoped, and avoid browser-reserved chords like `Mod+L` or `Mod+W`.
