import { expect, forEachExample, section, test } from './fixtures'

// useHeldKeys, createHeldKeys, injectHeldKeys, HeldKeysController and
// getHeldKeys, with the held key codes and hotkey hints built on them.
forEachExample('held-keys', (example) => {
  test('lists the held keys in press order', async ({ page, openExample }) => {
    await openExample(example)
    const status = section(page, 'Held keys').getByRole('status')

    await expect(status).toHaveText('No keys held')
    await page.keyboard.down('Shift')
    await page.keyboard.down('Control')
    await page.keyboard.down('a')
    await expect(status).toHaveText('Held: Shift + Control + A')

    await page.keyboard.up('Control')
    await expect(status).toHaveText('Held: Shift + A')
    await page.keyboard.up('a')
    await page.keyboard.up('Shift')
    await expect(status).toHaveText('No keys held')
  })

  test('shows the physical code of each held key', async ({
    page,
    openExample,
  }) => {
    await openExample(example)
    const status = section(page, 'Held key codes').getByRole('status')

    await page.keyboard.down('ShiftRight')
    await page.keyboard.down('a')
    await expect(status).toHaveText('Shift: ShiftRight, A: KeyA')
    await page.keyboard.up('a')
    await page.keyboard.up('ShiftRight')
    await expect(status).toHaveText('No keys held')

    await page.keyboard.down('ShiftLeft')
    await expect(status).toHaveText('Shift: ShiftLeft')
    await page.keyboard.up('ShiftLeft')
  })

  test('shows hotkey hints while their modifiers are held', async ({
    page,
    openExample,
  }) => {
    const { mod } = await openExample(example)
    const hints = section(page, 'Hotkey hints')
    const status = hints.getByRole('status')

    await expect(status).toHaveText('Hints shown: none')

    await page.keyboard.down(mod)
    await expect(status).toHaveText('Hints shown: Save, Bold, Export')
    // Archive is exact: it needs Mod and Shift together. Save and Bold don't
    // use Shift, so holding it hides them.
    await page.keyboard.down('Shift')
    await expect(status).toHaveText('Hints shown: Export, Archive')
    await page.keyboard.up(mod)
    await expect(status).toHaveText('Hints shown: Export')
    await page.keyboard.up('Shift')
    await expect(status).toHaveText('Hints shown: none')

    // A disabled hotkey has no hint.
    await hints.getByRole('checkbox', { name: 'Enable Bold' }).uncheck()
    await page.keyboard.down(mod)
    await expect(status).toHaveText('Hints shown: Save, Export')
    await page.keyboard.up(mod)

    await page.keyboard.press(`${mod}+s`)
    await expect(hints).toContainText('Last action: Save')
  })

  test('records the most keys held at once', async ({ page, openExample }) => {
    await openExample(example)
    const recent = section(page, 'Recent combinations')
    const status = recent.getByRole('status')

    await expect(status).toHaveText('Recorded 0 combinations')
    await page.keyboard.down('Shift')
    await page.keyboard.down('Control')
    await page.keyboard.down('a')
    // The example reads the held keys when the framework renders them, as a
    // person holding keys gives it time to. Released at machine speed, the
    // keys could be gone before the render that sees all three.
    await expect(section(page, 'Held keys').getByRole('status')).toHaveText(
      'Held: Shift + Control + A',
    )
    await page.keyboard.up('a')
    await page.keyboard.up('Control')
    await page.keyboard.up('Shift')
    await expect(status).toHaveText('Recorded 1 combination')
    await expect(recent.getByRole('listitem')).toHaveText([
      'Shift + Control + A',
    ])

    await recent.getByRole('button', { name: 'Clear history' }).click()
    await expect(status).toHaveText('Recorded 0 combinations')
    await expect(recent.getByRole('listitem')).toHaveCount(0)
  })
})
