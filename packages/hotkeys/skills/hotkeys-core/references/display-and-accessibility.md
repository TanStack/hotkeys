# Display and accessibility

## Visible shortcut labels

- **Use your adapter's label formatter in components.** It fills in the provider's `platform`, applies shared `formatForDisplay` defaults (`useSymbols`, `keyLabels`), and adapts physical bindings (`[KeyQ]`) to the user's keyboard layout in Chromium browsers (Firefox and Safari keep US labels).
- **Outside components**, call plain `formatForDisplay(hotkey, { platform })` and pass `platform` explicitly. Plain `formatForDisplay` exports on adapters are deprecated for component code.
- **Localize key and modifier names with `keyLabels`.** Key modifiers by canonical name: `keyLabels: { Control: 'Strg', Shift: 'Umschalt' }`. `Mod` uses the `Meta` label on macOS and `Control` elsewhere. A modifier label also replaces the macOS symbol, so pass Windows and Linux labels only when the platform isn't `'mac'`. Word labels on macOS also need `useSymbols: { modifiers: false }` or `separatorToken: '+'`, or they join with spaces.
- **Alternates in labels.** `formatForDisplay` shows the primary hotkey for the platform by default; pass `alternatesSeparator: ' or '` to display all alternates.

## Shortcut metadata with `aria-keyshortcuts`

- **Use your adapter's ARIA formatter** on interactive controls that have a shortcut, alongside the visible label.
- It follows the platform and keyboard layout (pass the reactive app hotkey value when formatting custom hotkeys), lists all chord alternates, and returns `undefined` for multi-step sequences or hotkeys that cannot currently fire (disabled or suspended) so the attribute is omitted automatically.

## Single-character shortcuts (WCAG 2.1.4)

- Single-character shortcuts (`K`, `?`, `['G', 'H']`) that work outside a focused widget need an off switch or remapping with a non-printable modifier. Check for an existing setting. If missing, explain the requirement and suggest a fix before adding unrequested UI.
- Use `suspendCharacterKeys` on the root provider (or `getHotkeyManager().suspendCharacterKeys()`) for an app-wide off switch. It suspends character-key shortcuts (reporting `status: 'suspended'`) while keeping modifier chords and element-targeted hotkeys active.

## Platform detection for server rendering and hydration

- On a server, `detectPlatform()` has no `navigator` and defaults to `'linux'`, causing hydration mismatches or wrong labels for macOS and Windows users.
- Read the request's `User-Agent` header, pass `detectPlatform(userAgent)` as `defaultOptions.platform` on the provider (or scope) for both server rendering and initial hydration, and render labels with the adapter's formatter.
- Keep user-agent-dependent responses out of shared caches, or include the detected platform in the cache key.

## Shortcut labels on right-to-left pages

- On a `dir="rtl"` page, browsers reverse punctuation-bounded labels and mirror brackets (`Ctrl+[` renders as `]+Ctrl`).
- Set `dir="ltr"` on the label's `<kbd>` element (or on the wrapper around keycaps built with `parts: true`).
- When embedding a label inside a longer string (such as a `placeholder` or `title`), or when a sequence can display RTL letters on an RTL keyboard layout, pass `isolate: true` to the formatter. Do not wrap labels in `<bdi>`, which reverses combinations like `⌘ ש`.
