# Scopes and overlays

## Registration lifetime

Keep registration with the action. Outside a component, save the handle from `getHotkeyManager().register(binding, callback)` and call `handle.unregister()` on disposal. Inside a widget's existing keyboard handler, use `matchesKeyboardEvent` to check a chord without adding another listener.

Use `enabled` for temporary unavailability. Returning early from the callback leaves the shortcut active and can still consume the browser action.

## Scope activation and precedence

- Providers sharing a name share activation. Give stacked exclusive dialogs distinct names. Portals keep the component's scope. An explicit binding scope overrides the provider.
- Nested scopes win over outer scopes. Otherwise the most recently activated scope wins. Same-key bindings in different scopes do not trigger duplicate warnings.
- An exclusive scope suspends peers and `'global'` but keeps nested scopes active. Use `exclusive: { allow: ['global'] }` to keep global commands. Register the opener inside the dialog too if it should toggle closed.
- Use `enabled: false` to turn off a mounted scope and its children. Read state through the adapter. A disabled registration differs from one suspended by its scope. A palette can still offer suspended commands.

## Escape handling in dialogs, popovers and menus

TanStack Hotkeys automatically yields `Escape` to the innermost open overlay so outer `Escape` hotkeys do not fire behind it. Detected overlays:

- Native `<dialog>` opened with `showModal()` (unless `closedby="none"`), and non-modal `<dialog>` with `closedby="any"` or `"closerequest"`.
- Open popovers (`popover` or `popover="auto"`, excluding `popover="manual"`).
- Around focus: ancestors with `role="dialog"`, `role="alertdialog"`, `role="menu"`, an expanded `combobox`, or a focused popup trigger with `aria-expanded="true"`.

Follow these guidelines when wiring `Escape`:

- **Do not register `Escape` for native `<dialog>` (`showModal()`) or `popover="auto"`.** The browser closes them. Only register a targeted `Escape` for `popover="manual"`. For a non-dismissible dialog, use `<dialog closedby="none">` and call `preventDefault()` on its `cancel` event.
- **Target custom overlays directly.** Pass the overlay element as `target` on its `Escape` hotkey, or register it in the ARIA dialog's own scope. A global `Escape` skips the overlay it intends to close.
- **Keep `Escape` out of page-section scopes and sequences.** Inside an ARIA `role="dialog"` or `"alertdialog"`, hotkeys in any named scope keep `Escape` regardless of `target`, so a page-section `Escape` can steal `Escape` from a library's dialog.
- **Guard global `Escape` for undetectable overlays.** If an overlay has no native/ARIA role or can lose focus (for example, a focused delete button inside it is removed from the DOM), guard global `Escape` with `enabled: !open` or an `exclusive` scope. Keep default `preventDefault: true` (never `'always'`, which blocks overlays that check `defaultPrevented`).
- **UI libraries that prevent keys before your hotkey runs.** If a UI library or rich-text editor handles keys via `preventDefault()` without calling `stopPropagation()`, set `ignoreDefaultPrevented: true` in shared defaults. This is also required when guarding global `Escape` with an `exclusive` scope around an overlay library that closes before your listener runs (otherwise the scope releases and the same key press falls through).
