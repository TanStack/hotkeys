import {
  expect,
  forEachExample,
  pressEach,
  section,
  settle,
  test,
} from './fixtures'
import type { Locator, Page } from '@playwright/test'

/** A row of the registrations table, by the hotkey's name. */
function registration(page: Page, name: string): Locator {
  return section(page, 'List the registrations')
    .getByRole('row')
    .filter({ has: page.getByRole('cell', { name, exact: true }) })
}

// Sequences with the plural API: several sequences and chords in one call.
forEachExample('hotkeys-sequences', (example) => {
  test('fires the Vim commands, and turns the whole list off and on', async ({
    page,
    openExample,
  }) => {
    await openExample(example)
    const vim = section(page, 'Vim-style commands')
    const status = vim.getByRole('status')
    const checkbox = vim.getByRole('checkbox', { name: 'Enable Vim commands' })

    await expect(status).toHaveText('Last command: none')
    await pressEach(page, ['g', 'g'])
    await expect(status).toHaveText('Last command: Go to top')
    await page.keyboard.press('Shift+G')
    await expect(status).toHaveText('Last command: Go to bottom')
    await pressEach(page, ['d', 'd'])
    await expect(status).toHaveText('Last command: Delete line')
    await pressEach(page, ['d', 'w'])
    await expect(status).toHaveText('Last command: Delete word')
    await pressEach(page, ['c', 'i', 'w'])
    await expect(status).toHaveText('Last command: Change inner word')

    // `enabled` in the shared options turns off the chord and the sequences.
    await checkbox.uncheck()
    await pressEach(page, ['g', 'g'])
    await page.keyboard.press('Shift+G')
    await settle(page)
    await expect(status).toHaveText('Last command: Change inner word')

    await checkbox.check()
    await pressEach(page, ['g', 'g'])
    await expect(status).toHaveText('Last command: Go to top')
  })

  test('fires a defineHotkeyEntry definition next to an inline item', async ({
    page,
    openExample,
  }) => {
    await openExample(example)
    const status = section(
      page,
      'Check one definition with defineHotkeyEntry',
    ).getByRole('status')

    await expect(status).toHaveText('Konami code: 0, Side to side: 0')
    await pressEach(page, ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown'])
    // The callback reads `context.parsedSequence`.
    await expect(status).toHaveText('Konami code: 1 (4 steps), Side to side: 0')
    await pressEach(page, [
      'ArrowLeft',
      'ArrowRight',
      'ArrowLeft',
      'ArrowRight',
    ])
    await expect(status).toHaveText('Konami code: 1 (4 steps), Side to side: 1')
  })

  test('lists the registrations with their progress and fire counts', async ({
    page,
    openExample,
  }) => {
    await openExample(example)
    const list = section(page, 'List the registrations')
    const goToTop = registration(page, 'Go to top')

    await expect(list.getByRole('status')).toHaveText('7 hotkeys registered')
    await expect(registration(page, 'Go to bottom')).toContainText('chord')
    await expect(goToTop).toContainText('0 of 2')

    await page.keyboard.press('g')
    await expect(goToTop).toContainText('1 of 2')
    await page.keyboard.press('g')
    await expect(goToTop.getByRole('cell').last()).toHaveText('1')
    await expect(goToTop).toContainText('0 of 2')

    await pressEach(page, ['c', 'i'])
    await expect(registration(page, 'Change inner word')).toContainText(
      '2 of 3',
    )
  })
})
