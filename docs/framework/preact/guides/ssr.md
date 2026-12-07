---
title: Server-Side Rendering and Hydration in Preact
id: ssr
description: Render platform-accurate shortcut labels without hydration mismatches in Fresh, Astro, and Vite server rendering.
---

TanStack Hotkeys works in server-rendered and static Preact apps without throwing hydration errors. Pick the setup that matches how your app renders:

| App setup | What to configure |
| --- | --- |
| Browser-only SPA (such as Vite) | Nothing needed |
| SSR rendered per request | Pass `detectPlatform(userAgent)` to `HotkeysProvider` ([details](#format-labels-in-server-rendered-apps)) |
| Static or prerendered pages | Render labels in a client-only wrapper ([details](#static-and-prerendered-pages)) |

## Format labels in server-rendered apps

Because a server has no `navigator`, server-rendered shortcut labels default to `'linux'` (`Ctrl+S`). If you do not tell the provider which operating system sent the request, Preact replaces the text node with `⌘ S` during hydration, so macOS users see a flash of `Ctrl+S`. Preact's `hydrate()` does not update existing attributes such as `title`, so those stay stuck on `Ctrl+S`. In development, the server also logs a one-time warning.

To render the right platform labels from the first byte:

1. Read the incoming `User-Agent` header on the server and pass `detectPlatform(userAgent)` to `HotkeysProvider`.
2. Render shortcut labels with `useFormatForDisplay()` inside your components.

```tsx
import { HotkeysProvider, detectPlatform } from '@tanstack/preact-hotkeys'

<HotkeysProvider defaultOptions={{ platform: detectPlatform(userAgent) }}>
  <App />
</HotkeysProvider>
```

```tsx
import { useFormatForDisplay } from '@tanstack/preact-hotkeys'

function Toolbar() {
  const formatForDisplay = useFormatForDisplay()

  return (
    <ul>
      {commands.map((command) => (
        <li key={command.id}>
          {command.name} <kbd>{formatForDisplay(command.hotkey)}</kbd>
        </li>
      ))}
    </ul>
  )
}
```

Calling `detectPlatform()` with no arguments in the browser reads `navigator` automatically. The provider's `platform` also sets the default for `useHotkey`, `useHotkeyRecorder`, and app hotkey conflict checks.

> [!NOTE]
> **CDN caching:** Do not share HTML personalized by `User-Agent` across users in a CDN cache unless you vary or key the cache on platform. `Vary: User-Agent` works, though keying directly on `'mac'`, `'windows'`, or `'linux'` avoids splitting cache entries by browser version.

### Fresh

Each island hydrates as its own Preact root, so render `HotkeysProvider` inside the island and pass `platform` from the route component (which receives the request as `req`):

```tsx
// routes/index.tsx
import { detectPlatform } from '@tanstack/preact-hotkeys'
import { define } from '../utils.ts'
import Shortcuts from '../islands/Shortcuts.tsx'

export default define.page(({ req }) => {
  const platform = detectPlatform(req.headers.get('user-agent'))

  return <Shortcuts platform={platform} />
})
```

```tsx
// islands/Shortcuts.tsx
import { HotkeysProvider } from '@tanstack/preact-hotkeys'
import type { HotkeyPlatform } from '@tanstack/preact-hotkeys'

export default function Shortcuts({ platform }: { platform: HotkeyPlatform }) {
  return (
    <HotkeysProvider defaultOptions={{ platform }}>
      <CheatSheet />
    </HotkeysProvider>
  )
}
```

Fresh serializes island props, so the resolved platform reaches the browser with the page.

### Astro

Each Preact island is a separate Preact root, so render `HotkeysProvider` inside the island and pass `platform` from an on-demand page (`prerender = false` or `output: 'server'`):

```astro
---
// src/pages/index.astro
import { detectPlatform } from '@tanstack/preact-hotkeys'
import Shortcuts from '../components/Shortcuts'

export const prerender = false
const platform = detectPlatform(Astro.request.headers.get('user-agent'))
---

<Shortcuts client:load platform={platform} />
```

```tsx
// src/components/Shortcuts.tsx
import { HotkeysProvider } from '@tanstack/preact-hotkeys'
import type { HotkeyPlatform } from '@tanstack/preact-hotkeys'

export default function Shortcuts({ platform }: { platform: HotkeyPlatform }) {
  return (
    <HotkeysProvider defaultOptions={{ platform }}>
      <CheatSheet />
    </HotkeysProvider>
  )
}
```

See the [Astro example](../examples/useFormatForDisplay-astro).

### Vite server rendering

Render the app with `preact-render-to-string` on the server and pass `platform` as a prop. In the browser, `detectPlatform()` returns the matching platform for `hydrate()`:

```tsx
// src/App.tsx
import { HotkeysProvider } from '@tanstack/preact-hotkeys'
import type { HotkeyPlatform } from '@tanstack/preact-hotkeys'

export function App({ platform }: { platform: HotkeyPlatform }) {
  return (
    <HotkeysProvider defaultOptions={{ platform }}>
      <Toolbar />
    </HotkeysProvider>
  )
}
```

```tsx
// src/entry-server.tsx
import { renderToString } from 'preact-render-to-string'
import { detectPlatform } from '@tanstack/preact-hotkeys'
import { App } from './App'

export function render(userAgent: string | null | undefined) {
  return renderToString(<App platform={detectPlatform(userAgent)} />)
}
```

```tsx
// src/entry-client.tsx
import { hydrate } from 'preact'
import { detectPlatform } from '@tanstack/preact-hotkeys'
import { App } from './App'

hydrate(<App platform={detectPlatform()} />, document.getElementById('app')!)
```

Pass the request's `User-Agent` header into `render`: `request.headers.get('user-agent')` for a Fetch API `Request`, or `req.headers['user-agent']` in Express.

See the [Vite SSR example](../examples/useFormatForDisplay-vite-ssr).

### Static and prerendered pages

Pages built at compile time (Astro's default static output or pages prerendered with `preact-render-to-string`) have no request headers.

To avoid rendering `'linux'` labels on macOS and Windows (or leaving attribute labels stale during hydration), wrap the label component in a client-only boundary:

```tsx
import { useEffect, useState } from 'preact/hooks'
import type { ComponentChildren } from 'preact'
import { useFormatForDisplay } from '@tanstack/preact-hotkeys'
import type { Hotkey } from '@tanstack/preact-hotkeys'

function ClientOnly({
  children,
  fallback = null,
}: {
  children: ComponentChildren
  fallback?: ComponentChildren
}) {
  const [hydrated, setHydrated] = useState(false)
  useEffect(() => setHydrated(true), [])
  return <>{hydrated ? children : fallback}</>
}

// Call useFormatForDisplay inside the child so it does not run during SSR
function ShortcutLabel({ hotkey }: { hotkey: Hotkey }) {
  const formatForDisplay = useFormatForDisplay()
  return <kbd>{formatForDisplay(hotkey)}</kbd>
}

<ClientOnly fallback={<kbd>&nbsp;</kbd>}>
  <ShortcutLabel hotkey="Mod+S" />
</ClientOnly>
```

Make sure `useFormatForDisplay()` runs *inside* the child component rather than in the parent. On an Astro island, `client:only="preact"` does the same for the whole island. Fresh's `IS_BROWSER` is already `true` while an island hydrates, so use the `useEffect` check above for labels instead. Give the `fallback` a fixed-width placeholder to avoid layout shift.
