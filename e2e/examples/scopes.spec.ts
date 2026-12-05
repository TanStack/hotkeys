import { expect, forEachExample, section, settle, test } from './fixtures'

// Hotkey scopes: providers, or each framework's equivalent, that group the
// hotkeys inside them.
forEachExample('scopes', (example) => {
  test('fires a global hotkey', async ({ page, openExample }) => {
    await openExample(example)
    const status = section(page, 'Global scope').getByRole('status')

    await page.keyboard.press('Alt+KeyH')
    await expect(status).toHaveText('Help opened 1 time')
    await page.keyboard.press('Alt+KeyH')
    await expect(status).toHaveText('Help opened 2 times')
  })

  test('fires a hotkey in its own scope', async ({ page, openExample }) => {
    const { mod } = await openExample(example)
    const status = section(page, 'Command palette').getByRole('status')

    await page.keyboard.press(`${mod}+k`)
    await expect(status).toHaveText('Palette opened 1 time')
  })

  test('runs the nested scope instead of its parent while it is mounted', async ({
    page,
    openExample,
  }) => {
    const { mod } = await openExample(example)
    const nested = section(page, 'Nested scopes')
    const status = nested.getByRole('status')

    await page.keyboard.press(`${mod}+s`)
    await expect(status).toHaveText('Document saves: 0. Comments posted: 1.')

    await nested.getByRole('checkbox', { name: 'Show comment box' }).uncheck()
    await expect(nested.getByText('Comment box', { exact: true })).toBeHidden()
    await page.keyboard.press(`${mod}+s`)
    await expect(status).toHaveText('Document saves: 1. Comments posted: 1.')
  })

  test('fires the hotkey only in the enabled scope', async ({
    page,
    openExample,
  }) => {
    await openExample(example)
    const folders = section(page, 'Enabled scopes')
    const status = folders.getByRole('status')

    await page.keyboard.press('Alt+KeyN')
    await expect(status).toHaveText(
      'Selected: Inbox. Items: Inbox 1, Archive 0, Spam 0',
    )

    await page.keyboard.press('Alt+KeyA')
    await page.keyboard.press('Alt+KeyN')
    await page.keyboard.press('Alt+KeyN')
    await expect(status).toHaveText(
      'Selected: Archive. Items: Inbox 1, Archive 2, Spam 0',
    )

    await folders.getByRole('button', { name: /^Spam/ }).click()
    await expect(
      folders.getByRole('button', { name: /^Spam/ }),
    ).toHaveAttribute('aria-pressed', 'true')
    await page.keyboard.press('Alt+KeyN')
    await expect(status).toHaveText(
      'Selected: Spam. Items: Inbox 1, Archive 2, Spam 1',
    )
  })

  test('suspends every scope but its own, its children, and the allowed ones while the exclusive dialog is open', async ({
    page,
    openExample,
  }) => {
    const { mod } = await openExample(example)
    const exclusive = section(page, 'Exclusive scopes')
    const status = exclusive.getByRole('status')
    const dialog = page.getByRole('dialog', { name: 'Edit settings' })
    const help = section(page, 'Global scope').getByRole('status')
    const palette = section(page, 'Command palette').getByRole('status')
    const documentSaves = section(page, 'Nested scopes').getByRole('status')
    const folders = section(page, 'Enabled scopes').getByRole('status')

    await page.keyboard.press('Alt+KeyO')
    await expect(dialog).toBeVisible()
    await expect(status).toHaveText('Dialog is open. Saved 0 times.')

    // `global` isn't allowed by default, and `palette` is.
    await page.keyboard.press('Alt+KeyH')
    await page.keyboard.press(`${mod}+k`)
    await expect(palette).toHaveText('Palette opened 1 time')
    await expect(help).toHaveText('Help opened 0 times')

    // The dialog's nested scope gets Alt+N, and the folders don't.
    await page.keyboard.press('Alt+KeyN')
    await expect(dialog).toContainText('Step 2 of 3')
    await expect(folders).toHaveText(
      'Selected: Inbox. Items: Inbox 0, Archive 0, Spam 0',
    )

    // The dialog's Mod+S runs, and the document's and the comments' don't.
    await page.keyboard.press(`${mod}+s`)
    await expect(dialog).toBeHidden()
    await expect(status).toHaveText('Dialog is closed. Saved 1 time.')
    await expect(documentSaves).toHaveText(
      'Document saves: 0. Comments posted: 0.',
    )

    // Allow `global`, stop allowing `palette`, and close with Escape.
    await exclusive.getByRole('checkbox', { name: 'global' }).check()
    await exclusive.getByRole('checkbox', { name: 'palette' }).uncheck()
    await exclusive.getByRole('button', { name: /^Open dialog/ }).click()
    await expect(dialog).toBeVisible()
    await page.keyboard.press('Alt+KeyH')
    await page.keyboard.press(`${mod}+k`)
    await settle(page)
    await expect(help).toHaveText('Help opened 1 time')
    await expect(palette).toHaveText('Palette opened 1 time')

    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(status).toHaveText('Dialog is closed. Saved 1 time.')

    // Every scope is active again.
    await page.keyboard.press('Alt+KeyN')
    await expect(folders).toHaveText(
      'Selected: Inbox. Items: Inbox 1, Archive 0, Spam 0',
    )
  })

  test("shows the manager's scope state", async ({ page, openExample }) => {
    await openExample(example)
    const state = section(page, 'Scope state').getByRole('status')
    const nested = section(page, 'Nested scopes')

    await expect(state).toContainText(
      'Active: comments, document, inbox, mail, palette, settings',
    )
    await expect(state).toContainText('Exclusive: none')
    await expect(state).toContainText('Allowed: none')
    await expect(state).toContainText('Suspended: none')

    await nested.getByRole('checkbox', { name: 'Show comment box' }).uncheck()
    await expect(state).toContainText(
      'Active: document, inbox, mail, palette, settings',
    )

    await page.keyboard.press('Alt+KeyO')
    await expect(state).toContainText(
      'Active: dialog, dialog-steps, document, inbox, mail, palette, settings',
    )
    await expect(state).toContainText('Exclusive: dialog')
    await expect(state).toContainText('Allowed: palette')
    await expect(state).toContainText(
      'Suspended: document, global, inbox, mail, settings',
    )

    await page.keyboard.press('Escape')
    await expect(state).toContainText('Exclusive: none')
    await expect(state).toContainText('Suspended: none')
  })
})
