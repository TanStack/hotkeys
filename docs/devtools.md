---
title: Devtools
id: devtools
description: Inspect registered hotkeys, scopes, app hotkeys, held keys, and sequence progress with the TanStack Hotkeys devtools panel.
---

TanStack Hotkeys ships a panel for [TanStack Devtools](https://tanstack.com/devtools) so you can inspect active shortcuts, scopes, and key state live while developing.

> [!NOTE]
> Devtools exports are automatic no-ops outside development mode. To embed the panel in production, see [Production builds](#production-builds).

## Features

Use the Hotkeys panel to:

- Inspect every registered chord and sequence along with its options, target, event type, conflict behavior, and status (`active`, `suspended`, `disabled`)
- See why a hotkey is suspended: another scope is exclusive, nothing has activated its scope, or `suspendCharacterKeys` is on
- Watch multi-step sequence progress live as keys are pressed
- View declared [app hotkeys](./overview#app-global-hotkeys-cheat-sheets-and-command-palettes) before their components mount, including custom user overrides
- Find app hotkeys that collide on any platform, including collisions that custom hotkeys create
- Inspect platform-specific bindings and alternate hotkeys on each registration
- Monitor held keys and lock key states (Caps Lock, Num Lock, and Scroll Lock) in real time
- Trigger hotkey callbacks directly from the panel without pressing physical keys

## Installation

Install both the TanStack Devtools host package and the Hotkeys devtools adapter for your framework.

> [!NOTE]
> Keep your TanStack Devtools host package up to date, such as `@tanstack/react-devtools` 0.10.14 or newer. Older hosts pass a theme string instead of props, which causes theme issues and TypeScript errors. Upgrade the host and the Hotkeys adapter together.

<!-- ::start:framework -->

# React

```sh
npm install @tanstack/react-devtools @tanstack/react-hotkeys-devtools
```

# Preact

```sh
npm install @tanstack/preact-devtools @tanstack/preact-hotkeys-devtools
```

# Solid

Requires Solid 2 and `@tanstack/solid-devtools` 0.9 or newer. For Solid 1 (1.9.15 or newer), install `@tanstack/solid-hotkeys-devtools@0.13`, the last release for Solid 1.

```sh
npm install @tanstack/solid-devtools @tanstack/solid-hotkeys-devtools
```

# Angular

Requires Angular 21 or newer.

```sh
npm install @tanstack/angular-devtools @tanstack/angular-hotkeys-devtools
```

# Vue

```sh
npm install @tanstack/vue-hotkeys-devtools
```

# Svelte

Requires Svelte 5.40 or newer within version 5.

```sh
npm install @tanstack/svelte-devtools @tanstack/svelte-hotkeys-devtools
```

# Lit

Lit does not currently ship a dedicated Hotkeys devtools adapter.

# Alpine

Alpine does not currently ship a dedicated Hotkeys devtools adapter.

# Ember

Ember does not currently ship a dedicated Hotkeys devtools adapter.

# Octane

Octane does not currently ship a dedicated Hotkeys devtools adapter.

# Vanilla

Install the framework-free TanStack Devtools host and the core Hotkeys devtools package:

```sh
npm install @tanstack/devtools @tanstack/hotkeys-devtools
```

<!-- ::end:framework -->

## Setup

<!-- ::start:framework -->

# React

```tsx
import { TanStackDevtools } from '@tanstack/react-devtools'
import { hotkeysDevtoolsPlugin } from '@tanstack/react-hotkeys-devtools'

const devtoolsPlugins = [hotkeysDevtoolsPlugin()]

function App() {
  return <TanStackDevtools plugins={devtoolsPlugins} />
}
```

The Hotkeys panel appears alongside any other TanStack devtools plugins you have installed.

# Preact

```tsx
import { TanStackDevtools } from '@tanstack/preact-devtools'
import { hotkeysDevtoolsPlugin } from '@tanstack/preact-hotkeys-devtools'

const devtoolsPlugins = [hotkeysDevtoolsPlugin()]

export function App() {
  return <TanStackDevtools plugins={devtoolsPlugins} />
}
```

The Hotkeys panel appears alongside any other TanStack devtools plugins you have installed.

# Solid

```tsx
import { TanStackDevtools } from '@tanstack/solid-devtools'
import { hotkeysDevtoolsPlugin } from '@tanstack/solid-hotkeys-devtools'

export function App() {
  return <TanStackDevtools plugins={[hotkeysDevtoolsPlugin()]} />
}
```

The Hotkeys panel appears alongside any other TanStack devtools plugins you have installed.

# Angular

Add the plugin through the official `provideTanStackDevtools` provider in `app.config.ts`. The provider creates the dock, so you do not need to add a component to your template.

```ts
import { isDevMode } from '@angular/core'
import { provideTanStackDevtools } from '@tanstack/angular-devtools/provider'
import { hotkeysDevtoolsPlugin } from '@tanstack/angular-hotkeys-devtools'
import type { ApplicationConfig } from '@angular/core'

export const appConfig: ApplicationConfig = {
  providers: [
    ...(isDevMode()
      ? [
          provideTanStackDevtools(() => ({
            plugins: [hotkeysDevtoolsPlugin()],
          })),
        ]
      : []),
  ],
}
```

Keep your existing application providers alongside this provider. The Hotkeys panel appears alongside any other TanStack devtools plugins you have installed.

# Vue

```vue
<script setup lang="ts">
import { HotkeysDevtoolsPanel } from '@tanstack/vue-hotkeys-devtools'
</script>

<template>
  <AppContent />
  <HotkeysDevtoolsPanel />
</template>
```

# Svelte

Add the dock once in your root component. This example uses Vite's `import.meta.env.DEV` flag to keep the dock out of production builds.

```svelte
<script lang="ts">
  import { TanStackDevtools } from '@tanstack/svelte-devtools'
  import { hotkeysDevtoolsPlugin } from '@tanstack/svelte-hotkeys-devtools'
</script>

{#if import.meta.env.DEV}
  <TanStackDevtools plugins={[hotkeysDevtoolsPlugin()]} />
{/if}
```

In SvelteKit, you can use `dev` from `$app/environment` as the condition instead. The Hotkeys panel appears alongside any other TanStack devtools plugins you have installed.

# Lit

Lit does not currently ship a dedicated Hotkeys devtools adapter.

# Alpine

Alpine does not currently ship a dedicated Hotkeys devtools adapter.

# Ember

Ember does not currently ship a dedicated Hotkeys devtools adapter.

# Octane

Octane does not currently ship a dedicated Hotkeys devtools adapter.

# Vanilla

`@tanstack/hotkeys-devtools` exports `HotkeysDevtoolsCore`, a class that mounts the panel into an element. Add it to the `TanStackDevtoolsCore` dock from `@tanstack/devtools` as a plugin, in a module of its own:

```ts
// devtools.ts
import { TanStackDevtoolsCore } from '@tanstack/devtools'
import {
  HOTKEYS_DEVTOOLS_PLUGIN_NAME,
  HotkeysDevtoolsCore,
} from '@tanstack/hotkeys-devtools'

let panel: InstanceType<typeof HotkeysDevtoolsCore> | undefined

const devtools = new TanStackDevtoolsCore({
  plugins: [
    {
      name: HOTKEYS_DEVTOOLS_PLUGIN_NAME,
      // The dock calls render again when its theme or open state changes
      render: (el, props) => {
        panel?.unmount()
        panel = new HotkeysDevtoolsCore()
        void panel.mount(el, props)
      },
      destroy: () => {
        panel?.unmount()
        panel = undefined
      },
    },
  ],
})

const host = document.createElement('div')
document.body.append(host)
devtools.mount(host)
```

Each `render` call replaces the panel with one that uses the new props. The dock calls `destroy` when the user closes the Hotkeys tab.

`HotkeysDevtoolsCore` becomes a no-op outside development mode, but the dock does not. Load the module only in development. This example uses Vite's `import.meta.env.DEV` flag to keep both out of production builds:

```ts
// main.ts
if (import.meta.env.DEV) {
  void import('./devtools')
}
```

`@tanstack/hotkeys-devtools` reads `process.env.NODE_ENV` to choose between the panel and the no-op, so load it through a bundler that replaces that value, such as Vite. The Hotkeys panel appears alongside any other TanStack devtools plugins you add to the dock.

<!-- ::end:framework -->

## Standalone panel

<!-- ::start:framework -->

# React

`HotkeysDevtoolsPanel` renders the panel directly without the TanStack Devtools dock:

```tsx
import { HotkeysDevtoolsPanel } from '@tanstack/react-hotkeys-devtools'

function DebugPanel() {
  return <HotkeysDevtoolsPanel />
}
```

Both `theme` and `devtoolsOpen` are optional. `theme` defaults to `'dark'`, and `devtoolsOpen` defaults to `true`. Pass `theme="light"` for light mode. When mounted via `hotkeysDevtoolsPlugin()`, the dock's settings take precedence.

# Preact

`HotkeysDevtoolsPanel` renders the panel directly without the TanStack Devtools dock:

```tsx
import { HotkeysDevtoolsPanel } from '@tanstack/preact-hotkeys-devtools'

export function DebugPanel() {
  return <HotkeysDevtoolsPanel />
}
```

Both props are optional: `theme` defaults to `'dark'` and `devtoolsOpen` defaults to `true`. Pass `theme="light"` to select the light theme. When using `hotkeysDevtoolsPlugin()`, the dock supplies these props and its values take precedence over the standalone defaults.

# Solid

`HotkeysDevtoolsPanel` renders the panel directly without the TanStack Devtools dock:

```tsx
import { HotkeysDevtoolsPanel } from '@tanstack/solid-hotkeys-devtools'

export function DebugPanel() {
  return <HotkeysDevtoolsPanel />
}
```

Both props are optional: `theme` defaults to `'dark'` and `devtoolsOpen` defaults to `true`. Pass `theme="light"` to select the light theme. When using `hotkeysDevtoolsPlugin()`, the dock supplies these props and its values take precedence over the standalone defaults.

# Angular

`HotkeysDevtoolsPanel` is a render factory for the official dock. To mount it in your own host element, call the factory and keep its returned cleanup function:

```ts
import { HotkeysDevtoolsPanel } from '@tanstack/angular-hotkeys-devtools'

export function mountHotkeysPanel(host: HTMLElement) {
  const render = HotkeysDevtoolsPanel()
  return render?.(() => ({ theme: 'light' }), host)
}
```

Call the returned cleanup function when the host is destroyed. The factory returns `null` outside development mode. `theme` defaults to `'dark'` and `devtoolsOpen` defaults to `true`. Values supplied by the dock take precedence over these defaults.

# Vue

The `HotkeysDevtoolsPanel` component in the setup above is the standalone panel.

# Svelte

`HotkeysDevtoolsPanel` renders the panel directly without the TanStack Devtools dock:

```svelte
<script lang="ts">
  import { HotkeysDevtoolsPanel } from '@tanstack/svelte-hotkeys-devtools'
</script>

<HotkeysDevtoolsPanel theme="light" />
```

Both props are optional: `theme` defaults to `'dark'` and `devtoolsOpen` defaults to `true`. Values supplied by the dock take precedence over these defaults.

# Lit

Lit does not currently ship a dedicated Hotkeys devtools adapter.

# Alpine

Alpine does not currently ship a dedicated Hotkeys devtools adapter.

# Ember

Ember does not currently ship a dedicated Hotkeys devtools adapter.

# Octane

Octane does not currently ship a dedicated Hotkeys devtools adapter.

# Vanilla

`HotkeysDevtoolsCore` renders the panel directly without the TanStack Devtools dock. Create an instance and mount it into an element:

```ts
import { HotkeysDevtoolsCore } from '@tanstack/hotkeys-devtools'

const panel = new HotkeysDevtoolsCore()
await panel.mount(document.querySelector<HTMLElement>('#hotkeys-devtools')!, {
  theme: 'light',
  devtoolsOpen: true,
})

// When the host element goes away
panel.unmount()
```

`mount` requires both props. `HOTKEYS_DEVTOOLS_DEFAULT_PROPS` holds the defaults the framework panels use: `theme: 'dark'` and `devtoolsOpen: true`. An instance holds one panel at a time, so call `unmount()` before you mount it again.

<!-- ::end:framework -->

## Production builds

In production builds, the framework devtools exports become no-op stubs so they won't affect bundle behavior.

<!-- ::start:framework -->

# React

To include the panel in a production build, import from the `/production` entry point:

```tsx
import { hotkeysDevtoolsPlugin } from '@tanstack/react-hotkeys-devtools/production'
```

This entry point also exports the active `HotkeysDevtoolsPanel` for standalone use.

# Preact

To include the devtools in a production build, import from the production entry point:

```tsx
import { hotkeysDevtoolsPlugin } from '@tanstack/preact-hotkeys-devtools/production'
```

This entry point also exports the active `HotkeysDevtoolsPanel` for standalone use.

# Solid

To include the devtools in a production build, import from the production entry point:

```tsx
import { hotkeysDevtoolsPlugin } from '@tanstack/solid-hotkeys-devtools/production'
```

This entry point also exports the active `HotkeysDevtoolsPanel` for standalone use.

# Angular

To include the devtools in a production build, import from the production entry point and remove the `isDevMode()` guard from the setup example:

```ts
import { hotkeysDevtoolsPlugin } from '@tanstack/angular-hotkeys-devtools/production'
```

This entry point also exports the active `HotkeysDevtoolsPanel` for standalone use.

# Vue

To include the devtools in a production build, import from the production entry point:

```ts
import { HotkeysDevtoolsPanel } from '@tanstack/vue-hotkeys-devtools/production'
```

# Svelte

To include the devtools in a production build, import from the production entry point and remove the `import.meta.env.DEV` guard from the setup example:

```ts
import { hotkeysDevtoolsPlugin } from '@tanstack/svelte-hotkeys-devtools/production'
```

This entry point also exports the active `HotkeysDevtoolsPanel` for standalone use.

# Lit

Lit does not currently ship a dedicated Hotkeys devtools adapter.

# Alpine

Alpine does not currently ship a dedicated Hotkeys devtools adapter.

# Ember

Ember does not currently ship a dedicated Hotkeys devtools adapter.

# Octane

Octane does not currently ship a dedicated Hotkeys devtools adapter.

# Vanilla

To include the panel in a production build, import from the production entry point and remove the `import.meta.env.DEV` guard from the setup example:

```ts
import { HotkeysDevtoolsCore } from '@tanstack/hotkeys-devtools/production'
```

<!-- ::end:framework -->
