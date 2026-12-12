---
title: Inputs & Browser Behavior
id: inputs-and-browser-defaults
description: How TanStack Hotkeys protects text inputs, native controls, and ARIA widgets with ignoreInputs, and how preventDefault and stopPropagation interact with the browser.
---

Every keypress in a web app has three potential claimants: the focused control on the page, the browser itself, and your shortcut handler. TanStack Hotkeys ships with defaults designed to let typing and built-in controls work normally without making global shortcuts feel broken.

## Typing in inputs does not trigger shortcuts

If your app binds `K` to an action, typing the word "okay" into a search box should never fire it. At the same time, pressing `Mod+S` or `Escape` inside that same box *should* still save or close the dialog.

That is why `ignoreInputs` defaults to `'auto'`. Instead of a blunt on/off switch, `'auto'` looks at the hotkey itself (or the first step of a sequence) to decide whether it would collide with typing:

| Hotkey | Behavior in inputs | Why |
| --- | --- | --- |
| `K`, `Shift+K`, `Alt+K`, `?` | Ignored | These keys type text |
| `ArrowLeft`, `Home`, `Backspace`, `Enter` | Ignored | Text fields use these keys to move the caret and edit text |
| `Mod+S`, `Control+K`, `Meta+Enter` | Fires | Primary shortcuts should still work while editing |
| `Escape` | Fires | Users expect `Escape` to close dialogs from inside inputs |
| `F5`, `Shift+F10`, `MediaPlayPause` | Fires | Function keys (`F1` to `F24`) and media keys do not type text |

Media keys are keys whose names start with `Audio`, `Browser`, `Launch`, or `Media`, such as `AudioVolumeMute`, `BrowserBack`, `LaunchMail`, and `MediaTrackNext`. Both function keys and media keys fire in inputs with any modifiers. Sequences follow their first step, so `['F2', 'R']` fires inside a text field and its second key does not type `r` into the box.

### What counts as a text input

TanStack Hotkeys treats these elements as text inputs, including when they live inside open shadow roots:

- Editable `<input>` types (`text`, `search`, `email`, `number`, and date or time types, unless `readOnly`)
- Non-`readOnly` `<textarea>` and `<select>` elements
- `contenteditable` elements, and elements with `role="textbox"` or `role="searchbox"`
- Elements hiding focus inside a closed shadow root, or form-associated custom elements without a `role` attribute

