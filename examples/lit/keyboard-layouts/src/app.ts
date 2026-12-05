import { FormatForDisplayController, hotkey } from '@tanstack/lit-hotkeys'
import { LitElement, css, html, unsafeCSS } from 'lit'
import { customElement, state } from 'lit/decorators.js'
import appStyles from './index.css?raw'
import type { GermanKeys, UsKeys } from '@tanstack/lit-hotkeys'

// Hotkey strings accept the keys that US and German keyboards type. Without
// this, only US keys type-check, and `Mod+Ö` is an error. This changes types
// only: matching works the same with or without it.
declare module '@tanstack/lit-hotkeys' {
  interface Register {
    keys: UsKeys | GermanKeys
  }
}

const usage = `import { hotkey } from '@tanstack/lit-hotkeys'
import type { GermanKeys, UsKeys } from '@tanstack/lit-hotkeys'

declare module '@tanstack/lit-hotkeys' {
  interface Register {
    keys: UsKeys | GermanKeys
  }
}

class MyEditor extends LitElement {
  @hotkey('Mod+Ö') // OK
  toggleComment() {}

  @hotkey('Mod+[') // OK, because UsKeys is listed
  outdent() {}

  @hotkey('Mod+Ñ') // Type error: Spanish isn't registered
  search() {}
}`

@customElement('my-app')
export class MyApp extends LitElement {
  static styles = [
    css`
      :host {
        display: block;
        margin: 0;
        font-family: system-ui, -apple-system, sans-serif;
        background: #f5f5f5;
        color: #333;
        box-sizing: border-box;
      }
      :host *,
      :host *::before,
      :host *::after {
        box-sizing: border-box;
      }
    `,
    unsafeCSS(appStyles),
  ]

  @state() private lastFired = ''

  private formatForDisplay = new FormatForDisplayController(this)

  // These type-check because German keys are registered above.
  @hotkey('Mod+Ö')
  toggleComment() {
    this.lastFired = 'Toggle comment'
  }

  @hotkey('Mod+Shift+Ä')
  addAnnotation() {
    this.lastFired = 'Add annotation'
  }

  @hotkey('ß')
  toggleSidebar() {
    this.lastFired = 'Toggle sidebar'
  }

  @hotkey('§')
  showSections() {
    this.lastFired = 'Show sections'
  }

  // A to Z, 0 to 9, named keys, and physical codes type-check under every
  // registration, and fire on every layout.
  @hotkey('Mod+K')
  openCommandPalette() {
    this.lastFired = 'Open command palette'
  }

  @hotkey('Alt+[Digit1]')
  goToFirstTab() {
    this.lastFired = 'Go to the first tab'
  }

  @hotkey('Escape')
  clear() {
    this.lastFired = ''
  }

  render() {
    const formatForDisplay = this.formatForDisplay.format

    return html`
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
            ${
              this.lastFired
                ? `Last fired: ${this.lastFired}`
                : 'Press a hotkey below.'
            }
          </p>

          <section class="demo-section">
            <h2>German keys</h2>
            <p class="note">
              Switch your keyboard layout to German to press these.
            </p>
            <div class="hotkey-list">
              <div class="hotkey-row">
                <kbd>${formatForDisplay('Mod+Ö')}</kbd> Toggle comment
              </div>
              <div class="hotkey-row">
                <kbd>${formatForDisplay('Mod+Shift+Ä')}</kbd> Add annotation
              </div>
              <div class="hotkey-row">
                <kbd>${formatForDisplay('ß')}</kbd> Toggle sidebar
              </div>
              <div class="hotkey-row">
                <kbd>${formatForDisplay('§')}</kbd> Show sections
              </div>
            </div>
          </section>

          <section class="demo-section">
            <h2>Keys on every layout</h2>
            <div class="hotkey-list">
              <div class="hotkey-row">
                <kbd>${formatForDisplay('Mod+K')}</kbd> Open command palette
              </div>
              <div class="hotkey-row">
                <kbd>${formatForDisplay('Alt+[Digit1]')}</kbd> Go to the first
                tab
              </div>
              <div class="hotkey-row">
                <kbd>${formatForDisplay('Escape')}</kbd> Clear
              </div>
            </div>
          </section>

          <section class="demo-section">
            <h2>Usage</h2>
            <pre class="code-block">${usage}</pre>
          </section>
        </main>
      </div>
    `
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'my-app': MyApp
  }
}
