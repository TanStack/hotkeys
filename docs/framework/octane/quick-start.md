---
title: Quick Start
id: quick-start
description: Add keyboard shortcuts to an Octane app with TanStack Hotkeys. Register hotkeys, show them in your UI, and group them with scoped providers.
---

This guide walks through adding keyboard shortcuts to an Octane app. If you have not installed `@tanstack/octane-hotkeys` yet, start with [Installation](../../installation).

## Register your first hotkey

You do not need a provider or global setup to start. Call `useHotkey` inside the component that owns the action:

```tsx
import { useHotkey } from '@tanstack/octane-hotkeys'

function Editor() @{
  useHotkey('Mod+S', () => saveDocument())

  <textarea />
}
```

With no extra options, this single call handles the common edge cases for you. `Mod` resolves to Command on macOS and Control on Windows and Linux. Pressing `Mod+S` runs `saveDocument()`, blocks the browser's Save Page dialog, and still works while the user is typing inside the `<textarea>`. When `Editor` unmounts, the listener cleans itself up.

Write hook calls in compiler-enabled `.tsrx` components. They can sit behind a condition, but not inside a plain JavaScript loop. Custom hooks in plain `.ts` or `.js` files must start with `/** @jsxImportSource octane */` or import a value from `octane` so each call gets its own slot. See [Custom hooks](./guides/hotkeys#custom-hooks).

See [Sensible Defaults](../../guides/sensible-defaults) for every built-in rule and how to change it.

## Register several hotkeys at once

When a component needs more than one shortcut, register them together with `useHotkeys`:

```tsx
import { useHotkeys } from '@tanstack/octane-hotkeys'

function Editor() @{
  useHotkeys([
    { hotkey: 'Mod+S', callback: () => save() },
    { hotkey: 'Mod+Enter', callback: () => publish() },
    { hotkey: 'Mod+D', callback: () => duplicate() },
  ])

  <textarea />
}
```

Because `useHotkeys` takes an array, you can also generate shortcuts from dynamic data whose length changes between renders, which you cannot do by calling `useHotkey` in a loop.

## Register a sequence

Pass an array of chords anywhere a hotkey is accepted to create a multi-step sequence, pressed one key after another:

```tsx
useHotkey(['G', 'G'], () => scrollToTop())
```

By default, the user has 1 second between steps. `useHotkeys` accepts chords and sequences in the same array:

```tsx
useHotkeys([
  { hotkey: 'Mod+K', callback: () => openSearch() },
  { hotkey: ['G', 'H'], callback: () => goHome() },
  { hotkey: ['G', 'S'], callback: () => goToSettings() },
])
```

## Show shortcuts in your UI

Keep your UI labels in sync with your registered shortcuts by passing the same binding to `useFormatForDisplay`:

```tsx
import { useFormatForDisplay, useHotkey } from '@tanstack/octane-hotkeys'
import type { HotkeyChord } from '@tanstack/octane-hotkeys'

const saveHotkey: HotkeyChord = 'Mod+S'

function SaveButton() @{
  useHotkey(saveHotkey, () => save())
  const formatForDisplay = useFormatForDisplay()

  <button onClick={save}>
    Save <kbd>{formatForDisplay(saveHotkey)}</kbd>
  </button>
}
```

This renders `⌘ S` on macOS and `Ctrl+S` on Windows and Linux. Typing the constant as `HotkeyChord` catches typos and invalid modifier order at compile time. Use `Hotkey` if the binding can also be a sequence.

In server-rendered apps such as TanStack Start or Astro, pass the request's platform to `HotkeysProvider` so server HTML matches the browser on the first paint. See [SSR & Hydration](./guides/ssr).

## Control when hotkeys run

Hotkeys follow component lifecycles. Put a shortcut inside the component it belongs to so it only exists while that UI is on screen:

```tsx
import { useState } from 'octane'
import { useHotkey } from '@tanstack/octane-hotkeys'

function App() @{
  const [isOpen, setIsOpen] = useState(false)

  <div>
    <button onClick={() => setIsOpen(true)}>Settings</button>
    @if (isOpen) {
      <SettingsDialog onClose={() => setIsOpen(false)} />
    }
  </div>
}

function SettingsDialog({ onClose }: { onClose: () => void }) @{
  // Active only while the dialog is open
  useHotkey('Escape', onClose)

  <div role="dialog">...</div>
}
```

When a component stays mounted but its shortcut should pause under certain conditions, pass `enabled`:

```tsx
useHotkey('Mod+S', () => save(), { enabled: hasUnsavedChanges })
```

### Limit a hotkey to one element

Hotkeys listen on `document` by default so they work regardless of focus. To limit a shortcut to a single region of the page, pass a ref as `target`:

```tsx
import { useRef } from 'octane'
import { useHotkey } from '@tanstack/octane-hotkeys'

function Panel() @{
  const panelRef = useRef<HTMLDivElement | null>(null)

  // Fires only while the panel or something inside it has focus
  useHotkey('Escape', () => closePanel(), { target: panelRef })

  <div ref={panelRef} tabIndex={0}>
    ...
  </div>
}
```

An element only receives keyboard events while it or a descendant has focus, so add `tabIndex={0}` if the container is not natively focusable. If the target mounts conditionally inside a child component, see [Elements that mount later](./guides/hotkeys#elements-that-mount-later).

## Add providers and scopes (optional)

Everything above works without a provider. Add `HotkeysProvider` when you want to change defaults across your app or group shortcuts into scopes.

To change default options globally, wrap your app at the root:

```tsx
import { HotkeysProvider } from '@tanstack/octane-hotkeys'

function Root() @{
  <HotkeysProvider defaultOptions={{ hotkey: { timeout: 1500 } }}>
    <App />
  </HotkeysProvider>
}
```

To turn a group of shortcuts on and off together, nest a `HotkeysProvider` with a `scope`. Adding `exclusive` suspends every other scope while that subtree is mounted, which keeps modals and confirmation dialogs from triggering background shortcuts:

```tsx
import { HotkeysProvider, useHotkeys } from '@tanstack/octane-hotkeys'

function ConfirmDialog({ onConfirm, onCancel }: ConfirmDialogProps) @{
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

While `ConfirmDialog` is open, `Enter` and `Escape` belong exclusively to it, and background shortcuts resume automatically when it closes.

> [!NOTE]
> Hooks read the nearest provider *above* the component calling them, so register the dialog's hotkeys inside a child of its `HotkeysProvider`.

See [HotkeysProvider & Scopes](./guides/hotkeys-provider-and-scopes) for nested scope precedence and toggling scopes with `enabled`.

## Where to go next

Core guides:

- [Hotkeys](./guides/hotkeys): chords, options, dynamic lists, targets, platform overrides, and alternates
- [Sequences](./guides/sequences): multi-key shortcuts, timeouts, and overlapping prefixes
- [HotkeysProvider & Scopes](./guides/hotkeys-provider-and-scopes): shared defaults and scoped shortcut groups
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

- [SSR & Hydration](./guides/ssr): server-render platform labels without hydration mismatches
- [Keyboard Layouts](./guides/keyboard-layouts): type-check keys from international layouts
- [Testing](./guides/testing): reset singletons, pin platforms, and test lock keys
- [Hotkey Manager](./guides/hotkey-manager): register hotkeys and use core utilities outside Octane
- [UI Libraries & Overlays](../../guides/ui-libraries-and-overlays): coordinate with Radix, shadcn/ui, MUI, and editors
