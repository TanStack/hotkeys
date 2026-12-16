import { expect, forEachExample, section, test } from './fixtures'

// useHotkeys, createHotkeys, injectHotkeys, and their equivalents: a list of
// hotkeys in one call.
forEachExample('hotkeys', (example) => {
  test('registers every hotkey in the list', async ({ page, openExample }) => {
    await openExample(example)
    const status = section(page, 'Register multiple hotkeys').getByRole(
      'status',
    )

    await page.keyboard.press('Shift+S')
    await page.keyboard.press('Shift+U')
    await page.keyboard.press('Shift+U')
    await page.keyboard.press('Shift+R')
    await expect(status).toHaveText('Save: 1, Undo: 2, Redo: 1')
  })

  test('keeps the options of a definition from defineHotkeyEntry', async ({
    page,
    openExample,
  }) => {
    await openExample(example)
    const status = section(
      page,
      'Check one definition with defineHotkeyEntry',
    ).getByRole('status')

    await expect(status).toHaveText('Pins: 0')
    // `requireReset`: the auto-repeats while Shift+P is held don't count.
    await page.keyboard.down('Shift')
    await page.keyboard.down('P')
    await page.keyboard.down('P')
    await page.keyboard.up('P')
    await page.keyboard.up('Shift')
    await expect(status).toHaveText('Pins: 1, modifiers: Shift')

    await page.keyboard.press('Shift+P')
    await expect(status).toHaveText('Pins: 2, modifiers: Shift')
    await page.keyboard.press('Shift+O')
    await expect(status).toHaveText('Pins: 0')
  })

  test("applies shared options unless an item's own options override them", async ({
    page,
    openExample,
  }) => {
    await openExample(example)
    const shared = section(page, 'Share options')
    const status = shared.getByRole('status')

    await page.keyboard.press('Alt+KeyJ')
    await page.keyboard.press('Alt+KeyK')
    await page.keyboard.press('Alt+KeyL')
    await expect(status).toHaveText('Action A: 1, Action B: 1, Action C: 1')

    await shared
      .getByRole('checkbox', { name: 'Enable shared hotkeys' })
      .uncheck()
    await page.keyboard.press('Alt+KeyJ')
    await page.keyboard.press('Alt+KeyK')
    await page.keyboard.press('Alt+KeyL')
    await expect(status).toHaveText('Action A: 1, Action B: 1, Action C: 2')
  })

  test('adds, validates, and removes hotkeys in a list built from data', async ({
    page,
    openExample,
  }) => {
    await openExample(example)
    const list = section(page, 'Build the list from data')
    const status = list.getByRole('status')
    const hotkeyField = list.getByRole('textbox', { name: 'Hotkey' })
    const nameField = list.getByRole('textbox', { name: 'Name' })
    const add = list.getByRole('button', { name: 'Add' })
    const item = (name: string) =>
      list.getByRole('listitem').filter({ hasText: name })

    await page.keyboard.press('Shift+B')
    await expect(item('Action 2')).toContainText('Fired 1')

    await hotkeyField.fill('Shift+D')
    await add.click()
    await expect(status).toHaveText('Enter a name.')

    await nameField.fill('Action 4')
    await hotkeyField.fill('escape')
    await add.click()
    await expect(status).toHaveText(
      'Unknown key escape. Key names are case-sensitive.',
    )

    await hotkeyField.fill('Shift+A')
    await add.click()
    await expect(status).toHaveText('Already used by Action 1.')

    await hotkeyField.fill('Shift+D')
    await add.click()
    await expect(status).toHaveText('Added Action 4.')
    await expect(list.getByRole('listitem')).toHaveCount(4)

    await page.locator('h1').click()
    await page.keyboard.press('Shift+D')
    await expect(item('Action 4')).toContainText('Fired 1')

    const registered = section(page, 'List the registrations').getByRole(
      'status',
    )
    await expect(registered).toHaveText('12 hotkeys registered')
    await item('Action 4').getByRole('button', { name: 'Remove' }).click()
    await expect(list.getByRole('listitem')).toHaveCount(3)
    // Removing the item unregisters its hotkey.
    await expect(registered).toHaveText('11 hotkeys registered')
  })

  test('lists every registration with its name, status, and count', async ({
    page,
    openExample,
  }) => {
    const { mac } = await openExample(example)
    const registrations = section(page, 'List the registrations')
    const row = (name: string) =>
      registrations.getByRole('row').filter({
        has: page.getByRole('cell', { name, exact: true }),
      })

    await expect(registrations.getByRole('status')).toHaveText(
      '11 hotkeys registered',
    )
    await expect(row('Save').getByRole('cell')).toHaveText([
      mac ? '⇧ S' : 'Shift+S',
      'Save',
      'active',
      '0',
    ])

    await page.keyboard.press('Shift+S')
    await page.keyboard.press('Shift+S')
    await expect(row('Save').getByRole('cell').last()).toHaveText('2')

    // Disabled by the shared options above, but still registered.
    await page
      .getByRole('checkbox', { name: 'Enable shared hotkeys' })
      .uncheck()
    await expect(row('Action A')).toContainText('disabled')
    await expect(row('Action C')).not.toContainText('disabled')

    await section(page, 'Build the list from data')
      .getByRole('listitem')
      .filter({ hasText: 'Action 1' })
      .getByRole('button', { name: 'Remove' })
      .click()
    await expect(registrations.getByRole('status')).toHaveText(
      '10 hotkeys registered',
    )
  })
})
