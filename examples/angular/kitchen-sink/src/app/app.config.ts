import { isDevMode, provideZoneChangeDetection } from '@angular/core'
import { provideTanStackDevtools } from '@tanstack/angular-devtools/provider'
import { provideHotkeys } from '@tanstack/angular-hotkeys'
import { hotkeysDevtoolsPlugin } from '@tanstack/angular-hotkeys-devtools'
import type { ApplicationConfig } from '@angular/core'

const CHARACTER_KEYS_KEY = 'tanstack-hotkeys-kitchen-sink-character-keys'

export const appConfig: ApplicationConfig = {
  providers: [
    ...(isDevMode()
      ? [
          provideTanStackDevtools(() => ({
            plugins: [hotkeysDevtoolsPlugin()],
          })),
        ]
      : []),
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideHotkeys({
      defaultOptions: { hotkey: { requireReset: true } },
      // Applies the saved setting, then saves each change to it.
      suspendCharacterKeys: () =>
        localStorage.getItem(CHARACTER_KEYS_KEY) === 'off',
      onSuspendCharacterKeysChange: (suspended) =>
        localStorage.setItem(CHARACTER_KEYS_KEY, suspended ? 'off' : 'on'),
    }),
  ],
}
