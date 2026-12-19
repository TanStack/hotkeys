---
title: UI Libraries & Overlays
id: ui-libraries-and-overlays
description: Coordinate TanStack Hotkeys with UI component libraries, modals, popovers, dropdown menus, and rich-text editors using ignoreDefaultPrevented and automatic Escape handling.
---

Component libraries close dialogs, popovers, and menus when the user presses `Escape`, and rich-text editors bind chords like `Mod+B` and `Mod+Z`. Without coordination, one keypress can close a menu *and* fire your app's own `Escape` handler at the same time.

TanStack Hotkeys gives you two mechanisms for working cleanly alongside UI libraries: automatic `Escape` handling for open overlays, and `ignoreDefaultPrevented` for libraries that claim keys without stopping propagation.

## Skip keys a library already handled

When a component library or rich-text editor handles a key by calling `event.preventDefault()` without calling `event.stopPropagation()`, the event still bubbles to `document` and reaches your hotkey.

Turn on `ignoreDefaultPrevented: true` in your shared defaults so hotkeys skip any event another listener has already prevented. A hotkey's own `preventDefault` is ignored for this check, so your own element and document hotkeys still compose normally.

> [!NOTE]
> `ignoreDefaultPrevented` only sees `preventDefault()` calls from listeners that run *before* your hotkey (such as handlers on a child element or in the capture phase). Libraries that attach a fresh `document` listener only when an overlay opens run *after* your hotkeys, so `ignoreDefaultPrevented` cannot see them. For `Escape` on those overlays, rely on automatic overlay detection below.

### Which libraries need `ignoreDefaultPrevented: true`

<!-- ::start:framework -->

# React

Turn on `ignoreDefaultPrevented: true` if you use:

- Radix UI or shadcn/ui (including `vaul` and `cmdk`), which prevent default on `Escape` in dialogs, popovers, selects, and menus
- Chakra UI or Ark UI
- `react-select`
- Tiptap, ProseMirror, CodeMirror, or Lexical, which handle chords such as `Mod+B` and `Mod+Z` inside the editor

React Aria, Base UI, MUI dialogs and menus, Headless UI menus and listboxes, and Monaco call `stopPropagation()` on the keys they handle, so your hotkeys never see those events.

# Preact

Component libraries used via `preact/compat` behave the same as in React. Turn on `ignoreDefaultPrevented: true` for Radix UI, shadcn/ui (`vaul`, `cmdk`), Chakra UI, Ark UI, `react-select`, Tiptap, ProseMirror, CodeMirror, and Lexical.

# Solid

Turn on `ignoreDefaultPrevented: true` if you use Ark UI.

Kobalte (including `solid-ui` and `shadcn-solid`) and Corvu handle `Escape` after your hotkeys, so `ignoreDefaultPrevented` does not apply there. Their dialogs still receive `Escape` through automatic overlay detection below.

# Angular

Turn on `ignoreDefaultPrevented: true` if you use:

- Angular Material or the Angular CDK (dialogs, bottom sheets, menus, and selects)
- `spartan/ui`
- `ng-zorro-antd` (modals, selects, tooltips, and popovers)

PrimeNG dialogs, drawers, and popovers, as well as `ng-bootstrap` dropdowns and typeaheads, handle `Escape` after your hotkeys and rely on overlay detection below.

# Vue

Turn on `ignoreDefaultPrevented: true` if you use:

- Ark UI
- Tiptap, ProseMirror, or CodeMirror
- PrimeVue `CascadeSelect`, `TreeSelect`, `ContextMenu`, `TieredMenu`, or `DatePicker`

Reka UI (including `shadcn-vue` and Nuxt UI) and most other Vue overlay libraries do not call `preventDefault()` on `Escape`. Their dialogs still receive `Escape` through overlay detection below.

# Svelte

Turn on `ignoreDefaultPrevented: true` if you use Skeleton or Ark UI.

Bits UI (including `shadcn-svelte`) and Melt UI attach a `document` listener when an overlay opens, so their `preventDefault()` runs after your hotkeys. Bits UI dialogs still receive `Escape` through overlay detection below.

# Lit

Turn on `ignoreDefaultPrevented: true` if you use menus or selects from Material Web, Spectrum Web Components, or FAST.

# Alpine

