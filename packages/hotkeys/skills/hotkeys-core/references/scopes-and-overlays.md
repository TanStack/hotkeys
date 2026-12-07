# Scopes and overlays

## Scope rules

- **A scope is a shared name, not an instance.** Two mounted providers with the same `scope` share it, and it stays active until both unmount. Always generate a unique per-instance name (such as `` `dialog-${id}` ``) for reusable exclusive dialogs so stacked dialogs do not share one scope.
- **Global scope.** Hotkeys outside any scoped provider belong to `'global'`, which is active unless an exclusive scope suspends it.
- **Precedence.** When two active scopes bind the same key, a nested scope beats outer scopes; otherwise the most recently activated scope wins. Only the winning scope runs, and same-key bindings in different scopes do not trigger duplicate warnings.
- **Exclusive scopes.** `exclusive: true` suspends every other scope except scopes nested inside it. Pass `exclusive: { allow: ['global'] }` to keep specific scopes active. With stacked exclusive scopes, the highest-precedence one owns the keyboard until it closes.
- **Turning off a mounted scope.** A provider with `enabled: false` turns off its scope and all nested scopes while staying mounted (useful for hidden tabs or panes).
- **Per-hotkey override.** A hotkey's `scope` option, or an app hotkey's declared `scope`, overrides the enclosing provider's scope.
- **Component tree, not DOM tree.** Scopes follow the component tree, so portaled dialogs keep their scope.
- **Toggle-open shortcut inside an exclusive dialog.** The shortcut that opened an exclusive dialog is suspended while it is open. Register that same hotkey inside the dialog if pressing it again should close the dialog.
- **Reading scope and status state.** Use your adapter's scope-state API instead of subscribing to `manager.scopes`. Filter registrations by `status === 'active'` (`'suspended'` means the scope is off or suspended; `'disabled'` means `enabled` is `false` or its getter returned `false`).

## Overlays and `Escape`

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
