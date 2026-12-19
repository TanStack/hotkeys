---
title: Server-Side Rendering and Hydration
id: ssr
description: Render platform-accurate shortcut labels in HTML built on a server with TanStack Hotkeys, and understand what runs on the server.
---

TanStack Hotkeys formats labels anywhere JavaScript runs, including a Node server that builds HTML with template strings or a templating library. Pick the setup that matches how your page renders:

| App setup | What to configure |
| --- | --- |
| Browser only (such as Vite or a CDN script) | Nothing needed |
| HTML rendered per request on a server | Pass `detectPlatform(userAgent)` as `platform` to `formatForDisplay` ([details](#format-labels-in-server-rendered-apps)) |
| Static or prerendered pages | Render labels in the browser, or accept the Linux labels ([details](#static-and-prerendered-pages)) |

## Format labels in server-rendered apps

On a server, `formatForDisplay` and `formatForAria` use `'linux'` (`Ctrl+S`) unless you pass `platform`, because the server cannot tell which platform the user is on. In development, they log a warning once when this happens. A macOS user then sees `Ctrl+S` in the server HTML, or sees it change to `⌘ S` when your browser script formats the label again.

To render the right platform labels from the first byte, read the request's `User-Agent` header and pass `detectPlatform(userAgent)` as `platform`:

```ts
import { detectPlatform, formatForDisplay } from '@tanstack/hotkeys'

function renderSaveButton(request: Request): string {
  const platform = detectPlatform(request.headers.get('user-agent'))
  const label = formatForDisplay('Mod+S', { platform })
  return `<button id="save">Save <kbd>${label}</kbd></button>`
}
```

`detectPlatform` returns `'mac'`, `'windows'`, or `'linux'`. With a missing header (`null`), it falls back to `navigator`, and on a server it returns `'linux'`. In the browser, `formatForDisplay` detects the same platform from `navigator`, so a label your script writes again matches the server HTML.

`formatForDisplay` returns plain text, and a `keyLabels` value can contain any character. Escape labels before you put them in HTML, the same as any other text.

Physical-key labels use the US layout on the server, because the browser's keyboard layout is not available there. To label them for the user's keyboard, format them again in the browser after the layout loads. See [Label physical keys for the user's keyboard](./formatting-display#label-physical-keys-for-the-users-keyboard).

> [!NOTE]
> **CDN caching:** Do not share HTML personalized by `User-Agent` across users in a CDN cache unless you vary or key the cache on platform. `Vary: User-Agent` works, though keying directly on `'mac'`, `'windows'`, or `'linux'` avoids splitting cache entries by browser version.

### Static and prerendered pages

Pages built at compile time have no request `User-Agent` header, so their labels default to `'linux'` and macOS users see `Ctrl+S`. To show the right label, leave the `<kbd>` empty in the HTML and fill it in from your browser script:

```html
<button id="save">Save <kbd data-hotkey="Mod+S"></kbd></button>
```

```ts
import { formatForDisplay } from '@tanstack/hotkeys'
import type { DisplayHotkey } from '@tanstack/hotkeys'

for (const keycap of document.querySelectorAll<HTMLElement>(
  'kbd[data-hotkey]',
)) {
  keycap.textContent = formatForDisplay(keycap.dataset.hotkey as DisplayHotkey)
}
```

Give the `<kbd>` element a `min-width` in CSS to prevent layout shift when the label appears.

## What runs on the server

On a server, `getHotkeyManager().register` registers nothing when you pass no `target`, because there is no `document` to listen on. It returns an inactive handle, so calling `unregister()` on it is safe. `getKeyStateTracker()` and `loadKeyboardLayout()` add no listeners without a `window`, and `getKeyboardLayoutStore()` stays `null`.

Formatting and parsing functions such as `formatForDisplay`, `formatForAria`, `parseHotkey`, and `detectPlatform` work the same on the server and in the browser. Register hotkeys from the script that runs in the browser.
