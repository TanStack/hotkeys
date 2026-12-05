import { expect, forEachExample, pressEach, section, test } from './fixtures'
import type { Locator } from '@playwright/test'

/** The shortcut list row for `name`. */
function row(list: Locator, name: string): Locator {
  return list
    .getByRole('listitem')
    .filter({ has: list.page().getByText(name, { exact: true }) })
}

// The recorder with `maxSteps` above 1, which records sequences.
forEachExample('hotkey-recorder-sequences', (example) => {
  test('records, shortens, cancels, and clears sequences in the list', async ({
    page,
    openExample,
  }) => {
    await openExample(example)
    const list = section(page, 'Shortcut list')
    const status = list.getByRole('status')

    await pressEach(page, ['g', 'i'])
    await expect(status).toHaveText('Ran Go to inbox')

    await row(list, 'Save').getByRole('button', { name: 'Edit' }).click()
    await expect(status).toHaveText('Recording Save')
    await pressEach(page, ['g', 'h'])
    await expect(row(list, 'Save').locator('kbd')).toHaveText('G H')
    await page.keyboard.press('Enter')
    await expect(status).toHaveText('Save is now G H')
    await pressEach(page, ['g', 'h'])
    await expect(status).toHaveText('Ran Save')

    // Backspace removes the last chord, then clears the empty recording.
    await row(list, 'Go to settings')
      .getByRole('button', { name: 'Edit' })
      .click()
    await page.keyboard.press('g')
    await expect(row(list, 'Go to settings').locator('kbd')).toHaveText('G')
    await page.keyboard.press('Backspace')
    await expect(row(list, 'Go to settings')).toContainText('Press keys')
    await page.keyboard.press('Backspace')
    await expect(status).toHaveText('Go to settings cleared')
    await expect(row(list, 'Go to settings')).toContainText('No shortcut')

    await row(list, 'Go to inbox').getByRole('button', { name: 'Edit' }).click()
    await page.keyboard.press('Escape')
    await expect(status).toHaveText('Go to inbox unchanged')
    await expect(row(list, 'Go to inbox').locator('kbd')).toHaveText('G I')
  })

  test('saves on its own at maxSteps, and on Enter before it', async ({
    page,
    openExample,
  }) => {
    await openExample(example)
    const maxSteps = section(page, 'Max steps')
    const status = maxSteps.getByRole('status')

    await maxSteps.getByRole('button', { name: 'Record' }).click()
    await pressEach(page, ['g', 'h'])
    await expect(status).toHaveText('Recorded G H')

    await maxSteps.getByRole('button', { name: 'Record' }).click()
    await pressEach(page, ['g', 'Enter'])
    await expect(status).toHaveText('Recorded G')
  })

  test("records Enter as a step with commitKeys: 'none'", async ({
    page,
    openExample,
  }) => {
    await openExample(example)
    const commit = section(page, 'Commit keys')
    const status = commit.getByRole('status')
    const done = commit.getByRole('button', { name: 'Done' })

    await commit
      .getByRole('button', { name: "Record (commitKeys: 'enter')" })
      .click()
    await pressEach(page, ['g', 'Enter'])
    await expect(status).toHaveText('Recorded G')

    await expect(done).toBeDisabled()
    await commit
      .getByRole('button', { name: "Record (commitKeys: 'none')" })
      .click()
    await pressEach(page, ['g', 'Enter'])
    await expect(status).toHaveText('Recording')
    // Enter shows as ↵ on every platform.
    await expect(commit.locator('kbd').last()).toHaveText('G ↵')
    await done.click()
    await expect(status).toHaveText('Recorded G Enter')
  })

  test('saves one second after the last chord', async ({
    page,
    openExample,
  }) => {
    await page.clock.install()
    await openExample(example)
    const idle = section(page, 'Idle timeout')
    const status = idle.getByRole('status')

    await idle.getByRole('button', { name: 'Record' }).click()
    // The page's clock stays paused, so the idle timer runs only as far as
    // the test moves it. runFor also runs the frameworks' render timers.
    await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 1000)
    await pressEach(page, ['g', 'h'])
    await page.clock.runFor(900)
    await expect(status).toHaveText('Recording')
    await page.clock.runFor(200)
    await expect(status).toHaveText('Recorded G H')
    await page.clock.resume()
  })

  test('rejects a single chord without a modifier and keeps its steps', async ({
    page,
    openExample,
  }) => {
    await openExample(example)
    const validation = section(page, 'Validation')
    const status = validation.getByRole('status')

    await validation.getByRole('button', { name: 'Record' }).click()
    await pressEach(page, ['g', 'Enter'])
    await expect(status).toHaveText(
      'Rejected: A single chord needs a modifier.',
    )
    await pressEach(page, ['h', 'Enter'])
    await expect(status).toHaveText('Recorded G H')
  })

  test('rejects chords and sequences that share a prefix with the list', async ({
    page,
    openExample,
  }) => {
    await openExample(example)
    const conflicts = section(page, 'Conflicts')
    const status = conflicts.getByRole('status')
    const record = conflicts.getByRole('button', { name: 'Record' })

    await record.click()
    await pressEach(page, ['g', 'Enter'])
    await expect(status).toHaveText(
      'Rejected: G is used by Go to inbox, Go to settings',
    )
    await page.keyboard.press('Escape')
    await expect(status).toHaveText('Cancelled')

    await record.click()
    await pressEach(page, ['g', 'i', 'Enter'])
    await expect(status).toHaveText('Rejected: G I is used by Go to inbox')
    await page.keyboard.press('Escape')

    await record.click()
    await pressEach(page, ['g', 'h', 'Enter'])
    await expect(status).toHaveText('Recorded G H')
  })
})
