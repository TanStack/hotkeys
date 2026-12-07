---
title: Server-Side Rendering and Hydration in Angular
id: ssr
description: Render platform-accurate shortcut labels without hydration mismatches in Angular SSR and Analog, and handle static or prerendered pages.
---

TanStack Hotkeys works in server-rendered and static Angular apps without throwing hydration errors. Pick the setup that matches how your app renders:

| App setup | What to configure |
| --- | --- |
| Browser-only SPA (no SSR) | Nothing needed |
| SSR rendered per request | Pass `detectPlatform(userAgent)` to `provideHotkeys` ([details](#format-labels-in-server-rendered-apps)) |
| Static or prerendered pages | Render labels inside a `@defer` block, or allow the Linux fallback until hydration ([details](#static-and-prerendered-pages)) |

## Format labels in server-rendered apps

Because a server has no `navigator`, a label rendered on the server uses `'linux'`. A Mac user gets `Ctrl+S` in the server's HTML, then `⌘ S` once Angular hydrates the component. In development, the server also logs a one-time warning.

To render the right label from the first byte:

1. Read the incoming `User-Agent` header on the server and pass `detectPlatform(userAgent)` to `provideHotkeys`.
2. Render shortcut labels with `injectFormatForDisplay()` inside your components.

```ts
import { REQUEST, inject } from '@angular/core'
import { detectPlatform, provideHotkeys } from '@tanstack/angular-hotkeys'

provideHotkeys({
  defaultOptions: () => ({
    platform: detectPlatform(inject(REQUEST)?.headers.get('user-agent')),
  }),
})
```

```ts
import { Component } from '@angular/core'
import { injectFormatForDisplay } from '@tanstack/angular-hotkeys'

@Component({
  selector: 'app-toolbar',
  template: `
    <ul>
      @for (command of commands; track command.id) {
        <li>
          {{ command.name }} <kbd>{{ formatForDisplay(command.hotkey) }}</kbd>
        </li>
      }
    </ul>
  `,
})
export class ToolbarComponent {
  readonly commands = [
    { id: 'save', name: 'Save', hotkey: 'Mod+S' },
    { id: 'search', name: 'Search', hotkey: 'Mod+K' },
  ] as const

  readonly formatForDisplay = injectFormatForDisplay()
}
```

Calling `detectPlatform()` with no arguments (or `null`) in the browser reads `navigator` automatically. The provider's `platform` also sets the default for `injectHotkey`, `injectHotkeyRecorder`, and app hotkey conflict checks.

> [!NOTE]
> **CDN caching:** Do not share HTML personalized by `User-Agent` across users in a CDN cache unless you vary or key the cache on platform. `Vary: User-Agent` works, though keying directly on `'mac'`, `'windows'`, or `'linux'` avoids splitting cache entries by browser version.

### Angular SSR

The `REQUEST` token from `@angular/core` holds the incoming request on the server and `null` in the browser. Add `provideHotkeys` to the shared application config so both server and client use the same provider:

```ts
// src/app/app.config.ts
import { REQUEST, inject } from '@angular/core'
import type { ApplicationConfig } from '@angular/core'
import { provideClientHydration } from '@angular/platform-browser'
import { detectPlatform, provideHotkeys } from '@tanstack/angular-hotkeys'

export const appConfig: ApplicationConfig = {
  providers: [
    provideClientHydration(),
    provideHotkeys({
      defaultOptions: () => ({
        platform: detectPlatform(inject(REQUEST)?.headers.get('user-agent')),
      }),
    }),
  ],
}
```

`REQUEST` is also `null` on prerendered routes (see [Static and prerendered pages](#static-and-prerendered-pages)).

See the [Angular SSR example](../examples/injectFormatForDisplay-angular-ssr).

### Analog

`injectRequest()` from `@analogjs/router/tokens` returns the Node.js server request during SSR and `null` in the browser:

```ts
// src/app/app.config.ts
import type { ApplicationConfig } from '@angular/core'
import { injectRequest } from '@analogjs/router/tokens'
import { detectPlatform, provideHotkeys } from '@tanstack/angular-hotkeys'

export const appConfig: ApplicationConfig = {
  providers: [
    // ...your other providers
    provideHotkeys({
      defaultOptions: () => ({
        platform: detectPlatform(injectRequest()?.headers['user-agent']),
      }),
    }),
  ],
}
```

See the [Analog example](../examples/injectFormatForDisplay-analog).

### Static and prerendered pages

Pages built at compile time (routes using `RenderMode.Prerender` in `app.routes.server.ts`, or prerendered Analog routes) have no request headers. By default, `injectFormatForDisplay` renders `'linux'` labels until hydration and then updates in the browser.

If you prefer to hide labels until hydration instead of flashing `Ctrl+S` on macOS, render them inside a `@defer` block so the server emits only the `@placeholder`:

```ts
import { Component } from '@angular/core'
import { injectFormatForDisplay } from '@tanstack/angular-hotkeys'

@Component({
  selector: 'app-save-button',
  template: `
    <button (click)="save()">
      Save
      @defer (on immediate) {
        <kbd>{{ formatForDisplay('Mod+S') }}</kbd>
      } @placeholder {
        <kbd>&nbsp;</kbd>
      }
    </button>
  `,
})
export class SaveButtonComponent {
  readonly formatForDisplay = injectFormatForDisplay()

  save() {
    // ...
  }
}
```

To set a label imperatively in TypeScript instead, store it in a signal and populate it inside `afterNextRender`. Avoid branching templates on `isPlatformBrowser`, which causes the server and browser to render different DOM and breaks hydration. Give `@placeholder` a fixed width to prevent layout shift, or switch the route to `RenderMode.Server` to render per-request platform labels on the server.