Non-text controls (checkboxes, radio buttons, sliders, color pickers, file inputs, and buttons) are not text inputs, so single-letter shortcuts like `K` still work while they have focus. They only protect the specific interaction keys they use (see [Focused controls keep their own keys](#focused-controls-keep-their-own-keys)). Custom elements can set a role like `role="checkbox"` to get the same treatment.

### Overriding `ignoreInputs`

A hotkey whose `target` is the input element itself always receives its events, because targeting the input explicitly opts into handling its keys. Use this for a message box that sends on `Enter`: set `target` to the `<textarea>` and leave `ignoreInputs` alone. `Shift+Enter` still adds a line, and `Enter` still works on the buttons and links around it. To submit a `<form>` that has a submit button, you don't need a hotkey, because `Enter` in a single-line field already fires the form's `submit` event.

For document-level hotkeys, you can override `'auto'` in either direction:

- Set `ignoreInputs: false` when a typing or navigation key should fire wherever focus is. It turns off protection for buttons, links, and widgets too, so a document-level `Enter` hotkey fires instead of clicking a focused Cancel button.
- Set `ignoreInputs: true` when even `Mod` shortcuts should stay out of text fields.

## When `Mod` chords conflict with text editing

Because `Control` and `Meta` chords fire inside inputs under `'auto'`, a document-level hotkey can intercept a chord the browser uses for text editing. For example, binding `Mod+Z` on `document` runs your app's undo handler while the user is typing in a search box, blocking the input's own undo.

Watch out for these browser text-editing chords:

- Undo and redo: `Mod+Z`, `Mod+Shift+Z`, and `Control+Y` on Windows
- Select all, copy, cut, and paste: `Mod+A`, `Mod+C`, `Mod+X`, and `Mod+V`
- Word and line caret movement or deletion: `Mod` with arrow keys, `Backspace`, or `Delete`
- Rich-text formatting: `Mod+B`, `Mod+I`, and `Mod+U`

`'auto'` does not try to filter these automatically because there is no reliable universal list. Editing shortcuts vary by operating system, macOS lets users rebind them, and browsers do not report whether a keypress would edit the focused field.

Pick the pattern that matches where the shortcut belongs:

- **Text fields should keep the chord:** set `ignoreInputs: true` on the hotkey so it runs everywhere except inside text fields.
- **The shortcut belongs to one area (a canvas, grid, or editor):** set `target` to that element so key presses in unrelated inputs never reach it. Because a hotkey always receives events on its own `target`, a rich-text editor targeting its own element keeps handling `Mod+B` and `Mod+Z` cleanly.

## Focused controls keep their own keys

Native controls and ARIA widgets rely on keys like `Space`, `Enter`, and arrow keys for keyboard accessibility. Whenever `ignoreInputs` is `'auto'` or `true`, hotkeys skip those reserved keys while a matching control (or an element inside it) has focus:

| Focused control | Keys it keeps |
| --- | --- |
| `<button>`, button, image, color, and file inputs, `<summary>`, `role="button"` | `Enter`, `Space` |
| Checkbox inputs, `role="checkbox"`, `"switch"`, `"radio"` | `Space` |
| Radio inputs, `role="radiogroup"` | Arrow keys, `Space` |
| Range inputs, `role="slider"` | Arrow keys, `Home`, `End`, `PageUp`, `PageDown` |
| Read-only text inputs | `ArrowLeft`, `ArrowRight`, `Home`, `End` |
| Read-only textareas | Arrow keys, `Home`, `End`, `PageUp`, `PageDown` |
| Links with `href`, `role="link"` | `Enter` |
| `role="tab"`, `"option"`, `"treeitem"`, `"menuitem"` (all forms) | `Enter`, `Space` |
| `role="menu"`, `"menubar"`, `"tree"` | Arrow keys, `Home`, `End`, `Enter`, `Space`, typeahead characters |
| `role="listbox"` | Vertical arrows (horizontal if `aria-orientation="horizontal"`), `Home`, `End`, `Enter`, `Space`, typeahead |
| `role="combobox"` (without a text field) | `ArrowUp`, `ArrowDown`, `Home`, `End`, `Enter`, `Space`, typeahead |
| `role="tablist"` | Horizontal arrows (vertical if `aria-orientation="vertical"`), `Home`, `End`, `Enter`, `Space` |
| `role="toolbar"` | Horizontal arrows (vertical if `aria-orientation="vertical"`), `Home`, `End` |
| `role="grid"`, `"treegrid"` | Arrow keys, `Home`, `End`, `PageUp`, `PageDown`, `Enter`, `Space` |
| `role="spinbutton"` | `ArrowUp`, `ArrowDown`, `Home`, `End`, `PageUp`, `PageDown` |

A few boundaries keep this predictable:

- `Control`, `Meta`, and `Alt` shortcuts are never skipped by focused controls. `Enter` and `Space` are skipped only without modifiers, while navigation and typeahead keys are also skipped with `Shift` for selection extension.
- Controls only protect their keys when they sit *inside* the hotkey's `target`. If you target a listbox directly with `target`, your hotkey still receives arrow keys so the widget can implement its own navigation.
- Set `ignoreInputs: false` to bypass control protection completely.
- The hotkey recorder skips only text fields, so users can still record `Enter` or `Space` while the record button keeps focus.

### How `ignoreInputs` decides on each keypress

Because `ignoreInputs` interacts with `target`, text fields, and focused native or ARIA controls at the same time, it helps to trace the exact decision path in one place. Follow a keypress from top to bottom to see whether your hotkey fires or yields to the focused element:

```mermaid
flowchart TD
  A["Keypress reaches hotkey"] --> B{"ignoreInputs option"}
  B -- "false" --> FIRE["Hotkey can fire"]
  B -- "true" --> CTRL
  B -- "'auto' (default)" --> C{"Uses Control or Meta, or is Escape, F1-F24, or a media key?"}
  C -- "Yes" --> FIRE
  C -- "No (single key, Shift, or Alt)" --> CTRL{"Focus inside a text field or control within target?"}
  CTRL -- "No (or target is the control)" --> FIRE
  CTRL -- "Editable text field" --> SKIP["Skip hotkey (let control handle key)"]
  CTRL -- "Native control or ARIA widget" --> D{"Does this control reserve the key?"}
  D -- "Yes (for example, Space on a button)" --> SKIP
  D -- "No (for example, K on a button)" --> FIRE
```

## Preventing browser actions

Both `preventDefault` and `stopPropagation` default to `true`. When a user presses `Mod+S`, you want your save handler to run without opening the browser's Save Page dialog. When they press `Mod+K`, you do not want the browser jumping to the address bar or firing duplicate listeners higher in the DOM.

- Unmatched keys are never touched.
- In a sequence like `['Mod+K', 'Mod+C']`, every matching step calls `preventDefault()`, while `stopPropagation()` runs only on the final step so earlier keys can still reach other listeners.
- Set `preventDefault: false` or `stopPropagation: false` when you only want to observe a key without blocking it.
- Some shortcuts (`Mod+T`, `Mod+N`, `Mod+W`, `Alt+Tab`, `Command+Tab`) are reserved by the browser or OS before they ever reach your page. See your framework's Choosing Valid Hotkeys guide for the full list.
- Avoid binding `Tab`, `Shift+Tab`, or `F6` on `document`, which breaks keyboard focus navigation. Scope those to a specific element `target` instead.

## Hotkeys that cannot fire leave the key alone

When a hotkey is disabled (`enabled: false`) or its scope is inactive or suspended, it stops calling `preventDefault()`. That default is safe, but it has one surprise: if you disable `Mod+S` while there are no unsaved changes, pressing `Mod+S` opens the browser's Save Page dialog instead of doing nothing.

If you want a disabled or suspended chord to keep blocking the browser's default action, set `preventDefault: 'always'` (either per hotkey or in your provider's shared defaults). With `'always'`:

- It prevents the browser's default action while disabled or suspended, without running your callback.
- It does *not* stop propagation, so other listeners still see the event.
- It still respects `ignoreInputs` while typing in fields.
- If another active hotkey handles the same key, that active hotkey's options take over.
- Sequences treat `'always'` as `true`.

Do **not** use `preventDefault: 'always'` on shortcuts you turn off specifically to give keys back to the browser. Keep `preventDefault: true` on these:

- **Clipboard and editing chords.** `Mod+C`, `Mod+A`, and `Mod+Z` enabled only while canvas items are selected would block native copy and undo elsewhere if `'always'` were set.
- **Single-key accessibility shortcuts.** Character-key shortcuts paused by `suspendCharacterKeys` or a user preference would keep swallowing `Space`, arrow keys, or `/` if `'always'` were set.
- **`Tab` shortcuts.** Disabling them would still trap keyboard focus.

> [!NOTE]
> Single-key shortcuts like `K` or `['G', 'G']` also need a way for users to turn them off, remap them, or scope them to focus under WCAG 2.1.4. See your framework's Accessibility guide.
