# Display and accessibility

## Visible shortcut labels

- Use the adapter's display formatter for platform labels and shared defaults. When the app supplies a `layoutMap`, pass it to the formatter for physical keys and recompute labels on changes. Keep the US fallback when the map is unavailable.
- **Outside components**, call plain `formatForDisplay(hotkey, { platform })` and pass `platform` explicitly. Plain `formatForDisplay` exports on adapters are deprecated for component code.
- **Localize key and modifier names with `keyLabels`.** Key modifiers by canonical name: `keyLabels: { Control: 'Strg', Shift: 'Umschalt' }`. `Mod` uses the `Meta` label on macOS and `Control` elsewhere. A modifier label also replaces the macOS symbol, so pass Windows and Linux labels only when the platform isn't `'mac'`. Word labels on macOS also need `useSymbols: { modifiers: false }` or `separatorToken: '+'`, or they join with spaces.
- **Alternates in labels.** `formatForDisplay` shows the primary hotkey for the platform by default; pass `alternatesSeparator: ' or '` to display all alternates.

## Shortcut metadata with `aria-keyshortcuts`

- **Use your adapter's ARIA formatter** on interactive controls that have a shortcut, alongside the visible label.
- It follows the platform and keyboard layout (pass the reactive app hotkey value when formatting custom hotkeys), lists all chord alternates, and returns `undefined` for multi-step sequences or hotkeys that cannot currently fire (disabled or suspended) so the attribute is omitted automatically.

## Shortcut hints on controls

- **Use your adapter's hint API** to show a label beside a control. It shows while the user holds one of the hotkey's modifiers, or after they start its sequence until the sequence's `timeout` ends. It registers nothing, so a hotkey that isn't registered or can't fire shows no hint.
- Hints wait 250 ms, so a shortcut pressed at full speed shows none. Pass `delay: 0` to show at once, or set `defaultOptions.hotkeyHint.delay` when the adapter supports provider defaults. In tests, advance timers past the delay or pass `delay: 0`.
- To list what the user can press next, use the adapter's plural hints API. Don't build that list from `matchedStepCount`.
- To show every shortcut, such as from a cheat sheet or a user preference, set the hint mode instead of tracking state per control. `'active'` shows hints for hotkeys that can fire now, `'all'` adds disabled, suspended, and unfocused ones, `'off'` shows none, and `'matching'` is the default. Outside components, call `setHotkeyHintMode(mode)`.

## Single-character shortcuts (WCAG 2.1.4)

- Single-character shortcuts (`K`, `?`, `['G', 'H']`) that work outside a focused widget need an off switch or remapping with a non-printable modifier. Check for an existing setting. If missing, explain the requirement and suggest a fix before adding unrequested UI.
- Bind the app-wide off switch to your adapter's suspend-character-keys API, or call `getHotkeyManager().setSuspendCharacterKeys(true)` outside components. Save the preference through `suspendCharacterKeys` and `onSuspendCharacterKeysChange` if your provider exposes them. Otherwise persist and restore it in the app. This setting suspends character-key shortcuts (reporting `status: 'suspended'`) while keeping modifier chords and element-targeted hotkeys active.

## Platform detection for server rendering and hydration

- On a server, `detectPlatform()` has no `navigator` and defaults to `'linux'`, causing hydration mismatches or wrong labels for macOS and Windows users.
- Read the request's `User-Agent` header, then use `detectPlatform(userAgent)` for both server rendering and initial hydration. Pass the platform through the adapter's provider, scope or formatter options.
- Keep user-agent-dependent responses out of shared caches, or include the detected platform in the cache key.

## Shortcut labels on right-to-left pages

- On a `dir="rtl"` page, browsers reverse punctuation-bounded labels and mirror brackets (`Ctrl+[` renders as `]+Ctrl`).
- Set `dir="ltr"` on the label's `<kbd>` element (or on the wrapper around keycaps built with `parts: true`).
- When embedding a label inside a longer string (such as a `placeholder` or `title`), or when a sequence can display RTL letters on an RTL keyboard layout, pass `isolate: true` to the formatter. Do not wrap labels in `<bdi>`, which reverses combinations like `⌘ ש`.
