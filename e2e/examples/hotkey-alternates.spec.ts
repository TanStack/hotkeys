import { expect, forEachExample, section, settle, test } from './fixtures'
import type { Locator, Page } from '@playwright/test'

type Platform = 'macOS' | 'Windows' | 'Linux'

/**
 * Picks the provider's platform with the buttons in the header, then moves
 * focus off the button so Space and Enter don't press it. Returns the key
 * `Mod` means on that platform.
 */
async function usePlatform(
  page: Page,
  platform: Platform,
): Promise<'Meta' | 'Control'> {
  await page.getByRole('button', { name: platform, exact: true }).click()
  await page.locator('h1').click()
  return platform === 'macOS' ? 'Meta' : 'Control'
}

/** The box that shows the last action. */
function lastFired(page: Page): Locator {
  return page.getByRole('status')
}

/** Presses `key` and checks that the last action didn't change. */
async function expectNoFire(page: Page, key: string): Promise<void> {
  const before = await lastFired(page).textContent()
  await page.keyboard.press(key)
  await settle(page)
  await expect(lastFired(page)).toHaveText(before!)
}

/** The table row for an action, such as `Delete item`. */
function row(page: Page, action: string): Locator {
  return page.getByRole('row').filter({
    has: page.getByRole('cell', { name: action, exact: true }),
  })
}

