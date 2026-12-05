import { expect, forEachExample, section, settle, test } from './fixtures'
import type { Locator } from '@playwright/test'

/** The shortcut list row for `name`. */
function row(list: Locator, name: string): Locator {
  return list
    .getByRole('listitem')
    .filter({ has: list.page().getByText(name, { exact: true }) })
}

// useHotkeyRecorder, createHotkeyRecorder, injectHotkeyRecorder, and their
// equivalents: one recorder option per section.
forEachExample('hotkey-recorder', (example) => {
  test('records, cancels, and clears a shortcut in the list', async ({
    page,
    openExample,
  }) => {
    const { mod, mac } = await openExample(example)
    const list = section(page, 'Shortcut list')
    const status = list.getByRole('status')

    await expect(row(list, 'Save').locator('kbd')).toHaveText(
      mac ? '⌘ S' : 'Ctrl+S',
    )
    await page.keyboard.press(`${mod}+s`)
    await expect(status).toHaveText('Ran Save')

    await row(list, 'Save').getByRole('button', { name: 'Edit' }).click()
    await expect(status).toHaveText('Recording Save')
    await expect(row(list, 'Save')).toContainText('Press keys')
    await page.keyboard.press(`${mod}+j`)
    await expect(status).toHaveText('Save is now Mod+J')
    await expect(row(list, 'Save').locator('kbd')).toHaveText(
      mac ? '⌘ J' : 'Ctrl+J',
    )
    // The list re-registers Save on the recorded chord.
    await page.keyboard.press(`${mod}+s`)
    await settle(page)
    await expect(status).toHaveText('Save is now Mod+J')
    await page.keyboard.press(`${mod}+j`)
    await expect(status).toHaveText('Ran Save')

    await row(list, 'Open').getByRole('button', { name: 'Edit' }).click()
    await page.keyboard.press('Escape')
    await expect(status).toHaveText('Open unchanged')
    await expect(row(list, 'Open').locator('kbd')).toHaveText(
      mac ? '⌘ O' : 'Ctrl+O',
    )

    await row(list, 'Toggle sidebar')
      .getByRole('button', { name: 'Edit' })
      .click()
    await page.keyboard.press('Backspace')
    await expect(status).toHaveText('Toggle sidebar cleared')
    await expect(row(list, 'Toggle sidebar')).toContainText('No shortcut')
  })

  test('rejects a chord without a modifier and keeps recording', async ({
    page,
    openExample,
  }) => {
    const { mod } = await openExample(example)
    const validation = section(page, 'Validation')
    const status = validation.getByRole('status')

    await validation.getByRole('button', { name: 'Record' }).click()
    await expect(status).toHaveText('Recording')
    await page.keyboard.press('k')
    await expect(status).toHaveText(
      'Rejected: Include a modifier, such as Mod or Alt.',
    )
    await page.keyboard.press(`${mod}+Shift+k`)
    await expect(status).toHaveText('Recorded Mod+Shift+K')
  })

  test('rejects chords that mounted hotkeys already use', async ({
    page,
    openExample,
  }) => {
    const { mod } = await openExample(example)
    const conflicts = section(page, 'Conflicts')
    const status = conflicts.getByRole('status')

    await page.keyboard.press(`${mod}+k`)
    await expect(status).toHaveText('Ran Command palette')

    await conflicts.getByRole('button', { name: 'Record' }).click()
    await page.keyboard.press(`${mod}+k`)
    await expect(status).toHaveText(
      'Rejected: Mod+K is used by Command palette',
    )
    await page.keyboard.press(`${mod}+s`)
    await expect(status).toHaveText('Rejected: Mod+S is used by Save')
    await page.keyboard.press(`${mod}+j`)
    await expect(status).toHaveText('Recorded Mod+J')
  })

  test('records the typed key or the key position', async ({
    page,
    openExample,
  }) => {
    await openExample(example)
    const recordBy = section(page, 'Record by')
    const status = recordBy.getByRole('status')

    await recordBy.getByRole('button', { name: 'Record what it types' }).click()
    await page.keyboard.press('Shift+Slash')
    await expect(status).toHaveText('Recorded ?')

    await recordBy.getByRole('button', { name: 'Record key position' }).click()
    await page.keyboard.press('Shift+Slash')
    await expect(status).toHaveText('Recorded Shift+[Slash]')
  })

  test('cancels when the window loses focus, unless cancelOnBlur is false', async ({
    page,
    openExample,
  }) => {
    const { mod } = await openExample(example)
    const blur = section(page, 'Cancel on blur')
    const status = blur.getByRole('status')
    // Playwright pages keep focus, so send the window's blur event directly.
    const blurWindow = () =>
      page.evaluate(() => window.dispatchEvent(new FocusEvent('blur')))

    await blur.getByRole('button', { name: 'Record (default)' }).click()
    await expect(status).toHaveText('Recording')
    await blurWindow()
    await expect(status).toHaveText('Cancelled')

    await blur
      .getByRole('button', { name: 'Record (cancelOnBlur: false)' })
      .click()
    await expect(status).toHaveText('Recording')
    await blurWindow()
    await page.keyboard.press(`${mod}+j`)
    await expect(status).toHaveText('Recorded Mod+J')
  })

  test('cancels on Tab by default, and records it with recordTab', async ({
    page,
    openExample,
  }) => {
    await openExample(example)
    const tab = section(page, 'Record Tab')
    const status = tab.getByRole('status')

    await tab.getByRole('button', { name: 'Record (default)' }).click()
    await page.keyboard.press('Tab')
    await expect(status).toHaveText('Cancelled')

    await tab.getByRole('button', { name: 'Record (recordTab: true)' }).click()
    await page.keyboard.press('Tab')
    await expect(status).toHaveText('Recorded Tab')

    await tab.getByRole('button', { name: 'Record (recordTab: true)' }).click()
    await page.keyboard.press('Escape')
    await expect(status).toHaveText('Cancelled')
  })
})