Most Alpine overlays use `@keydown.escape.window` and do not call `preventDefault()`, so `ignoreDefaultPrevented` rarely applies. Rely on automatic overlay detection and scopes below.

# Ember

Turn on `ignoreDefaultPrevented: true` if you use `ember-headlessui` menus. `ember-power-select` and `ember-basic-dropdown` close on `Escape` without calling `preventDefault()`.

# Octane

Turn on `ignoreDefaultPrevented: true` if a component library or editor in your app calls `preventDefault()` on handled keys without stopping propagation.

# Vanilla

Turn on `ignoreDefaultPrevented: true` if you use Tiptap, ProseMirror, CodeMirror, or Lexical, or another library that calls `preventDefault()` on handled keys without stopping propagation. Monaco calls `stopPropagation()` on the keys it handles, so your hotkeys never see those events.

The core package has no shared defaults, so set the option on each hotkey or in an [options object you share](../framework/vanilla/guides/hotkeys.md#share-options-across-hotkeys).

<!-- ::end:framework -->

## Let an open overlay handle `Escape`

By default, TanStack Hotkeys keeps `Escape` working for the innermost open overlay. When focus is inside a modal, popover, or menu, `Escape` hotkeys registered outside it are skipped automatically (no callback, no `preventDefault()`, no `stopPropagation()`). A hotkey targeted at the overlay itself, or at an element inside it, still receives `Escape`.

TanStack Hotkeys detects open overlays at `window` before `document` listeners run:

- Native `<dialog>` elements opened with `showModal()`, or non-modal dialogs with `closedby="any"` or `closedby="closerequest"` (ignoring `<dialog closedby="none">`). When modal dialogs stack, only the top one counts.
- Open popovers (`popover` or `popover="auto"`), excluding `popover="manual"`.
- The innermost ancestor around focus with `role="dialog"`, `role="alertdialog"`, `role="menu"`, an expanded `combobox` (`aria-expanded="true"`), or a focused `aria-expanded="true"` trigger with `aria-haspopup` other than `"false"`.

### Scope rules inside overlays

Inside an ARIA `role="dialog"` or `role="alertdialog"`, hotkeys in any named scope keep `Escape` regardless of `target`. That lets a dialog component using its own scope close itself while an inner menu or combobox inside the dialog still closes first. Make a dialog's scope `exclusive` if other named scopes could remain active behind it.

Native `<dialog>` and `popover` overlays take `Escape` before any hotkey outside them, regardless of scope.

## Guidelines for your own `Escape` hotkeys

1. **Let the browser close native `<dialog>` and `popover`.** Do not register a custom `Escape` hotkey for a modal `<dialog>` (`showModal()`) or `popover="auto"`. A `popover="manual"` popover does not close on `Escape`, so close it with an `Escape` hotkey targeted at that element. For a non-dismissible dialog, use `<dialog closedby="none">` and also call `preventDefault()` on its `cancel` event for older browsers.
2. **Target custom overlays directly.** If you build your own ARIA dialog, pass the overlay element as `target` on its `Escape` hotkey instead of registering a global `Escape`.
3. **Keep `Escape` out of page sections and sequences.** A named page section with an `Escape` hotkey can steal `Escape` from a library's ARIA dialog, and putting `Escape` in a sequence competes with every overlay on the page.
4. **Guard global `Escape` when automatic detection cannot see an overlay.** Automatic detection cannot see:
   - An overlay that lost focus (for example, when the focused button inside it was removed from the DOM and the browser moved focus to `<body>`, or a click opened a popover in a shadow root in Safari, which doesn't focus the clicked button)
   - An overlay that renders none of the native or ARIA roles above (such as an Alpine `@keydown.escape.window` modal)
   - An overlay inside a closed shadow root, or a popover in another component's shadow root while focus stays outside that component
   - An overlay closed by a `window` capture listener registered before your first hotkey

   In those cases, either wrap the overlay in an `exclusive` scope while it is open, or pass `enabled: !isOpen` on your global `Escape` hotkey (keeping `preventDefault: true`, not `'always'`).

   If you use an `exclusive` scope with a library that closes its overlay *before* your hotkey listener runs (such as Radix UI, `cmdk`, or Angular CDK), also set `ignoreDefaultPrevented: true` on the global `Escape` hotkey. Otherwise the scope releases as the overlay closes, and the same keypress falls through to the global handler. Using `enabled: !isOpen` does not need that extra option because a hotkey enabled mid-keypress skips that press.

## Framework overlay compatibility

<!-- ::start:framework -->

# React

Dialogs from Radix UI, shadcn/ui, Headless UI, Mantine, MUI, Ant Design, Base UI, React Aria, and Ark UI close on `Escape` without triggering outer hotkeys, as do Radix UI popovers, dropdown menus, and `cmdk`'s `Command.Dialog`. In a React Aria `ComboBox`, the first `Escape` closes the popup list and the second runs your hotkey.

See [Group hotkeys into scopes](../framework/react/guides/hotkeys-provider-and-scopes.md#group-hotkeys-into-scopes) to give a custom overlay its own scope.

# Preact

Component libraries used via `preact/compat` behave the same as in React, including Radix UI dialogs and Headless UI `Dialog`.

See [Group hotkeys into scopes](../framework/preact/guides/hotkeys-provider-and-scopes.md#group-hotkeys-into-scopes) to give a custom overlay its own scope.

# Solid

Kobalte dialogs (including `solid-ui` and `shadcn-solid`) and Corvu dialogs close on `Escape` without triggering outer hotkeys.

See [Group hotkeys into scopes](../framework/solid/guides/hotkeys-provider-and-scopes.md#group-hotkeys-into-scopes) to give a custom overlay its own scope.

# Angular

Angular CDK dialogs and Angular Material dialogs and menus close on `Escape` without triggering outer hotkeys. For other Angular overlay libraries without ARIA dialog roles, guard global `Escape` with a scope or `enabled`.

See [Group hotkeys into scopes](../framework/angular/guides/provide-hotkeys-and-scopes.md#group-hotkeys-into-scopes) to give a custom overlay its own scope.

# Vue

Reka UI dialogs and popovers (including `shadcn-vue` and Nuxt UI), Headless UI `Dialog`, Vuetify dialogs, and PrimeVue dialogs close on `Escape` without triggering outer hotkeys.

See [Group hotkeys into scopes](../framework/vue/guides/hotkeys-provider-and-scopes.md#group-hotkeys-into-scopes) to give a custom overlay its own scope.

# Svelte

Bits UI dialogs (including `shadcn-svelte`) close on `Escape` without triggering outer hotkeys. Note that Bits UI `Popover` content renders without an ARIA role, so guard a global `Escape` hotkey while it is open using the pattern above.

See [Group hotkeys into scopes](../framework/svelte/guides/hotkeys-provider-and-scopes.md#group-hotkeys-into-scopes) to give a custom overlay its own scope.

# Lit

Shoelace, Web Awesome, and Material Web dialogs close on `Escape` without triggering outer hotkeys.

See [Activate a scope](../framework/lit/guides/hotkey-manager.md#activate-a-scope) to give a custom overlay its own scope.

# Alpine

Pines, Penguin UI, and custom `@keydown.escape.window` modals receive `Escape` automatically when they render one of the native or ARIA roles above and hold focus. Otherwise, guard global `Escape` with a scope or `enabled`.

See [Activate a scope](../framework/alpine/guides/hotkey-manager.md#activate-a-scope) to give a custom overlay its own scope.

# Ember

Overlays that use native `<dialog>`, `popover`, or standard ARIA dialog/menu roles receive `Escape` automatically. For custom dropdowns or modals without those roles, guard global `Escape` with a scope or `enabled`.

See [Activate a scope](../framework/ember/guides/hotkey-manager.md#activate-a-scope) to give a custom overlay its own scope.

# Octane

Overlays that use native `<dialog>`, `popover`, or standard ARIA dialog/menu roles receive `Escape` automatically.

See [Group hotkeys into scopes](../framework/octane/guides/hotkeys-provider-and-scopes.md#group-hotkeys-into-scopes) to give a custom overlay its own scope.

# Vanilla

Overlays that use native `<dialog>`, `popover`, or standard ARIA dialog/menu roles receive `Escape` automatically. For custom dropdowns or modals without those roles, guard global `Escape` with a scope or `enabled`.

See [Activate a scope](../framework/vanilla/guides/hotkey-manager.md#activate-a-scope) to give a custom overlay its own scope.

<!-- ::end:framework -->
