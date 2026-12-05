import { Component, signal } from '@angular/core'
import { injectFormatForDisplay, injectHotkey } from '@tanstack/angular-hotkeys'
import type { GermanKeys, UsKeys } from '@tanstack/angular-hotkeys'

// Hotkey strings accept the keys that US and German keyboards type. Without
// this, only US keys type-check, and `Mod+Ö` is an error. This changes types
// only: matching works the same with or without it.
declare module '@tanstack/angular-hotkeys' {
  interface Register {
    keys: UsKeys | GermanKeys
  }
}

const usage = `import type { GermanKeys, UsKeys } from '@tanstack/angular-hotkeys'

declare module '@tanstack/angular-hotkeys' {
  interface Register {
    keys: UsKeys | GermanKeys
  }
}

injectHotkey('Mod+Ö', () => this.toggleComment()) // OK
injectHotkey('Mod+[', () => this.outdent()) // OK, because UsKeys is listed
injectHotkey('Mod+Ñ', () => this.search()) // Type error: Spanish isn't registered`

@Component({
  selector: 'app-root',
  standalone: true,
  template: `
    <div class="app">
      <header>
        <h1>Keyboard Layouts</h1>
        <p>
          Registering a layout lets hotkey strings accept the keys it types,
          such as Ö and ß. It changes types only: these hotkeys match the same
          way without it.
        </p>
      </header>

      <main>
        <p role="status" class="note">
          {{
            lastFired() ? 'Last fired: ' + lastFired() : 'Press a hotkey below.'
          }}
        </p>

        <section class="demo-section">
          <h2>German keys</h2>
          <p class="note">
            Switch your keyboard layout to German to press these.
          </p>
          <div class="hotkey-list">
            <div class="hotkey-row">
              <kbd>{{ formatForDisplay('Mod+Ö') }}</kbd> Toggle comment
            </div>
            <div class="hotkey-row">
              <kbd>{{ formatForDisplay('Mod+Shift+Ä') }}</kbd> Add annotation
            </div>
            <div class="hotkey-row">
              <kbd>{{ formatForDisplay('ß') }}</kbd> Toggle sidebar
            </div>
            <div class="hotkey-row">
              <kbd>{{ formatForDisplay('§') }}</kbd> Show sections
            </div>
          </div>
        </section>

        <section class="demo-section">
          <h2>Keys on every layout</h2>
          <div class="hotkey-list">
            <div class="hotkey-row">
              <kbd>{{ formatForDisplay('Mod+K') }}</kbd> Open command palette
            </div>
            <div class="hotkey-row">
              <kbd>{{ formatForDisplay('Alt+[Digit1]') }}</kbd> Go to the first
              tab
            </div>
            <div class="hotkey-row">
              <kbd>{{ formatForDisplay('Escape') }}</kbd> Clear
            </div>
          </div>
        </section>

        <section class="demo-section">
          <h2>Usage</h2>
          <pre class="code-block">{{ usage }}</pre>
        </section>
      </main>
    </div>
  `,
})
export class AppComponent {
  protected readonly usage = usage
  protected readonly formatForDisplay = injectFormatForDisplay()
  protected readonly lastFired = signal('')

  constructor() {
    // These type-check because German keys are registered above.
    injectHotkey('Mod+Ö', () => this.lastFired.set('Toggle comment'))
    injectHotkey('Mod+Shift+Ä', () => this.lastFired.set('Add annotation'))
    injectHotkey('ß', () => this.lastFired.set('Toggle sidebar'))
    injectHotkey('§', () => this.lastFired.set('Show sections'))

    // A to Z, 0 to 9, named keys, and physical codes type-check under every
    // registration, and fire on every layout.
    injectHotkey('Mod+K', () => this.lastFired.set('Open command palette'))
    injectHotkey('Alt+[Digit1]', () =>
      this.lastFired.set('Go to the first tab'),
    )
    injectHotkey('Escape', () => this.lastFired.set(''))
  }
}