// Hotkey objects: a hotkey per platform, platforms without a hotkey, and
// alternates, in useHotkey, the plural API, and app hotkeys.
forEachExample('hotkey-alternates', (example) => {
  test('a platform replaces the default hotkey', async ({
    page,
    openExample,
  }) => {
    await openExample(example)
    const status = lastFired(page)
    await expect(status).toHaveText('Press any hotkey from the tables below.')

    let mod = await usePlatform(page, 'Windows')
    await expect(row(page, 'Delete item').locator('kbd')).toHaveText('⌦')
    await page.keyboard.press('Delete')
    await expect(status).toHaveText('Delete item fired from ⌦')
    await page.keyboard.press('F3')
    await expect(status).toHaveText('Find next fired from F3')
    await expectNoFire(page, `${mod}+Backspace`)
    await expectNoFire(page, `${mod}+g`)

    mod = await usePlatform(page, 'macOS')
    await expect(row(page, 'Delete item').locator('kbd')).toHaveText('⌘ ⌫')
    await page.keyboard.press(`${mod}+Backspace`)
    await expect(status).toHaveText('Delete item fired from ⌘ ⌫')
    await page.keyboard.press(`${mod}+g`)
    await expect(status).toHaveText('Find next fired from ⌘ G')
    await expectNoFire(page, 'Delete')
    await expectNoFire(page, 'F3')
  })

  test('null leaves a platform without a hotkey', async ({
    page,
    openExample,
  }) => {
    await openExample(example)
    const status = lastFired(page)

    let mod = await usePlatform(page, 'Windows')
    await expect(row(page, 'Preferences').locator('kbd')).toHaveText('None')
    await expect(row(page, 'Properties').locator('kbd')).toHaveText('Alt+↵')
    await page.keyboard.press('Alt+Enter')
    await expect(status).toHaveText('Properties fired from Alt+↵')
    await expectNoFire(page, `${mod}+Comma`)

    mod = await usePlatform(page, 'macOS')
    await expect(row(page, 'Preferences').locator('kbd')).toHaveText('⌘ ,')
    await expect(row(page, 'Properties').locator('kbd')).toHaveText('None')
    await page.keyboard.press(`${mod}+Comma`)
    await expect(status).toHaveText('Preferences fired from ⌘ ,')
    await expectNoFire(page, 'Alt+Enter')
  })

  test('every alternate fires the callback', async ({ page, openExample }) => {
    await openExample(example)
    const status = lastFired(page)
    const mod = await usePlatform(page, 'Windows')

    await expect(row(page, 'Play or pause').locator('kbd')).toHaveText([
      '␣',
      'K',
      'MediaPlayPause',
    ])
    await page.keyboard.press('Space')
    await expect(status).toHaveText('Play or pause fired from ␣')
    await page.keyboard.press('k')
    await expect(status).toHaveText('Play or pause fired from K')
    await page.keyboard.press('MediaPlayPause')
    await expect(status).toHaveText('Play or pause fired from MediaPlayPause')

    // A chord string, a chord object, and a sequence
    await expect(row(page, 'Open search').locator('kbd')).toHaveText([
      'Ctrl+K',
      '/',
      'Ctrl+Shift+F',
      'G then S',
    ])
    await page.keyboard.press(`${mod}+k`)
    await expect(status).toHaveText('Open search fired from Ctrl+K')
    await page.keyboard.press('/')
    await expect(status).toHaveText('Open search fired from /')
    await page.keyboard.press(`${mod}+Shift+f`)
    await expect(status).toHaveText('Open search fired from Ctrl+Shift+F')
    await page.keyboard.press('g')
    await page.keyboard.press('s')
    await expect(status).toHaveText('Open search fired from G then S')
  })

  test('an alternate can differ by platform', async ({ page, openExample }) => {
    await openExample(example)
    const status = lastFired(page)
    const redo = row(page, 'Redo')

    let mod = await usePlatform(page, 'Windows')
    await expect(redo.locator('kbd')).toHaveText(['Ctrl+Y', 'Ctrl+Shift+Z'])
    await page.keyboard.press(`${mod}+y`)
    await expect(status).toHaveText('Redo fired from Ctrl+Y')
    await page.keyboard.press(`${mod}+Shift+z`)
    await expect(status).toHaveText('Redo fired from Ctrl+Shift+Z')

    // macOS takes only Mod+Shift+Z, so it has no alternate.
    mod = await usePlatform(page, 'macOS')
    await expect(redo.locator('kbd')).toHaveText(['⇧ ⌘ Z'])
    await page.keyboard.press(`${mod}+Shift+z`)
    await expect(status).toHaveText('Redo fired from ⇧ ⌘ Z')
    await expectNoFire(page, `${mod}+y`)
  })

  test('an array in alternates is a sequence', async ({
    page,
    openExample,
  }) => {
    await openExample(example)
    const status = lastFired(page)
    await usePlatform(page, 'Windows')

    for (const key of ['x', 'q', 'w']) {
      await page.keyboard.press(key)
      await expect(status).toHaveText(
        `Two alternates fired from ${key.toUpperCase()}`,
      )
    }
    await page.keyboard.press('z')
    await expect(status).toHaveText('One sequence fired from Z')
    // Q fires the first row, and starts the second row's sequence.
    await page.keyboard.press('q')
    await expect(status).toHaveText('Two alternates fired from Q')
    await page.keyboard.press('e')
    await expect(status).toHaveText('One sequence fired from Q then E')
  })

  test('the plural API takes hotkey objects', async ({ page, openExample }) => {
    await openExample(example)
    const status = lastFired(page)
    const mod = await usePlatform(page, 'Windows')

    // Lit has no plural API, so its section has another heading. The labels
    // list every hotkey with `alternatesSeparator`.
    await expect(row(page, 'Zoom in').locator('kbd')).toHaveText(
      'Ctrl+= or Ctrl+Numpad Add',
    )
    await page.keyboard.press(`${mod}+Equal`)
    await expect(status).toHaveText('Zoom in fired from Ctrl+=')
    await page.keyboard.press(`${mod}+NumpadAdd`)
    await expect(status).toHaveText('Zoom in fired from Ctrl+Numpad Add')
    await page.keyboard.press(`${mod}+Minus`)
    await expect(status).toHaveText('Zoom out fired from Ctrl+-')
    await page.keyboard.press(`${mod}+NumpadSubtract`)
    await expect(status).toHaveText('Zoom out fired from Ctrl+Numpad Subtract')
  })

  test('a custom app hotkey replaces the hotkey and its alternates', async ({
    page,
    openExample,
  }) => {
    await openExample(example)
    const status = lastFired(page)
    const appHotkeys = section(page, 'With app hotkeys')
    const help = row(page, 'Open help')
    await usePlatform(page, 'Windows')

    await expect(help.locator('kbd')).toHaveText(['?', 'F1'])
    await page.keyboard.press('?')
    await expect(status).toHaveText('Open help fired from ?')
    await page.keyboard.press('F1')
    await expect(status).toHaveText('Open help fired from F1')

    await appHotkeys
      .getByRole('button', { name: 'Set the custom hotkey to H' })
      .click()
    await page.locator('h1').click()
    await expect(help.locator('kbd')).toHaveText(['H'])
    await page.keyboard.press('h')
    await expect(status).toHaveText('Open help fired from H')
    await expectNoFire(page, '?')
    await expectNoFire(page, 'F1')

    await appHotkeys
      .getByRole('button', { name: 'Restore the default' })
      .click()
    await page.locator('h1').click()
    await expect(help.locator('kbd')).toHaveText(['?', 'F1'])
    await page.keyboard.press('F1')
    await expect(status).toHaveText('Open help fired from F1')
  })
})
