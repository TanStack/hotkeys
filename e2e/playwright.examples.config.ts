import { defineConfig } from '@playwright/test'

/**
 * Every client-rendered example in `examples/`, from its production build.
 * `pnpm test:e2e:examples` at the repository root builds them first. Filter
 * by framework with a tag, such as `--grep @react`.
 */
export default defineConfig({
  testDir: './examples',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // A retry reports a flaky test, and the run still fails on it.
  retries: process.env.CI ? 1 : 0,
  failOnFlakyTests: !!process.env.CI,
  reporter: process.env.CI ? [['list'], ['github']] : 'list',
  timeout: 15_000,
  use: { trace: 'retain-on-failure' },
  // No device presets: their user agents would change platform detection.
  // WebKit reports a Mac user agent on Linux, so it covers the macOS labels
  // and Meta as `Mod`. Chromium and Firefox cover Control as `Mod`.
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    { name: 'firefox', use: { browserName: 'firefox' } },
    { name: 'webkit', use: { browserName: 'webkit' } },
  ],
})
