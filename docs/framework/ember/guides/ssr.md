---
title: Server-Side Rendering and Hydration in Ember
id: ssr
description: Render platform-accurate shortcut labels without mismatches in Ember apps rendered with FastBoot or prerendered with Prember.
---

TanStack Hotkeys works in Ember apps rendered on the server with FastBoot and in pages prerendered with Prember. Pick the setup that matches how your app renders:

| App setup | What to configure |
| --- | --- |
| Browser-only SPA | Nothing needed |
| FastBoot rendered per request | Pass `detectPlatform(userAgent)` to `createHotkeysScope` and pass the scope to `useFormatForDisplay` ([details](#format-labels-in-server-rendered-apps)) |
| Prember static or prerendered pages | Allow Linux fallback until boot, or gate labels on `fastboot.isFastBoot` ([details](#static-and-prerendered-pages)) |

Ember has no provider component, so the platform lives on a `createHotkeysScope` scope you pass down to components that format labels.

## Format labels in server-rendered apps

Because a server has no `navigator`, server-rendered shortcut labels default to `'linux'` (`Ctrl+S`). Without a platform, FastBoot renders `Ctrl+S` in the server HTML, and macOS users see a brief flash before the app boots in the browser and switches to `⌘ S` (and a one-time development warning logs).

To render the right platform labels from the first byte:

1. Read the incoming `User-Agent` header from the `fastboot` service and pass `detectPlatform(userAgent)` to `createHotkeysScope`.
2. Pass that scope to `useFormatForDisplay(scope)` (and `useFormatForAria(scope)`) inside your components.

Create the scope near the top of your component tree (such as your application shell):

```gts
// app/components/app-shell.gts
import Component from '@glimmer/component'
import { service } from '@ember/service'
import { createHotkeysScope, detectPlatform } from '@tanstack/ember-hotkeys'
import Toolbar from './toolbar'

// ember-cli-fastboot does not ship types, so declare the subset you use
interface FastBootService {
  request: { headers: { get(name: string): string | null } } | null
}

export default class AppShell extends Component {
  @service declare fastboot: FastBootService

  hotkeys = createHotkeysScope({
    platform: detectPlatform(
      this.fastboot.request?.headers.get('user-agent'),
    ),
  })

  <template>
    <Toolbar @hotkeys={{this.hotkeys}} />
  </template>
}
```

```gts
// app/components/toolbar.gts
import Component from '@glimmer/component'
import { useFormatForDisplay } from '@tanstack/ember-hotkeys'
import type { EmberHotkeysScope, Hotkey } from '@tanstack/ember-hotkeys'

const commands: Array<{ name: string; hotkey: Hotkey }> = [
  { name: 'Save', hotkey: 'Mod+S' },
  { name: 'Search', hotkey: 'Mod+K' },
]

interface ToolbarSignature {
  Args: { hotkeys: EmberHotkeysScope }
}

export default class Toolbar extends Component<ToolbarSignature> {
  formatForDisplay = useFormatForDisplay(this.args.hotkeys)

  <template>
    <ul>
      {{#each commands as |command|}}
        <li>
          {{command.name}} <kbd>{{this.formatForDisplay command.hotkey}}</kbd>
        </li>
      {{/each}}
    </ul>
  </template>
}
```

In the browser, `this.fastboot.request` is `null`, so `detectPlatform()` reads `navigator` automatically. The scope's `platform` also sets the default for hotkeys, recorders, and labels using that scope. Passing an explicit `platform` option to `formatForDisplay` overrides the scope's default.

> [!NOTE]
> **CDN caching:** Do not share HTML personalized by `User-Agent` across users in a CDN cache unless you vary or key the cache on platform. `Vary: User-Agent` works, though keying directly on `'mac'`, `'windows'`, or `'linux'` avoids splitting cache entries by browser version.

### Render labels only in the browser

If you prefer to omit shortcut labels from server HTML instead of varying responses by `User-Agent`, gate them on `this.fastboot.isFastBoot`:

```gts
import Component from '@glimmer/component'
import { service } from '@ember/service'
import { useFormatForDisplay } from '@tanstack/ember-hotkeys'

interface FastBootService {
  isFastBoot: boolean
}

export default class SaveShortcut extends Component {
  @service declare fastboot: FastBootService
  formatForDisplay = useFormatForDisplay()

  <template>
    {{#if this.fastboot.isFastBoot}}
      <kbd>&nbsp;</kbd>
    {{else}}
      <kbd>{{this.formatForDisplay 'Mod+S'}}</kbd>
    {{/if}}
  </template>
}
```

`isFastBoot` is `true` only while rendering on the server. Give the placeholder a fixed width to avoid layout shift when the app boots.

### Static and prerendered pages

Prember renders pages with FastBoot at build time without a live request or `User-Agent` header. By default, `useFormatForDisplay` renders `'linux'` labels until the app boots in the browser and then switches to the browser's platform. To avoid flashing `Ctrl+S` on macOS, gate shortcut labels on `this.fastboot.isFastBoot` as shown above.

In development, formatting a label during FastBoot without a `platform` logs a one-time warning so developers on Linux do not miss the mismatch for macOS and Windows visitors. The warning is stripped from production builds.

## Held keys, hints, and listeners on the server

FastBoot has no keyboard or DOM event loop:

- `useHeldKeys` and `useHeldKeyCodes` return empty collections, `useKeyHold` and `useHotkeyHint` return `false`, and `useKeyLockState` returns `null`.
- `useHotkey`, `useHotkeys`, `onHotkey`, `onHotkeys`, and `getHotkeyManager().register` are no-ops on the server and activate automatically once the app boots in the browser.
