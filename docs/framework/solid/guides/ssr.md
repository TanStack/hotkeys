---
title: Server-Side Rendering and Hydration in Solid
id: ssr
description: Render platform-accurate shortcut labels without hydration mismatches in TanStack Start, SolidStart, and Astro.
---

TanStack Hotkeys works in server-rendered and static Solid apps without throwing hydration errors. Pick the setup that matches how your app renders:

| App setup | What to configure |
| --- | --- |
| Browser-only SPA (such as Vite) | Nothing needed |
| SSR rendered per request | Pass `detectPlatform(userAgent)` to `HotkeysProvider` ([details](#format-labels-in-server-rendered-apps)) |
| Static or prerendered pages | Render labels in a client-only wrapper ([details](#static-and-prerendered-pages)) |

## Format labels in server-rendered apps

Because a server has no `navigator`, server-rendered shortcut labels default to `'linux'` (`Ctrl+S`). Solid keeps the server's text during hydration, so without telling the provider which operating system sent the request, macOS users keep `'linux'` labels after hydration (and a one-time development warning logs).

To render the right platform labels from the first byte:

1. Read the incoming `User-Agent` header on the server and pass `detectPlatform(userAgent)` to `HotkeysProvider`.
2. Render shortcut labels with `createFormatForDisplay()` inside your components.

```tsx
import { HotkeysProvider, detectPlatform } from '@tanstack/solid-hotkeys'

<HotkeysProvider defaultOptions={{ platform: detectPlatform(userAgent) }}>
  <App />
</HotkeysProvider>
```

```tsx
import { For } from 'solid-js'
import { createFormatForDisplay } from '@tanstack/solid-hotkeys'

function Toolbar() {
  const formatForDisplay = createFormatForDisplay()

  return (
    <ul>
      <For each={commands}>
        {(command) => (
          <li>
            {command.name} <kbd>{formatForDisplay(command.hotkey)}</kbd>
          </li>
        )}
      </For>
    </ul>
  )
}
```

Calling `detectPlatform()` with no arguments in the browser reads `navigator` automatically. The provider's `platform` also sets the default for `createHotkey`, `createHotkeyRecorder`, and app hotkey conflict checks.

> [!NOTE]
> **CDN caching:** Do not share HTML personalized by `User-Agent` across users in a CDN cache unless you vary or key the cache on platform. `Vary: User-Agent` works, though keying directly on `'mac'`, `'windows'`, or `'linux'` avoids splitting cache entries by browser version.

### TanStack Start

`createIsomorphicFn` reads the request header on the server and `navigator` in the browser, so no route loader is needed:

```tsx
// src/routes/__root.tsx
import { Outlet } from '@tanstack/solid-router'
import { createIsomorphicFn } from '@tanstack/solid-start'
import { getRequestHeader } from '@tanstack/solid-start/server'
import { HotkeysProvider, detectPlatform } from '@tanstack/solid-hotkeys'

const getPlatform = createIsomorphicFn()
  .server(() => detectPlatform(getRequestHeader('user-agent')))
  .client(() => detectPlatform())

function RootComponent() {
  return (
    <HotkeysProvider defaultOptions={{ platform: getPlatform() }}>
      <Outlet />
    </HotkeysProvider>
  )
}
```

See the [TanStack Start example](../examples/createFormatForDisplay-tanstack-start).

### SolidStart

> [!NOTE]
> SolidStart and Astro's Solid integration do not support Solid 2 yet. This section and its example use Solid 1 with `@tanstack/solid-hotkeys` 0.25, the last release for Solid 1.

`getRequestEvent()` from `solid-js/web` returns the current request on the server and `undefined` in the browser, so the same code works on both sides:

```tsx
// src/app.tsx
import { Suspense } from 'solid-js'
import { getRequestEvent } from 'solid-js/web'
import { Router } from '@solidjs/router'
import { FileRoutes } from '@solidjs/start/router'
import { HotkeysProvider, detectPlatform } from '@tanstack/solid-hotkeys'

export default function App() {
  const userAgent = getRequestEvent()?.request.headers.get('user-agent')

  return (
    <HotkeysProvider defaultOptions={{ platform: detectPlatform(userAgent) }}>
      <Router root={(props) => <Suspense>{props.children}</Suspense>}>
        <FileRoutes />
      </Router>
    </HotkeysProvider>
  )
}
```

See the [SolidStart example](../examples/createFormatForDisplay-solid-start).

### Astro

> [!NOTE]
> SolidStart and Astro's Solid integration do not support Solid 2 yet. This section and its example use Solid 1 with `@tanstack/solid-hotkeys` 0.25, the last release for Solid 1.

Each Solid island is a separate Solid root, so render `HotkeysProvider` inside the island and pass `platform` from an on-demand page (`prerender = false` or `output: 'server'`):

```astro
---
// src/pages/index.astro
import { detectPlatform } from '@tanstack/solid-hotkeys'
import Shortcuts from '../components/Shortcuts'

export const prerender = false
const platform = detectPlatform(Astro.request.headers.get('user-agent'))
---

<Shortcuts client:load platform={platform} />
```

```tsx
// src/components/Shortcuts.tsx
import { HotkeysProvider } from '@tanstack/solid-hotkeys'
import type { HotkeyPlatform } from '@tanstack/solid-hotkeys'

export default function Shortcuts(props: { platform: HotkeyPlatform }) {
  return (
    <HotkeysProvider defaultOptions={{ platform: props.platform }}>
      <CheatSheet />
    </HotkeysProvider>
  )
}
```

See the [Astro example](../examples/createFormatForDisplay-astro).

### Static and prerendered pages

Pages built at compile time (prerendered TanStack Start or SolidStart routes, and default static Astro pages) have no request headers. Without a wrapper, Solid keeps the `'linux'` labels rendered during the build.

Wrap platform-specific labels in a client-only boundary so they mount in the browser with the user's real platform:

```tsx
import { Show, createSignal, onSettled } from 'solid-js'
import { createFormatForDisplay } from '@tanstack/solid-hotkeys'
import type { JSX } from '@solidjs/web'
import type { Hotkey } from '@tanstack/solid-hotkeys'

function ClientOnly(props: { children: JSX.Element; fallback?: JSX.Element }) {
  const [mounted, setMounted] = createSignal(false)
  onSettled(() => {
    setMounted(true)
  })
  return (
    <Show when={mounted()} fallback={props.fallback}>
      {props.children}
    </Show>
  )
}

// Call createFormatForDisplay inside the child so it does not run during SSR
function ShortcutLabel(props: { hotkey: Hotkey }) {
  const formatForDisplay = createFormatForDisplay()
  return <kbd>{formatForDisplay(props.hotkey)}</kbd>
}

<ClientOnly fallback={<kbd>&nbsp;</kbd>}>
  <ShortcutLabel hotkey="Mod+S" />
</ClientOnly>
```

Make sure `createFormatForDisplay()` runs *inside* the child component rather than in the parent. `onSettled` runs only in the browser after hydration; on Solid 1 (`@tanstack/solid-hotkeys@0.25`, used with SolidStart and Astro), import `onMount` and `type { JSX }` from `'solid-js'` instead. Built-in helpers like TanStack Router's `<ClientOnly>`, SolidStart's `clientOnly()`, and Astro's `client:only="solid-js"` work the same way. Give the `fallback` a fixed-width placeholder to avoid layout shift, and avoid `<NoHydration>` or `isServer` checks (which either keep the server's label or break hydration).
