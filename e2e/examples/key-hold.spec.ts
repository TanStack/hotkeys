import { expect, forEachExample, section, test } from './fixtures'
import type { Locator, Page } from '@playwright/test'

/** A modifier's indicator: its name and `HELD` or `Released`. */
function indicator(page: Page, name: string): Locator {
  return section(page, 'Modifier Key States')
    .getByText(name, { exact: true })
    .locator('..')
}

// useKeyHold, createKeyHold, injectKeyHold, KeyHoldController and
// getIsKeyHeld: one boolean per key, true while the key is down.
forEachExample('key-hold', (example) => {
  test('shows each modifier as held only while it is down', async ({
    page,
    openExample,
  }) => {
    await openExample(example)
    const modifiers = [
      { key: 'Shift', name: 'Shift' },
      { key: 'Control', name: 'Control' },
      { key: 'Alt', name: 'Alt / Option' },
      { key: 'Meta', name: 'Meta (⌘ / ⊞)' },
    ]

    for (const { key, name } of modifiers) {
      await page.keyboard.down(key)
      for (const other of modifiers) {
        await expect(indicator(page, other.name)).toContainText(
          other.key === key ? 'HELD' : 'Released',
        )
      }
      await page.keyboard.up(key)
      await expect(indicator(page, name)).toContainText('Released')
    }
  })

  test('shows the space bar as held while it is down', async ({
    page,
    openExample,
  }) => {
    await openExample(example)
    const space = section(page, 'Space Bar Demo')

    await expect(space).toContainText('Hold Space Bar')
    await page.keyboard.down('Space')
    await expect(space).toContainText('SPACE HELD!')
    await page.keyboard.up('Space')
    await expect(space).toContainText('Hold Space Bar')
  })

  test('reveals the secret while Shift is held', async ({
    page,
    openExample,
  }) => {
    await openExample(example)
    const secret = section(page, 'Conditional UI Example')
    const message = 'The secret password is: tanstack-hotkeys-rocks!'

    await expect(secret).not.toContainText(message)
    await page.keyboard.down('Shift')
    await expect(secret).toContainText(message)
    await page.keyboard.up('Shift')
    await expect(secret).not.toContainText(message)
  })
})
