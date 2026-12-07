---
title: Server-Side Rendering and Hydration in Lit
id: ssr
description: Render platform-accurate shortcut labels without hydration mismatches in Lit apps using @lit-labs/ssr, and understand what runs on the server.
---

TanStack Hotkeys works in server-rendered and static Lit apps using `@lit-labs/ssr` without hydration errors. Pick the setup that matches how your app renders:

| App setup | What to configure |
| --- | --- |
| Browser-only SPA (such as Vite) | Nothing needed |
| SSR rendered per request (`@lit-labs/ssr`) | Pass `detectPlatform(userAgent)` via a `platform` property into `FormatForDisplayController` ([details](#format-labels-in-server-rendered-apps)) |
| Static or prerendered pages | Render labels after the element upgrades, or accept the Linux labels ([details](#static-and-prerendered-pages)) |

Lit has no provider component, so `platform` is passed directly to each element that formats labels. Decorators and controllers require no extra server configuration (see [What runs on the server](#what-runs-on-the-server)).

## Format labels in server-rendered apps

Because a server has no `navigator`, server-rendered shortcut labels default to `'linux'` (`Ctrl+S`). With Lit SSR, hydration expects the browser's first render to match the server's HTML, so an unconfigured element keeps `Ctrl+S` on macOS until another update occurs.

To render the right platform labels from the first byte:

1. Give the element a `platform` property and pass a getter reading it to `FormatForDisplayController` (and `FormatForAriaController` if used).
2. Read the incoming `User-Agent` header on the server and set the element's `platform` attribute to `detectPlatform(userAgent)`.

```ts
import { LitElement, html } from 'lit'
import { customElement, property } from 'lit/decorators.js'
import { FormatForDisplayController } from '@tanstack/lit-hotkeys'
import type { HotkeyPlatform } from '@tanstack/lit-hotkeys'

@customElement('save-button')
class SaveButton extends LitElement {
  @property() platform?: HotkeyPlatform

  // Read for each formatted label, so it follows the property
  private formatForDisplay = new FormatForDisplayController(this, () => ({
    platform: this.platform,
  }))

  render() {
    return html`
      <button>
        Save <kbd>${this.formatForDisplay.format('Mod+S')}</kbd>
      </button>
    `
  }
}
```

On the server, render the element with the detected `platform` attribute:

```ts
import { render } from '@lit-labs/ssr'
import { html } from 'lit'
import { detectPlatform } from '@tanstack/lit-hotkeys'

const platform = detectPlatform(userAgent)
const result = render(html`<save-button platform=${platform}></save-button>`)
```

Because the `platform` attribute is serialized into the server HTML, the element reads the exact same platform when it hydrates in the browser. Pass `.platform=${this.platform}` down to any child elements that also render shortcut labels. Elements rendered only in the browser do not need `platform`, because the controller detects it automatically.

Physical-key labels do not apply a browser keyboard layout during SSR or the host's first client render, so server-rendered elements hydrate unchanged before updating with Chromium's layout map. See [Label physical keys for the user's keyboard](./formatting-display#label-physical-keys-for-the-users-keyboard).

> [!NOTE]
> **CDN caching:** Do not share HTML personalized by `User-Agent` across users in a CDN cache unless you vary or key the cache on platform. `Vary: User-Agent` works, though keying directly on `'mac'`, `'windows'`, or `'linux'` avoids splitting cache entries by browser version.

### Static and prerendered pages

Pages built at compile time have no request `User-Agent` header, so server-rendered labels default to `'linux'`. Hydration keeps those labels, so macOS users see `Ctrl+S`. To hide shortcut labels until the element upgrades instead, wait until `firstUpdated()` sets a reactive flag before rendering the formatted label:

```ts
import { LitElement, html } from 'lit'
import { customElement, property, state } from 'lit/decorators.js'
import { FormatForDisplayController } from '@tanstack/lit-hotkeys'
import type { Hotkey } from '@tanstack/lit-hotkeys'

@customElement('shortcut-label')
class ShortcutLabel extends LitElement {
  @property({ attribute: false }) hotkey!: Hotkey
  @state() private hydrated = false

  private formatForDisplay = new FormatForDisplayController(this)

  firstUpdated() {
    this.hydrated = true
  }

  render() {
    return html`
      <kbd>${this.hydrated ? this.formatForDisplay.format(this.hotkey) : '\u00A0'}</kbd>
    `
  }
}
```

Give the `<kbd>` element a `min-width` in CSS to prevent layout shift when the label appears after hydration.

## What runs on the server

During server rendering, every Lit controller registers nothing and subscribes to nothing, even with `@lit-labs/ssr`'s `connectedCallback: true` option and its global DOM shim. Read-side controllers report their initial state cleanly so server HTML matches the first client render.

Event registration and subscriptions begin automatically when the element upgrades and connects in the browser.
