import { expect, forEachExample, test } from './fixtures'
import type { Locator, Page } from '@playwright/test'

/** A lock's row: its name and `Unknown`, `On`, or `Off`. */
function lock(page: Page, name: string): Locator {
  return page.getByText(name, { exact: true }).locator('..')
}

function expectLock(page: Page, name: string, state: string) {
  return expect(lock(page, name)).toHaveText(
    new RegExp(`^\\s*${name}\\s*${state}\\s*$`),
  )
}

// useKeyLockState, createKeyLockState, injectKeyLockState,
// KeyLockStateController and getKeyLockState: Caps Lock, Num Lock and Scroll
// Lock as on, off, or unknown.
forEachExample('key-lock-state', (example) => {
  test('reads the lock state from the next key press', async ({
    page,
    openExample,
  }) => {
    const { mac } = await openExample(example)

    // Each lock is unknown until a key or mouse event reports it. Chromium
    // can send a mouse event while the page loads, so the state may already
    // be known here.
    await expectLock(page, 'Caps Lock', '(?:Unknown|Off)')

    await page.keyboard.press('a')
    await expectLock(page, 'Caps Lock', 'Off')
    // macOS has no Num Lock or Scroll Lock, so they stay unknown there.
    await expectLock(page, 'Num Lock', mac ? 'Unknown' : 'Off')
    await expectLock(page, 'Scroll Lock', mac ? 'Unknown' : 'Off')
    await expect(page.getByRole('status')).toHaveText('')
  })

  test('warns in the password field while Caps Lock is on', async ({
    page,
    browserName,
    openExample,
  }) => {
    // Playwright's simulated CapsLock and NumLock change getModifierState()
    // only in Firefox. The other engines need real key presses.
    test.skip(
      browserName !== 'firefox',
      "Simulated lock keys don't change getModifierState() in this engine",
    )
    const { mac } = await openExample(example)
    const warning = page.getByRole('status')

    await page.getByLabel('Password').click()
    await page.keyboard.press('CapsLock')
    await expectLock(page, 'Caps Lock', 'On')
    await expect(warning).toHaveText('Caps Lock is on')

    await page.keyboard.press('CapsLock')
    await expectLock(page, 'Caps Lock', 'Off')
    await expect(warning).toHaveText('')

    if (!mac) {
      await page.keyboard.press('NumLock')
      await expectLock(page, 'Num Lock', 'On')
    }
  })
})
