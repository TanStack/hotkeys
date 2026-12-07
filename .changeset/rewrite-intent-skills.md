---
'@tanstack/hotkeys': patch
'@tanstack/react-hotkeys': patch
'@tanstack/preact-hotkeys': patch
'@tanstack/solid-hotkeys': patch
'@tanstack/vue-hotkeys': patch
'@tanstack/svelte-hotkeys': patch
'@tanstack/angular-hotkeys': patch
'@tanstack/lit-hotkeys': patch
'@tanstack/alpine-hotkeys': patch
'@tanstack/ember-hotkeys': patch
'@tanstack/octane-hotkeys': patch
---

Rewrite the packaged TanStack Intent skills to be leaner and easier for coding agents to follow: remove markdown tables, highlight sensible defaults (`preventDefault`, `stopPropagation`, `ignoreInputs`) and when overriding them is warranted, keep adapter skills focused on framework-specific bindings and pitfalls, and add progressive references for choosing valid hotkeys and display/accessibility.
