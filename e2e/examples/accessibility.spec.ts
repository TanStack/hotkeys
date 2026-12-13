import { expect, forEachExample, section, settle, test } from './fixtures'

forEachExample('accessibility', (example) => {
  test('announces chords with aria-keyshortcuts, but not sequences', async ({
    page,
    openExample,
  }) => {
    const { mod, mac } = await openExample(example)
    const announce = section(page, 'Announce shortcuts to screen readers')
    const save = announce.getByRole('button', { name: /^Save/ })
    const inbox = announce.getByRole('button', { name: /^Go to inbox/ })
    const status = announce.getByRole('status')

    await expect(save).toHaveAttribute(
      'aria-keyshortcuts',
      mac ? 'Meta+S' : 'Control+S',
    )
    await expect(
      announce.locator('code').filter({ hasText: 'aria-keyshortcuts:' }),
    ).toHaveText([
      `aria-keyshortcuts: ${mac ? 'Meta+S' : 'Control+S'}`,
      'aria-keyshortcuts: none',
    ])
    await expect(inbox).not.toHaveAttribute('aria-keyshortcuts')

    await page.keyboard.press(`${mod}+s`)
    await expect(status).toHaveText('Last action: Save')
    await page.keyboard.press('g')
    await page.keyboard.press('i')
    await expect(status).toHaveText('Last action: Go to inbox')
  })

  test('turns off character key shortcuts and their announcement', async ({
    page,
    openExample,
  }) => {
    await openExample(example)
    const characterKeys = section(page, 'Turn off character key shortcuts')
    const like = characterKeys.getByRole('button', { name: /^Like/ })
    const bookmark = characterKeys.getByRole('button', { name: /^Bookmark/ })
    const status = characterKeys.getByRole('status')

    await expect(like).toHaveAttribute('aria-keyshortcuts', 'L')
    await expect(bookmark).toHaveAttribute('aria-keyshortcuts', 'Alt+B')
    await page.keyboard.press('l')
    await page.keyboard.press('Alt+b')
    await expect(status).toHaveText('Character keys on. Likes: 1. Bookmarks: 1')

    await characterKeys
      .getByRole('checkbox', { name: 'Single-key shortcuts' })
      .uncheck()
    await expect(status).toHaveText(
      'Character keys off. Likes: 1. Bookmarks: 1',
    )
    // L can't fire, so it isn't announced. Alt+B still fires.
    await expect(like).not.toHaveAttribute('aria-keyshortcuts')
    await expect(
      characterKeys.locator('code').filter({ hasText: 'aria-keyshortcuts:' }),
    ).toHaveText(['aria-keyshortcuts: none', 'aria-keyshortcuts: Alt+B'])
    await expect(bookmark).toHaveAttribute('aria-keyshortcuts', 'Alt+B')
    await page.keyboard.press('l')
    await page.keyboard.press('Alt+b')
    await expect(status).toHaveText(
      'Character keys off. Likes: 1. Bookmarks: 2',
    )
  })

  test('fires character keys scoped to an element only inside it', async ({
    page,
    openExample,
  }) => {
    await openExample(example)
    const scoped = section(page, 'Scope character keys to an element')
    const status = scoped.getByRole('status')

    await page.keyboard.press('j')
    await settle(page)
    await expect(status).toHaveText('Selected: Message 1')

    // An element target keeps working while single-key shortcuts are off.
    await section(page, 'Turn off character key shortcuts')
      .getByRole('checkbox', { name: 'Single-key shortcuts' })
      .uncheck()
    await scoped.getByRole('list', { name: 'Messages' }).focus()
    await page.keyboard.press('j')
    await expect(status).toHaveText('Selected: Message 2')
    await page.keyboard.press('j')
    await page.keyboard.press('j')
    await expect(status).toHaveText('Selected: Message 3')
    await page.keyboard.press('k')
    await expect(status).toHaveText('Selected: Message 2')
  })

  test('shows hints while Alt is held and during a sequence', async ({
    page,
    openExample,
  }) => {
    const { mac } = await openExample(example)
    const hints = section(page, 'Show hints when they help')
    const archive = hints.getByRole('button', { name: /^Archive/ })
    const restore = hints.getByRole('button', { name: /^Restore/ })
    const open = hints.getByRole('button', { name: /^Open archive/ })
    const status = hints.getByRole('status')

    await expect(archive).toHaveAttribute('aria-keyshortcuts', 'Alt+A')
    await expect(hints.locator('button kbd')).toHaveCount(0)

    await page.keyboard.down('Alt')
    await expect(archive.locator('kbd')).toHaveText(mac ? '⌥ A' : 'Alt+A')
    // Nothing to restore, so Alt+R is disabled and shows no hint.
    await expect(restore.locator('kbd')).toHaveCount(0)
    await page.keyboard.press('a')
    await expect(restore.locator('kbd')).toHaveText(mac ? '⌥ R' : 'Alt+R')
    await page.keyboard.up('Alt')
    await expect(hints.locator('button kbd')).toHaveCount(0)
    await expect(status).toHaveText('Archived: 1. Opened: 0')

    // The hint shows after a pause, and goes away when the sequence times out.
    await page.keyboard.press('g')
    await expect(open.locator('kbd')).toHaveText('G A')
    await expect(archive.locator('kbd')).toHaveCount(0)
    await expect(open.locator('kbd')).toHaveCount(0)
    await page.keyboard.press('g')
    await page.keyboard.press('a')
    await expect(status).toHaveText('Archived: 1. Opened: 1')
    await expect(open.locator('kbd')).toHaveCount(0)
  })

  test('shows hints always or never', async ({ page, openExample }) => {
    await openExample(example)
    const hints = section(page, 'Show hints when they help')
    const mode = hints.getByRole('combobox', { name: 'Show hints' })
    const shown = hints.locator('button kbd')

    await expect(mode).toHaveValue('matching')
    await mode.selectOption('active')
    // Alt+R is disabled until something is archived.
    await expect(shown).toHaveCount(2)
    await mode.selectOption('all')
    await expect(shown).toHaveCount(3)

    await mode.selectOption('off')
    await expect(shown).toHaveCount(0)
    await page.locator('body').press('Alt+a')
    await expect(hints.getByRole('status')).toHaveText('Archived: 1. Opened: 0')
    // Longer than the delay before a hint shows.
    await page.keyboard.down('Alt')
    await page.waitForTimeout(400)
    await expect(shown).toHaveCount(0)
    await page.keyboard.up('Alt')
  })

  test('isolates the label in right-to-left text', async ({
    page,
    openExample,
  }) => {
    const { mac } = await openExample(example)
    const rtl = section(page, 'Keep labels in order on right-to-left pages')
    const label = mac ? '⌥ [' : 'Alt+['
    const rows = rtl.locator('[dir="rtl"]')

    await expect(rows).toHaveCount(4)
    await expect(rows.nth(1).locator('kbd')).toHaveAttribute('dir', 'ltr')
    await expect(rows.nth(2)).toHaveText(`הדף הקודם ${label}`)
    // U+2066 and U+2069 keep the label in order inside a plain string.
    await expect(rows.nth(3)).toHaveText(`הדף הקודם ⁦${label}⁩`)

    await page.keyboard.press('Alt+BracketLeft')
    await expect(rtl.getByRole('status')).toHaveText('Previous page: 1')
  })

  test('leaves Escape to an open dialog', async ({ page, openExample }) => {
    await openExample(example)
    const dialogSection = section(page, 'Let an open dialog handle Escape')
    const status = dialogSection.getByRole('status')

    await page.keyboard.press('Escape')
    await expect(status).toHaveText('Dialog closed. Page Escape: 1')

    await dialogSection.getByRole('button', { name: 'Open dialog' }).click()
    await expect(page.getByRole('dialog', { name: 'Dialog' })).toBeVisible()
    await expect(status).toHaveText('Dialog open. Page Escape: 1')
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toBeHidden()
    await expect(status).toHaveText('Dialog closed. Page Escape: 1')
  })
})
