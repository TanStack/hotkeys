import { expect, forEachExample, section, settle, test } from './fixtures'
import type { Page } from '@playwright/test'

/** A row of the "Change hotkeys" table, by its action name. */
function settingsRow(page: Page, name: string) {
  return section(page, 'Change hotkeys')
    .getByRole('row')
    .filter({ has: page.getByRole('rowheader', { name, exact: true }) })
}

// App hotkeys: hotkeys declared once by id, registered by id, listed, and
// changed by the user.
forEachExample('app-hotkeys', (example) => {
  test('fires app hotkeys registered by id', async ({ page, openExample }) => {
    const { mod, mac } = await openExample(example)
    const actions = section(page, 'Register app hotkeys')
    const status = actions.getByRole('status')

    await expect(actions.getByRole('listitem')).toHaveText([
      `Save: ${mac ? '⌘ S' : 'Ctrl+S'}`,
      'Go to inbox: G I',
      'Archive: Unassigned',
    ])
    await expect(status).toHaveText('No action yet')

    await page.keyboard.press(`${mod}+s`)
    await expect(status).toHaveText('Last action: Save')
    await page.keyboard.press('g')
    await page.keyboard.press('i')
    await expect(status).toHaveText('Last action: Go to inbox')
  })

  test('reads an enabled getter on each key press', async ({
    page,
    openExample,
  }) => {
    const { mod } = await openExample(example)
    const publisher = section(page, 'Enabled getter and call-site meta')
    const status = publisher.getByRole('status')
    const note = publisher.getByRole('textbox', { name: 'Note' })

    await note.click()
    await page.keyboard.press(`${mod}+Enter`)
    await settle(page)
    await expect(status).toHaveText('Nothing published')

    await note.fill('Hello')
    await page.keyboard.press(`${mod}+Enter`)
    await expect(status).toHaveText('Published: Hello')
    // The hotkey prevents the new line.
    await expect(note).toHaveValue('Hello')
  })

  test('runs registrations from buttons with trigger()', async ({
    page,
    openExample,
  }) => {
    await openExample(example)
    const toolbar = section(page, 'Run actions without a key press')
    const status = toolbar.getByRole('status')

    // Archive has no hotkey, so nothing registers it. Publish shows its
    // call-site name.
    await expect(toolbar.getByRole('button')).toHaveCount(3)
    await expect(toolbar.getByRole('button', { name: 'Archive' })).toHaveCount(
      0,
    )

    await toolbar.getByRole('button', { name: 'Publish note' }).click()
    await expect(status).toHaveText('Not run: Publish note')

    await toolbar.getByRole('button', { name: 'Save' }).click()
    await expect(status).toHaveText('Ran: Save')
    await expect(
      section(page, 'Register app hotkeys').getByRole('status'),
    ).toHaveText('Last action: Save')

    await section(page, 'Enabled getter and call-site meta')
      .getByRole('textbox', { name: 'Note' })
      .fill('Draft')
    await toolbar.getByRole('button', { name: 'Publish note' }).click()
    await expect(status).toHaveText('Ran: Publish note')
    await expect(
      section(page, 'Enabled getter and call-site meta').getByRole('status'),
    ).toHaveText('Published: Draft')
  })

  test('lists every app hotkey in the cheat sheet, mounted or not', async ({
    page,
    openExample,
  }) => {
    const { mac } = await openExample(example)
    const sheet = section(page, 'Cheat sheet')

    await expect(sheet.getByRole('heading', { level: 3 })).toHaveText([
      'Document',
      'Navigation',
    ])
    // Publish keeps its declared name. Only its registration has the
    // call-site name.
    await expect(sheet.getByRole('listitem')).toContainText([
      'Save:',
      'Publish:',
      'Archive:',
      'Go to inbox:',
    ])
    await expect(sheet.locator('li kbd')).toHaveText([
      mac ? '⌘ S' : 'Ctrl+S',
      mac ? '⌘ ↵' : 'Ctrl+↵',
      'Unassigned',
      'G I',
    ])
    await expect(sheet.locator('li small')).toHaveText([
      'Saves the note',
      'Works only while the note has text',
      'No default hotkey',
      'Press G, then I',
    ])
    await expect(sheet.getByRole('status')).toHaveText('Customized: 0 of 4')
  })

  test('changes, rejects, clears, and resets hotkeys, and keeps changes after a reload', async ({
    page,
    openExample,
  }) => {
    const { mod, mac } = await openExample(example)
    const settings = section(page, 'Change hotkeys')
    const status = settings.getByRole('status')
    const lastAction = section(page, 'Register app hotkeys').getByRole('status')
    const customized = section(page, 'Cheat sheet').getByRole('status')
    const saveRow = settingsRow(page, 'Save')

    // Assign the action that has no default.
    await settingsRow(page, 'Archive')
      .getByRole('button', { name: 'Change' })
      .click()
    await expect(status).toHaveText('Recording Archive: press keys, then Enter')
    await page.keyboard.press(`${mod}+j`)
    await page.keyboard.press('Enter')
    await expect(status).toHaveText('Changed Archive')
    await expect(settingsRow(page, 'Archive').locator('kbd')).toHaveText(
      mac ? '⌘ J' : 'Ctrl+J',
    )
    await page.keyboard.press(`${mod}+j`)
    await expect(lastAction).toHaveText('Last action: Archive')
    await expect(customized).toHaveText('Customized: 1 of 4')

    // A hotkey another action uses is rejected, and the recording stays open.
    await saveRow.getByRole('button', { name: 'Change' }).click()
    await page.keyboard.press(`${mod}+Enter`)
    await page.keyboard.press('Enter')
    await expect(status).toHaveText('Not changed: used by Publish')
    await page.keyboard.press('Escape')
    await expect(status).toHaveText('Recording cancelled')

    // Backspace with nothing recorded unassigns the hotkey.
    await saveRow.getByRole('button', { name: 'Change' }).click()
    await page.keyboard.press('Backspace')
    await expect(status).toHaveText('Unassigned Save')
    await expect(saveRow.locator('kbd')).toHaveText('Unassigned')
    await page.keyboard.press(`${mod}+s`)
    await settle(page)
    await expect(lastAction).toHaveText('Last action: Archive')

    // Changes are saved to localStorage.
    await page.reload()
    await expect(customized).toHaveText('Customized: 2 of 4')
    await expect(saveRow.locator('kbd')).toHaveText('Unassigned')
    await expect(section(page, 'Cheat sheet')).toContainText(
      `Archive: ${mac ? '⌘ J' : 'Ctrl+J'} (custom)`,
    )

    await saveRow.getByRole('button', { name: 'Reset' }).click()
    await expect(status).toHaveText('Reset Save')
    await expect(saveRow.locator('kbd')).toHaveText(mac ? '⌘ S' : 'Ctrl+S')
    await page.keyboard.press(`${mod}+s`)
    await expect(lastAction).toHaveText('Last action: Save')

    await settings.getByRole('button', { name: 'Reset all' }).click()
    await expect(status).toHaveText('Reset all hotkeys')
    await expect(customized).toHaveText('Customized: 0 of 4')
    await page.reload()
    await expect(settingsRow(page, 'Archive').locator('kbd')).toHaveText(
      'Unassigned',
    )
  })
})
