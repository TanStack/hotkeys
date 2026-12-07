---
title: Server-Side Rendering and Hydration in Vue
id: ssr
description: Render platform-accurate shortcut labels without hydration mismatches in Nuxt, Vite SSR, VitePress, and Astro, and handle prerendered pages.
---

TanStack Hotkeys works in server-rendered and static Vue apps without hydration mismatches. Pick the setup that matches how your app renders:

| App setup | What to configure |
| --- | --- |
| Browser-only SPA (such as Vite) | Nothing needed |
| SSR rendered per request | Pass `detectPlatform(userAgent)` to `HotkeysProvider` ([details](#format-labels-in-server-rendered-apps)) |
| Static or prerendered pages | Render labels in a client-only wrapper ([details](#static-and-prerendered-pages)) |

## Format labels in server-rendered apps

Because a server has no `navigator`, server-rendered shortcut labels default to `'linux'` (`Ctrl+S`). In Vue, omitting `platform` during SSR makes `useFormatForDisplay()` render `'linux'` on the server and the browser's platform during hydration. Vue replaces the label text and logs a hydration mismatch, as a warning in development and an error in production. Attributes such as `title` keep the server's value.

To render the right platform labels from the first byte:

1. Read the incoming `User-Agent` header on the server and pass `detectPlatform(userAgent)` to `HotkeysProvider`.
2. Render shortcut labels with `useFormatForDisplay()` inside your components.

```vue
<!-- App.vue -->
<script setup lang="ts">
import { HotkeysProvider, detectPlatform } from '@tanstack/vue-hotkeys'

const platform = detectPlatform(userAgent)
</script>

<template>
  <HotkeysProvider :default-options="{ platform }">
    <AppContent />
  </HotkeysProvider>
</template>
```

```vue
<!-- Toolbar.vue -->
<script setup lang="ts">
import { useFormatForDisplay } from '@tanstack/vue-hotkeys'

const formatForDisplay = useFormatForDisplay()
</script>

<template>
  <ul>
    <li v-for="command in commands" :key="command.id">
      {{ command.name }} <kbd>{{ formatForDisplay(command.hotkey) }}</kbd>
    </li>
  </ul>
</template>
```

Calling `detectPlatform()` with no arguments in the browser reads `navigator` automatically. The provider's `platform` also sets the default for `useHotkey`, `useHotkeyRecorder`, and app hotkey conflict checks.

> [!NOTE]
> **CDN caching:** Do not share HTML personalized by `User-Agent` across users in a CDN cache unless you vary or key the cache on platform. `Vary: User-Agent` works, though keying directly on `'mac'`, `'windows'`, or `'linux'` avoids splitting cache entries by browser version.

### Nuxt

`useRequestHeader` returns the request header on the server and `undefined` in the browser, where `detectPlatform(undefined)` reads `navigator` automatically:

```vue
<!-- app.vue -->
<script setup lang="ts">
import { HotkeysProvider, detectPlatform } from '@tanstack/vue-hotkeys'

// useRequestHeader is auto-imported by Nuxt
const platform = detectPlatform(useRequestHeader('user-agent'))
</script>

<template>
  <HotkeysProvider :default-options="{ platform }">
    <NuxtPage />
  </HotkeysProvider>
</template>
```

If your app uses layouts, wrap `<NuxtLayout>` instead of `<NuxtPage />`. For prerendered routes, see [Static and prerendered pages](#static-and-prerendered-pages).

See the [Nuxt example](../examples/useFormatForDisplay-nuxt).

### Vite SSR

Pass `platform` into `createSSRApp`, detecting it from the request on the server and from `navigator` in the browser:

```ts
// src/main.ts
import { createSSRApp } from 'vue'
import type { HotkeyPlatform } from '@tanstack/vue-hotkeys'
import App from './App.vue'

export function createApp(platform: HotkeyPlatform) {
  return createSSRApp(App, { platform })
}
```

```ts
// src/entry-server.ts
import { renderToString } from 'vue/server-renderer'
import { detectPlatform } from '@tanstack/vue-hotkeys'
import { createApp } from './main'

// Pass req.headers['user-agent']
export function render(userAgent: string | undefined) {
  return renderToString(createApp(detectPlatform(userAgent)))
}
```

```ts
// src/entry-client.ts
import { detectPlatform } from '@tanstack/vue-hotkeys'
import { createApp } from './main'

createApp(detectPlatform()).mount('#app')
```

```vue
<!-- src/App.vue -->
<script setup lang="ts">
import { HotkeysProvider } from '@tanstack/vue-hotkeys'
import type { HotkeyPlatform } from '@tanstack/vue-hotkeys'

defineProps<{ platform: HotkeyPlatform }>()
</script>

<template>
  <HotkeysProvider :default-options="{ platform }">
    <AppContent />
  </HotkeysProvider>
</template>
```

See the [Vite SSR example](../examples/useFormatForDisplay-vite-ssr).

### Astro

Each Vue island is a separate Vue root, so render `HotkeysProvider` inside the island and pass `platform` from an on-demand page (`prerender = false` or `output: 'server'`):

```astro
---
// src/pages/index.astro
import { detectPlatform } from '@tanstack/vue-hotkeys'
import Shortcuts from '../components/Shortcuts.vue'

export const prerender = false
const platform = detectPlatform(Astro.request.headers.get('user-agent'))
---

<Shortcuts client:load platform={platform} />
```

```vue
<!-- src/components/Shortcuts.vue -->
<script setup lang="ts">
import { HotkeysProvider } from '@tanstack/vue-hotkeys'
import type { HotkeyPlatform } from '@tanstack/vue-hotkeys'
import CheatSheet from './CheatSheet.vue'

defineProps<{ platform: HotkeyPlatform }>()
</script>

<template>
  <HotkeysProvider :default-options="{ platform }">
    <CheatSheet />
  </HotkeysProvider>
</template>
```

See the [Astro example](../examples/useFormatForDisplay-astro).

### Static and prerendered pages

Pages built at compile time (`nuxt generate`, Nuxt routes with `prerender: true`, VitePress sites, and default static Astro pages) have no request headers. Render shortcut labels only after mount so macOS and Windows users do not get `'linux'` HTML and a hydration mismatch:

```vue
<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useFormatForDisplay } from '@tanstack/vue-hotkeys'

const formatForDisplay = useFormatForDisplay()
const mounted = ref(false)
onMounted(() => {
  mounted.value = true
})
</script>

<template>
  <kbd v-if="mounted">{{ formatForDisplay('Mod+S') }}</kbd>
  <kbd v-else>&nbsp;</kbd>
</template>
```

Built-in wrappers such as `<ClientOnly>` (Nuxt and VitePress) and `client:only="vue"` (Astro) do the same thing. Nuxt's `<ClientOnly>` renders its `#fallback` slot on the server. Give the placeholder a fixed width to avoid layout shift:

```vue
<!-- Nuxt -->
<ClientOnly>
  <kbd>{{ formatForDisplay('Mod+S') }}</kbd>
  <template #fallback>
    <kbd>&nbsp;</kbd>
  </template>
</ClientOnly>
```

VitePress's `<ClientOnly>` renders nothing on the server, and the label appears once the page hydrates. You can also register a global `<Shortcut>` component wrapping `<ClientOnly>` so Markdown pages can render platform-accurate labels directly. See the [VitePress example](../examples/useFormatForDisplay-vitepress).

> [!NOTE]
> In development builds, formatting a label on the server without a provider `platform` logs a one-time warning naming the missing setting. This warning is stripped from production builds.
