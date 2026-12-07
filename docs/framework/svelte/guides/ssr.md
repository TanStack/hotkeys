---
title: Server-Side Rendering and Hydration in Svelte
id: ssr
description: Render platform-accurate shortcut labels without hydration mismatches in SvelteKit and Astro, and handle static or prerendered pages.
---

TanStack Hotkeys works in server-rendered and static Svelte apps without throwing hydration errors. Pick the setup that matches how your app renders:

| App setup | What to configure |
| --- | --- |
| Browser-only SPA (such as Vite) | Nothing needed |
| SSR rendered per request | Pass `detectPlatform(userAgent)` to `HotkeysProvider` ([details](#format-labels-in-server-rendered-apps)) |
| Static or prerendered pages | Render labels after mount, or allow Linux fallback until hydration ([details](#static-and-prerendered-pages)) |

## Format labels in server-rendered apps

Because a server has no `navigator`, server-rendered shortcut labels default to `'linux'` (`Ctrl+S`). If you do not tell the provider which operating system sent the request, Svelte still avoids a hydration crash by replacing the text on hydration, but macOS users briefly see a flash of `Ctrl+S` (and a one-time development warning logs).

To render the right platform labels from the first byte:

1. Read the incoming `User-Agent` header on the server and pass `detectPlatform(userAgent)` to `HotkeysProvider`.
2. Render shortcut labels with `getFormatForDisplay()` inside your components.

```svelte
<script lang="ts">
  import { HotkeysProvider, detectPlatform } from '@tanstack/svelte-hotkeys'
  import Editor from './Editor.svelte'
</script>

<HotkeysProvider defaultOptions={{ platform: detectPlatform(userAgent) }}>
  <Editor />
</HotkeysProvider>
```

```svelte
<script lang="ts">
  import { getFormatForDisplay } from '@tanstack/svelte-hotkeys'

  // Call during component initialization, like getContext
  const formatForDisplay = getFormatForDisplay()
</script>

<ul>
  {#each commands as command (command.id)}
    <li>
      {command.name} <kbd>{formatForDisplay(command.hotkey)}</kbd>
    </li>
  {/each}
</ul>
```

Calling `detectPlatform()` with no arguments in the browser reads `navigator` automatically. The provider's `platform` also sets the default for `createHotkey`, `createHotkeyRecorder`, and app hotkey conflict checks, and nested providers or `setHotkeysContext` calls inherit it.

> [!NOTE]
> **CDN caching:** Do not share HTML personalized by `User-Agent` across users in a CDN cache unless you vary or key the cache on platform. `Vary: User-Agent` works, though keying directly on `'mac'`, `'windows'`, or `'linux'` avoids splitting cache entries by browser version.

### SvelteKit

Detect the platform in the root layout's server `load` function and pass `data.platform` into `HotkeysProvider` in `+layout.svelte`:

```ts
// src/routes/+layout.server.ts
import { detectPlatform } from '@tanstack/svelte-hotkeys'
import type { LayoutServerLoad } from './$types'

export const load: LayoutServerLoad = ({ request }) => {
  const userAgent = request.headers.get('user-agent')
  // Prerendered pages have no request header, so leave undefined for browser detection
  return { platform: userAgent ? detectPlatform(userAgent) : undefined }
}
```

```svelte
<!-- src/routes/+layout.svelte -->
<script lang="ts">
  import { HotkeysProvider } from '@tanstack/svelte-hotkeys'
  import type { LayoutProps } from './$types'

  let { data, children }: LayoutProps = $props()
</script>

<HotkeysProvider defaultOptions={{ platform: data.platform }}>
  {@render children()}
</HotkeysProvider>
```

Do not call `detectPlatform()` without a user agent on the server for prerendered routes: it returns `'linux'`, which would then override browser detection on the client for both labels and `Mod`.

See the [SvelteKit example](../examples/getFormatForDisplay-sveltekit).

### Astro

Each Svelte island is mounted independently and Svelte context does not cross islands, so render `HotkeysProvider` inside the island and pass `platform` from an on-demand page (`prerender = false` or `output: 'server'`):

```astro
---
// src/pages/index.astro
import { detectPlatform } from '@tanstack/svelte-hotkeys'
import Shortcuts from '../components/Shortcuts.svelte'

export const prerender = false
const platform = detectPlatform(Astro.request.headers.get('user-agent'))
---

<Shortcuts client:load platform={platform} />
```

```svelte
<!-- src/components/Shortcuts.svelte -->
<script lang="ts">
  import { HotkeysProvider } from '@tanstack/svelte-hotkeys'
  import type { HotkeyPlatform } from '@tanstack/svelte-hotkeys'
  import CheatSheet from './CheatSheet.svelte'

  let { platform }: { platform: HotkeyPlatform } = $props()
</script>

<HotkeysProvider defaultOptions={{ platform }}>
  <CheatSheet />
</HotkeysProvider>
```

See the [Astro example](../examples/getFormatForDisplay-astro).

### Static and prerendered pages

Pages built at compile time (SvelteKit routes with `export const prerender = true`, sites built with `adapter-static`, and default static Astro pages) have no request headers. By default, `getFormatForDisplay` renders `'linux'` labels until hydration and then updates in the browser.

If you prefer to hide labels until hydration instead of flashing `Ctrl+S` on macOS, wait for `onMount` before rendering the label:

```svelte
<script lang="ts">
  import { onMount } from 'svelte'
  import { getFormatForDisplay } from '@tanstack/svelte-hotkeys'

  const formatForDisplay = getFormatForDisplay()
  let mounted = $state(false)

  onMount(() => {
    mounted = true
  })
</script>

{#if mounted}
  <kbd>{formatForDisplay('Mod+S')}</kbd>
{:else}
  <kbd>&nbsp;</kbd>
{/if}
```

Framework options do the same for an entire route or island: `export const ssr = false` in a SvelteKit page or layout, or `client:only="svelte"` on an Astro island. Give the fallback a fixed-width placeholder to avoid layout shift.
