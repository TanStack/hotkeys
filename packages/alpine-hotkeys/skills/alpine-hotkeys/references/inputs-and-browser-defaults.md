# Input handling and browser defaults

## When to change `ignoreInputs`

Omit `ignoreInputs` to keep `'auto'`. Decide per binding.

- **Open commands while typing.** `Mod+K` already works in a text field.
- **Preserve native undo.** Set `ignoreInputs: true` on the app's `Mod+Z`. Check redo, select all and clipboard shortcuts for the same conflict.
- **Send with Enter.** Target the textarea itself. Shift+Enter still inserts a newline. For a single-line field in a form with a submit button, use the form's submit handler.
- **Override focused controls.** Use `ignoreInputs: false` only if the key must fire everywhere within the target. Document-wide Enter can steal a button click.

## Which keys focused controls keep

- Editable inputs, textareas, selects and `contenteditable` regions keep typing and navigation keys, including Shift and Alt combinations. Control or Meta chords, Escape, function keys and media keys still work under `'auto'`.
- Sequences use the first step. `['G', 'S']` leaves typing alone, but `['F2', 'S']` can consume the S while editing.
- Buttons keep Enter and Space, links keep Enter, and ARIA grids keep arrows. A focused button can still trigger an unrelated shortcut like K. Avoid blanket checks for interactive elements.
- Targeting a control directly lets it handle its own keys. Targeting a container limits the shortcut to that region while preserving input protection for descendants.

## Browser actions and propagation

A match normally prevents the browser action and stops propagation. Each option is independent. Use `ignoreDefaultPrevented: true` to yield when a widget has already called `preventDefault()`.

A disabled or suspended shortcut normally leaves the browser action alone. Use `preventDefault: 'always'` on a chord only when the browser action must stay blocked, such as Save Page while Save is disabled. This does not stop propagation for the disabled chord. Sequences treat `'always'` as `true`.
