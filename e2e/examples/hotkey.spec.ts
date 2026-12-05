import { expect, forEachExample, section, settle, test } from './fixtures'

// useHotkey, createHotkey, injectHotkey, and their equivalents: one hotkey
// per call, and one section for each of its options.
forEachExample('hotkey', (example) => {
  test('fires chords written as strings and as objects', async ({
    page,
    openExample,
  }) => {
    const { mod, mac } = await openExample(example)
    const chords = section(page, 'Chords as strings and objects')
    const status = chords.getByRole('status')
    const modName = mac ? 'Meta' : 'Control'

    await expect(chords.locator('kbd').first()).toHaveText(
      mac ? '⌘ S' : 'Ctrl+S',
    )

    await page.keyboard.press(`${mod}+s`)
    await expect(status).toHaveText(`Last fired: Mod+S (modifiers: ${modName})`)
    await page.keyboard.press('F2')
    await expect(status).toHaveText('Last fired: F2 (modifiers: none)')
    await page.keyboard.press('Alt+ArrowUp')
    await expect(status).toHaveText('Last fired: Alt+ArrowUp (modifiers: Alt)')
    await page.keyboard.press('Escape')
    await expect(status).toHaveText('Last fired: Escape (modifiers: none)')
    // Registered as `{ key: 'S', mod: true, shift: true }`
    await page.keyboard.press(`${mod}+Shift+s`)
    // Modifiers come in the order Control, Alt, Shift, Meta.
    await expect(status).toHaveText(
      `Last fired: Mod+Shift+S (modifiers: ${mac ? 'Shift+Meta' : 'Control+Shift'})`,
    )
  })

  test('fires once while the chord is held', async ({ page, openExample }) => {
    const { mod } = await openExample(example)
    const status = section(page, 'Fire once while held').getByRole('status')

    await page.keyboard.down(mod)
    await page.keyboard.down('k')
    // A second keydown without a keyup is an auto-repeat.
    await page.keyboard.down('k')
    await page.keyboard.down('k')
    await page.keyboard.up('k')
    await page.keyboard.up(mod)
    await expect(status).toHaveText('Mod+K: 1')

    await page.keyboard.press(`${mod}+k`)
    await expect(status).toHaveText('Mod+K: 2')
  })

  test('shows the preview on keydown and hides it on keyup', async ({
    page,
    openExample,
  }) => {
    const { mod } = await openExample(example)
    const status = section(page, 'Fire on key release').getByRole('status')

    await expect(status).toHaveText('Preview hidden')
    await page.keyboard.down(mod)
    await page.keyboard.down('p')
    await expect(status).toHaveText('Preview shown')
    await page.keyboard.up('p')
    await expect(status).toHaveText('Preview hidden')
    await page.keyboard.up(mod)
  })

  test('turns hotkeys off from state and from a function', async ({
    page,
    openExample,
  }) => {
    const { mod } = await openExample(example)
    const toggles = section(page, 'Turn hotkeys on and off')
    const status = toggles.getByRole('status')

    await page.keyboard.press(`${mod}+e`)
    await page.keyboard.press(`${mod}+g`)
    await expect(status).toHaveText('Mod+E: 1, Mod+G: 1')

    await toggles.getByRole('checkbox', { name: 'Enable Mod+E' }).uncheck()
    await toggles.getByRole('checkbox', { name: 'Enable Mod+G' }).uncheck()
    await page.keyboard.press(`${mod}+e`)
    await page.keyboard.press(`${mod}+g`)
    await expect(status).toHaveText('Mod+E: 1, Mod+G: 1')

    await toggles.getByRole('checkbox', { name: 'Enable Mod+E' }).check()
    await toggles.getByRole('checkbox', { name: 'Enable Mod+G' }).check()
    await page.keyboard.press(`${mod}+e`)
    await page.keyboard.press(`${mod}+g`)
    await expect(status).toHaveText('Mod+E: 2, Mod+G: 2')
  })

  test('fires a targeted hotkey only in its element, including one that mounts later', async ({
    page,
    openExample,
  }) => {
    await openExample(example)
    const targets = section(page, 'Listen on one element')
    const status = targets.getByRole('status')

    await page.keyboard.press('Enter')
    await expect(status).toHaveText('Panel: 0, drawer: 0')

    await targets.getByText('Panel', { exact: true }).click()
    await page.keyboard.press('Enter')
    await expect(status).toHaveText('Panel: 1, drawer: 0')

    await targets.getByRole('button', { name: 'Toggle drawer' }).click()
    await targets.getByText('Drawer', { exact: true }).click()
    await page.keyboard.press('Enter')
    await expect(status).toHaveText('Panel: 1, drawer: 1')

    // Closing the drawer removes its element and its hotkey.
    await targets.getByRole('button', { name: 'Toggle drawer' }).click()
    await expect(targets.getByText('Drawer', { exact: true })).toBeHidden()
    await targets.getByText('Panel', { exact: true }).click()
    await page.keyboard.press('Enter')
    await expect(status).toHaveText('Panel: 2, drawer: 1')
  })

  test('skips text fields by the ignoreInputs option', async ({
    page,
    openExample,
  }) => {
    const { mod } = await openExample(example)
    const typing = section(page, 'Typing in text fields')
    const status = typing.getByRole('status')
    const field = typing.getByRole('textbox')

    await page.keyboard.press('n')
    await expect(status).toHaveText('Last fired: N')
    await page.keyboard.press(`${mod}+a`)
    await expect(status).toHaveText('Last fired: Mod+A')

    await field.click()
    // 'auto' skips N in a text field, so it types.
    await page.keyboard.press('n')
    await expect(field).toHaveValue('n')
    await expect(status).toHaveText('Last fired: Mod+A')
    // 'auto' fires Mod+Enter in a text field: it types nothing.
    await page.keyboard.press(`${mod}+Enter`)
    await expect(status).toHaveText('Last fired: Mod+Enter')
    // `true` skips every text field, so Mod+A selects the text instead.
    await page.keyboard.press(`${mod}+a`)
    await settle(page)
    await expect(status).toHaveText('Last fired: Mod+Enter')
    // `false` fires in text fields too.
    await page.keyboard.press('Shift+Enter')
    await expect(status).toHaveText('Last fired: Shift+Enter')
  })

  test("prevents the browser's default action unless told not to", async ({
    page,
    openExample,
  }) => {
    await openExample(example)
    const defaults = section(page, "The browser's default action")
    const field = defaults.getByRole('textbox', { name: 'Digits' })

    await field.click()
    await page.keyboard.press('1')
    await expect(defaults.getByRole('status')).toHaveText('Last fired: 1')
    await page.keyboard.press('2')
    await page.keyboard.press('3')
    // 1 is prevented, 2 types, and the disabled 3 is still prevented.
    await expect(field).toHaveValue('2')
    await expect(defaults.getByRole('status')).toHaveText('Last fired: 2')
  })

  test('stops the outer hotkey until stopping is turned off', async ({
    page,
    openExample,
  }) => {
    const { mod } = await openExample(example)
    const stop = section(page, 'Stop outer hotkeys')
    const status = stop.getByRole('status')
    const panel = stop.getByText('Panel', { exact: true })

    await panel.click()
    await page.keyboard.press(`${mod}+d`)
    await expect(status).toHaveText('Panel: 1, page: 0')

    await stop
      .getByRole('checkbox', { name: 'Stop propagation in the panel' })
      .uncheck()
    await panel.click()
    await page.keyboard.press(`${mod}+d`)
    await expect(status).toHaveText('Panel: 2, page: 1')
  })

  test("runs a capture hotkey before a widget's own handler", async ({
    page,
    openExample,
  }) => {
    const { mod } = await openExample(example)
    const capture = section(page, "Run before a widget's own handler")
    const status = capture.getByRole('status')

    await page.keyboard.press(`${mod}+ArrowUp`)
    await expect(status).toHaveText('Bubble: 1, capture: 0')

    await capture.getByText('Widget', { exact: true }).click()
    await page.keyboard.press(`${mod}+ArrowUp`)
    await page.keyboard.press(`${mod}+ArrowDown`)
    await expect(status).toHaveText('Bubble: 1, capture: 1')
  })

  test('skips keys another listener prevented, with ignoreDefaultPrevented', async ({
    page,
    openExample,
  }) => {
    const { mod } = await openExample(example)
    const handled = section(page, 'Keys another listener already handled')
    const status = handled.getByRole('status')

    await handled.getByText('Editor', { exact: true }).click()
    await page.keyboard.press(`${mod}+b`)
    await page.keyboard.press(`${mod}+i`)
    await expect(status).toHaveText('Mod+B: 0, Mod+I: 1')

    await handled.getByRole('heading').click()
    await page.keyboard.press(`${mod}+b`)
    await page.keyboard.press(`${mod}+i`)
    await expect(status).toHaveText('Mod+B: 1, Mod+I: 2')
  })

  test('runs both callbacks of a duplicate hotkey', async ({
    page,
    openExample,
  }) => {
    const { mod } = await openExample(example)
    const status = section(page, 'Duplicate hotkeys').getByRole('status')

    await page.keyboard.press(`${mod}+y`)
    await expect(status).toHaveText('Mod+Y: 2, Mod+U: 0')
    await page.keyboard.press(`${mod}+u`)
    await expect(status).toHaveText('Mod+Y: 2, Mod+U: 2')
  })
})
