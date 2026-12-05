import { isDevMode, provideZoneChangeDetection } from '@angular/core'
import { provideTanStackDevtools } from '@tanstack/angular-devtools/provider'
import { provideHotkeys } from '@tanstack/angular-hotkeys'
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
    // Hotkeys apply option changes, such as `enabled` from a checkbox, in an
    // effect, which runs during change detection. `eventCoalescing: true`
    // would delay that to the next animation frame, so a key pressed right
    // after the change would still see the old options.
    provideZoneChangeDetection(),
    // To change the default timeout for every sequence, pass
    // `{ defaultOptions: { hotkey: { timeout: 1500 } } }` to provideHotkeys.
    provideHotkeys(),
  ],
}
