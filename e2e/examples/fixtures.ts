import { existsSync, readFileSync, statSync } from 'node:fs'
import { extname, join } from 'node:path'
import { test as base, expect } from '@playwright/test'
import { examplesOf, knownProblems } from './examples'
import type { Locator, Page } from '@playwright/test'
import type { Example, Kind } from './examples'

const CONTENT_TYPES: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.json': 'application/json',
  '.woff2': 'font/woff2',
}

/**
 * Serves the example's build from its own made-up origin, so no server runs.
 * Builds use absolute asset paths such as `/assets/index.js`, which is why each
 * example gets an origin instead of a path. Requests to any other host, such
 * as the react-scan script from unpkg, get an empty response.
 */
async function serve(page: Page, example: Example): Promise<void> {
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url())
    if (url.origin !== example.origin) {
      return route.fulfill({ status: 200, body: '' })
    }
    const path = decodeURIComponent(url.pathname)
    let file = join(example.dist, path)
    // Unknown paths and folders fall back to the app, as a single-page app
    // server does.
    if (!statSync(file, { throwIfNoEntry: false })?.isFile()) {
      file = join(example.dist, 'index.html')
    }
    await route.fulfill({
      body: readFileSync(file),
      contentType: CONTENT_TYPES[extname(file)] ?? 'application/octet-stream',
    })
  })
}

/** Console errors and warnings, and uncaught errors. */
function collectProblems(page: Page): Array<string> {
  const problems: Array<string> = []
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') {
      problems.push(`console.${message.type()}: ${message.text()}`)
    }
  })
  page.on('pageerror', (error) => {
    problems.push(`uncaught: ${error.message}`)
  })
  return problems
}

/**
 * Makes the page detect Linux, so Control is `Mod`. On a macOS host every
 * engine reports a Mac platform. Set `E2E_PLATFORM=linux` there to run the
 * Control path that Chromium and Firefox take in CI.
 */
async function pretendLinux(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const userAgent = navigator.userAgent.replace(
      /\([^)]*Mac[^)]*\)/,
      '(X11; Linux x86_64)',
    )
    Object.defineProperty(Navigator.prototype, 'platform', {
      get: () => 'Linux x86_64',
    })
    Object.defineProperty(Navigator.prototype, 'userAgent', {
      get: () => userAgent,
    })
  })
}

/**
 * Gives Chromium's `navigator.keyboard.getLayoutMap()` a US layout, so labels
 * that follow the user's layout read the same on any host keyboard. The
 * other engines have no layout map and fall back to US labels.
 */
async function pinUsLayout(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const keyboard = (navigator as { keyboard?: { getLayoutMap?: unknown } })
      .keyboard
    if (!keyboard?.getLayoutMap) return
    const entries: Array<[string, string]> = [
      ...'QWERTYUIOPASDFGHJKLZXCVBNM'
        .split('')
        .map((letter): [string, string] => [
          `Key${letter}`,
          letter.toLowerCase(),
        ]),
      ...'1234567890'
        .split('')
        .map((digit): [string, string] => [`Digit${digit}`, digit]),
      ['Backquote', '`'],
      ['Minus', '-'],
      ['Equal', '='],
      ['BracketLeft', '['],
      ['BracketRight', ']'],
      ['Backslash', '\\'],
      ['Semicolon', ';'],
      ['Quote', "'"],
      ['Comma', ','],
      ['Period', '.'],
      ['Slash', '/'],
    ]
    keyboard.getLayoutMap = () => Promise.resolve(new Map(entries))
  })
}

export interface OpenedExample {
  /**
   * The key `Mod` resolves to in this page. Use it instead of Playwright's
   * ControlOrMeta, which follows the host OS: Playwright's WebKit reports a
   * Mac user agent on Linux, so the page expects Meta there.
   */
  mod: 'Meta' | 'Control'
  /** Whether the page formats labels for macOS, such as `⌘ S`. */
  mac: boolean
  /** The page's console errors and warnings, and uncaught errors, so far. */
  problems: Array<string>
}

export const test = base.extend<{
  /**
   * Opens the example's build and waits for its `<h1>`. The test fails if the
   * page logs an error or a warning, or throws, before the test ends.
   */
  openExample: (example: Example) => Promise<OpenedExample>
}>({
  openExample: async ({ page }, use) => {
    let problems: Array<string> | undefined
    let opened: Example | undefined
    await use(async (example) => {
      opened = example
      const built = join(example.dist, 'index.html')
      if (!existsSync(built)) {
        throw new Error(
          `${example.folder} isn't built. Run \`pnpm test:e2e:examples\` from the repository root, which builds the examples first.`,
        )
      }
      problems = collectProblems(page)
      if (process.env.E2E_PLATFORM === 'linux') await pretendLinux(page)
      await pinUsLayout(page)
      await serve(page, example)
      await page.goto(`${example.origin}/`)
      await expect(page.locator('h1').first()).toBeVisible()
      // Same check as detectPlatform() in packages/hotkeys/src/platform.ts
      const mac = await page.evaluate(() =>
        `${navigator.platform} ${navigator.userAgent}`
          .toLowerCase()
          .includes('mac'),
      )
      return { mod: mac ? 'Meta' : 'Control', mac, problems }
    })
    if (problems && opened) {
      const known = knownProblems[opened.folder] ?? []
      expect(
        problems.filter(
          (problem) => !known.some(({ match }) => match.test(problem)),
        ),
        'console errors and warnings',
      ).toEqual([])
    }
  },
})

/** The `<section>` whose heading is `heading`. */
export function section(page: Page, heading: string): Locator {
  return page.locator('section').filter({
    has: page.getByRole('heading', { name: heading, exact: true }),
  })
}

/** Presses each key in turn, such as the steps of a sequence. */
export async function pressEach(
  page: Page,
  keys: Array<string>,
): Promise<void> {
  for (const key of keys) await page.keyboard.press(key)
}

/**
 * Waits two frames, so a hotkey that fired would have rendered. Use it before
 * checking that a key press did nothing.
 */
export async function settle(page: Page): Promise<void> {
  await page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      ),
  )
}

/**
 * Registers `body` once for each example of `kind`, in a `describe` named
 * after the example's folder and tagged with its framework, such as `@react`.
 */
export function forEachExample(
  kind: Kind,
  body: (example: Example) => void,
): void {
  for (const example of examplesOf(kind)) {
    test.describe(example.folder, { tag: `@${example.framework}` }, () =>
      body(example),
    )
  }
}

export { expect }
