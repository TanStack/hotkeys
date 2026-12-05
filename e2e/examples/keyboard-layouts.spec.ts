import { expect, forEachExample, section, test } from './fixtures'

// Playwright's keyboard types on a US layout, so these tests press only keys
// that every layout has. Presses through the German layout belong in the X11
// layout suite.
forEachExample('keyboard-layouts', (example) => {
  test('labels the German keys for the platform', async ({
    page,
    openExample,
  }) => {
    const { mac } = await openExample(example)
    const german = section(page, 'German keys')

    await expect(german.locator('kbd')).toHaveText([
      mac ? '⌘ Ö' : 'Ctrl+Ö',
      mac ? '⇧ ⌘ Ä' : 'Ctrl+Shift+Ä',
      'ß',
      '§',
    ])
    await expect(german.getByRole('status')).toHaveText('Last fired: none')
  })

  test('fires the keys that every layout has', async ({
    page,
    openExample,
  }) => {
    const { mod, mac } = await openExample(example)
    const everyLayout = section(page, 'Keys on every layout')
    const status = everyLayout.getByRole('status')

    await expect(everyLayout.locator('kbd')).toHaveText([
      mac ? '⌘ K' : 'Ctrl+K',
      mac ? '⌘ ↵' : 'Ctrl+↵',
      'Esc',
    ])

    await page.keyboard.press(`${mod}+k`)
    await expect(status).toHaveText('Last fired: Open command palette')
    await page.keyboard.press(`${mod}+Enter`)
    await expect(status).toHaveText('Last fired: Send')
    await page.keyboard.press('Escape')
    await expect(status).toHaveText('Last fired: Dismiss')
  })

  test('matches physical keys by position', async ({ page, openExample }) => {
    const { mod, mac } = await openExample(example)
    const physical = section(page, 'Physical keys')
    const status = physical.getByRole('status')

    await expect(physical.locator('kbd')).toHaveText([
      'W',
      'A',
      'S',
      'D',
      mac ? '⌘ Z' : 'Ctrl+Z',
    ])

    await page.keyboard.press('w')
    await expect(status).toHaveText('Last fired: Move up')
    await page.keyboard.press('a')
    await expect(status).toHaveText('Last fired: Move left')
    await page.keyboard.press('s')
    await expect(status).toHaveText('Last fired: Move down')
    await page.keyboard.press('d')
    await expect(status).toHaveText('Last fired: Move right')
    await page.keyboard.press(`${mod}+z`)
    await expect(status).toHaveText('Last fired: Undo')
  })

  test('shows the top letter row of the layout', async ({
    page,
    openExample,
  }) => {
    await openExample(example)

    // Chromium reads the layout map, which the fixture pins to US, and the
    // others fall back to US.
    await expect(
      section(page, 'On-screen keyboard').getByRole('status'),
    ).toHaveText('Top row: Q W E R T Y U I O P')
  })

  test('labels physical keys with a supplied layout', async ({
    page,
    openExample,
  }) => {
    const { mac } = await openExample(example)
    const own = section(page, 'Supply your own layout')
    const status = own.getByRole('status')
    const layout = own.getByRole('combobox', { name: 'Keyboard layout' })

    await expect(status).toHaveText(
      `Move: W A S D. Undo: ${mac ? '⌘ Z' : 'Ctrl+Z'}`,
    )
    await layout.selectOption({ label: 'French AZERTY' })
    await expect(status).toHaveText(
      `Move: Z Q S D. Undo: ${mac ? '⌘ W' : 'Ctrl+W'}`,
    )
    await layout.selectOption({ label: 'German QWERTZ' })
    await expect(status).toHaveText(
      `Move: W A S D. Undo: ${mac ? '⌘ Y' : 'Ctrl+Y'}`,
    )
  })
})
