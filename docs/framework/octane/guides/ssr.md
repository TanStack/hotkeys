---
title: Server-Side Rendering and Hydration in Octane
id: ssr
description: Render platform-accurate shortcut labels without hydration mismatches in TanStack Start, Astro, and custom Octane servers.
---

TanStack Hotkeys works in server-rendered and static Octane apps without throwing hydration errors. Pick the setup that matches how your app renders:

| App setup | What to configure |
| --- | --- |
| Browser-only SPA (such as Vite) | Nothing needed |
| SSR rendered per request | Pass `detectPlatform(userAgent)` to `HotkeysProvider` ([details](#format-labels-in-server-rendered-apps)) |
| Static or prerendered pages | Render labels in a client-only wrapper, or allow Linux fallback until hydration ([details](#static-and-prerendered-pages)) |

## Format labels in server-rendered apps

Because a server has no `navigator`, server-rendered shortcut labels default to `'linux'` (`Ctrl+S`). If you do not tell the provider which operating system sent the request, `useFormatForDisplay` still avoids a hydration error by rendering `'linux'` during SSR and hydration, then switching to `⌘ S` on the client. That avoids a crash, but macOS users briefly see a flash of `Ctrl+S` (and a one-time development warning logs).

To render the right platform labels from the first byte:

1. Read the incoming `User-Agent` header on the server and pass `detectPlatform(userAgent)` to `HotkeysProvider`.
2. Render shortcut labels with `useFormatForDisplay()` inside your components.

```tsx
import { HotkeysProvider, detectPlatform } from '@tanstack/octane-hotkeys'

<HotkeysProvider defaultOptions={{ platform: detectPlatform(userAgent) }}>
  <App />
</HotkeysProvider>
```

```tsx
import { useFormatForDisplay } from '@tanstack/octane-hotkeys'

function Toolbar() @{
  const formatForDisplay = useFormatForDisplay()

  <ul>
    @for (const command of commands; key command.id) {
      <li>
        {command.name} <kbd>{formatForDisplay(command.hotkey)}</kbd>
      </li>
    }
  </ul>
}
```

Calling `detectPlatform()` with no arguments in the browser reads `navigator` automatically. The provider's `platform` also sets the default for `useHotkey`, `useHotkeyRecorder`, and app hotkey conflict checks.

> [!NOTE]
> **CDN caching:** Do not share HTML personalized by `User-Agent` across users in a CDN cache unless you vary or key the cache on platform. `Vary: User-Agent` works, though keying directly on `'mac'`, `'windows'`, or `'linux'` avoids splitting cache entries by browser version.

### TanStack Start

`@octanejs/tanstack-start` runs TanStack Start with Octane. `createIsomorphicFn` reads the request header on the server and `navigator` in the browser, so no route loader is needed:

```tsx
// src/routes/__root.tsrx
import { Outlet } from '@octanejs/tanstack-router'
import { createIsomorphicFn } from '@octanejs/tanstack-start'
import { getRequestHeader } from '@octanejs/tanstack-start/server'
import { HotkeysProvider, detectPlatform } from '@tanstack/octane-hotkeys'

const getPlatform = createIsomorphicFn()
  .server(() => detectPlatform(getRequestHeader('user-agent')))
  .client(() => detectPlatform())

function RootLayout() @{
  <HotkeysProvider defaultOptions={{ platform: getPlatform() }}>
    <Outlet />
  </HotkeysProvider>
}
```

Pass `RootLayout` as the `component` of the root route.

### Astro

With `@octanejs/astro`, each Octane island is its own Octane app, so render `HotkeysProvider` inside the island and pass `platform` from an on-demand page (`prerender = false` or `output: 'server'`):

```astro
---
// src/pages/index.astro
import { detectPlatform } from '@tanstack/octane-hotkeys'
import { Shortcuts } from '../components/Shortcuts.tsrx'

export const prerender = false
const platform = detectPlatform(Astro.request.headers.get('user-agent'))
---

<Shortcuts client:load platform={platform} />
```

```tsx
// src/components/Shortcuts.tsrx
import { HotkeysProvider } from '@tanstack/octane-hotkeys'
import type { HotkeyPlatform } from '@tanstack/octane-hotkeys'

export function Shortcuts({ platform }: { platform: HotkeyPlatform }) @{
  <HotkeysProvider defaultOptions={{ platform }}>
    <CheatSheet />
  </HotkeysProvider>
}
```

See the [Astro example](../examples/useFormatForDisplay-astro).

### Your own server

Render the app with `renderToString` from `octane/server`, and pass `platform` as a prop. In the browser, `detectPlatform()` returns the same platform so `hydrateRoot` receives matching props:

```tsx
// src/App.tsrx
import { HotkeysProvider } from '@tanstack/octane-hotkeys'
import type { HotkeyPlatform } from '@tanstack/octane-hotkeys'

export function App({ platform }: { platform: HotkeyPlatform }) @{
  <HotkeysProvider defaultOptions={{ platform }}>
    <Toolbar />
  </HotkeysProvider>
}
```

```ts
// src/entry-server.ts
import { renderToString } from 'octane/server'
import { detectPlatform } from '@tanstack/octane-hotkeys'
import { App } from './App.tsrx'

export function render(request: Request) {
  const platform = detectPlatform(request.headers.get('user-agent'))
  return renderToString(App, { platform }) // { html, css }
}
```

```ts
// src/entry-client.ts
import { hydrateRoot } from 'octane'
import { detectPlatform } from '@tanstack/octane-hotkeys'
import { App } from './App.tsrx'

hydrateRoot(document.getElementById('app')!, App, { platform: detectPlatform() })
```

Put `css` in the page's `<head>` and `html` in the element that gets hydrated. `render` takes a Fetch API `Request`; in Express, pass `req.headers['user-agent']` to `detectPlatform` instead. Octane's [server-side rendering guide](https://github.com/octanejs/octane/blob/main/docs/ssr.md) covers compiling the server build and streaming.

See the [server rendering example](../examples/useFormatForDisplay-server).

### Static and prerendered pages

Pages built at compile time (prerendered TanStack Start routes, default static Astro pages, and pages rendered with `prerender` from `octane/static`) have no request headers. By default, `useFormatForDisplay` renders `'linux'` labels until hydration and then updates in the browser.

If you prefer to hide labels until hydration instead of flashing `Ctrl+S` on macOS, render the label component only after hydration:

```tsx
import { useSyncExternalStore } from 'octane'
import { useFormatForDisplay } from '@tanstack/octane-hotkeys'
import type { Hotkey } from '@tanstack/octane-hotkeys'

const subscribe = () => () => {}

// Call useFormatForDisplay inside the child so it does not run during SSR
function ShortcutLabel({ hotkey }: { hotkey: Hotkey }) @{
  const formatForDisplay = useFormatForDisplay()
  <kbd>{formatForDisplay(hotkey)}</kbd>
}

function SaveShortcut() @{
  const hydrated = useSyncExternalStore(subscribe, () => true, () => false)

  @if (hydrated) {
    <ShortcutLabel hotkey="Mod+S" />
  } @else {
    <kbd>{'\u00A0'}</kbd>
  }
}
```

Make sure `useFormatForDisplay()` runs *inside* the child component rather than in the parent. Built-in helpers like `<ClientOnly>` from `@octanejs/tanstack-router` and `client:only="octane"` on an Astro island work the same way. Give the fallback a fixed-width placeholder to avoid layout shift.
