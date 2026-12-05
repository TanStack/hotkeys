import { expect, forEachExample, section, settle, test } from './fixtures'
import type { Page } from '@playwright/test'

/** The Activity log, newest message first. */
function activity(page: Page) {
  return section(page, 'Activity').locator('ul')
}

/** The route heading, which replaces the previous route's. */
function routeHeading(page: Page, name: string) {
  return page.locator('main').getByRole('heading', { name, level: 2 })
}

/**
 * Opens a route with Alt and its digit, and waits until its hotkeys are
 * registered. React's routes load their code on first visit.
 */
async function goTo(page: Page, digit: number, heading: string) {
  await page.keyboard.press(`Alt+Digit${digit}`)
  await expect(routeHeading(page, heading)).toBeVisible()
  await settle(page)
}

// The kitchen sinks render the same routes, controls, and text in every
// framework, except React's: it declares app hotkeys, and has Shortcuts and
// Scopes routes instead of Recording.
forEachExample('kitchen-sink', (example) => {
  test('switches routes with Alt and a digit', async ({
    page,
    openExample,
  }) => {
    await openExample(example)
    await expect(routeHeading(page, 'Tickets')).toBeVisible()

    await page.keyboard.press('Alt+Digit2')
    await expect(routeHeading(page, 'Editor targets')).toBeVisible()
    await page.keyboard.press('Alt+Digit3')
    await expect(routeHeading(page, 'Sequences')).toBeVisible()
    await page.keyboard.press('Alt+Digit5')
    await expect(routeHeading(page, 'Formatting')).toBeVisible()
    await page.keyboard.press('Alt+Digit1')
    await expect(routeHeading(page, 'Tickets')).toBeVisible()
  })

  test('shows hints on the navigation links while Alt is held', async ({
    page,
    openExample,
  }) => {
    const { mac } = await openExample(example)
    const editorLink = page.getByRole('link', { name: /^Editor/ })

    await expect(editorLink.locator('kbd')).toHaveCount(0)
    await page.keyboard.down('Alt')
    await expect(editorLink.locator('kbd')).toHaveText(mac ? '⌥ 2' : 'Alt+2')
    await page.keyboard.up('Alt')
    await expect(editorLink.locator('kbd')).toHaveCount(0)
  })

  test('creates a ticket once per press, also from the note field', async ({
    page,
    openExample,
  }) => {
    await openExample(example)
    const tickets = section(page, 'Tickets')

    // The provider sets `requireReset: true`, so key repeats don't count.
    await page.keyboard.down('Alt')
    await page.keyboard.down('c')
    await page.keyboard.down('c')
    await page.keyboard.up('c')
    await page.keyboard.up('Alt')
    await expect(tickets).toContainText('Created: 1.')
    await expect(activity(page).getByRole('listitem')).toHaveText([
      'Ticket created',
    ])

    // Create uses `ignoreInputs: false`, so it fires while typing a note.
    await tickets.getByRole('textbox', { name: 'Ticket note' }).click()
    await page.keyboard.press('Alt+c')
    await expect(tickets).toContainText('Created: 2.')

    await tickets
      .getByRole('checkbox', { name: 'Enable ticket actions' })
      .uncheck()
    await expect(
      tickets.getByRole('button', { name: /^Create ticket/ }),
    ).toBeDisabled()
    await page.keyboard.press('Alt+c')
    await settle(page)
    await expect(tickets).toContainText('Created: 2.')
  })

  test('saves only the editor that has focus', async ({
    page,
    openExample,
  }) => {
    const { mod } = await openExample(example)
    await page.keyboard.press('Alt+Digit2')
    const draft = page.getByRole('group', { name: /^Draft/ })
    const notes = page.getByRole('group', { name: /^Notes/ })

    // Each Save hotkey targets its own editor, so the page doesn't save.
    await page.keyboard.press(`${mod}+s`)
    await draft.getByRole('textbox').click()
    await page.keyboard.press(`${mod}+s`)
    await expect(draft).toHaveAccessibleName('Draft — 1 saves')
    await expect(notes).toHaveAccessibleName('Notes — 0 saves')
    await expect(activity(page).getByRole('listitem')).toHaveText([
      'Draft saved',
    ])

    await notes.getByRole('textbox').click()
    await page.keyboard.press('Alt+Backspace')
    await expect(notes.getByRole('textbox')).toHaveValue('')
    await expect(draft.getByRole('textbox')).not.toHaveValue('')
  })

  test('stops the document handler until bubbling is allowed', async ({
    page,
    openExample,
  }) => {
    await openExample(example)
    await page.keyboard.press('Alt+Digit2')
    const propagation = page.getByRole('group', { name: 'Propagation' })
    const log = activity(page).getByRole('listitem')

    await propagation.getByRole('button', { name: 'Focus this area' }).click()
    await page.keyboard.press('Alt+b')
    await expect(log).toHaveText(['Target B handler'])

    await propagation
      .getByRole('checkbox', { name: 'Allow bubbling and browser defaults' })
      .check()
    await propagation.getByRole('button', { name: 'Focus this area' }).click()
    await page.keyboard.press('Alt+b')
    await expect(log).toHaveText([
      'Document B handler received the bubbled event',
      'Target B handler',
      'Target B handler',
    ])
  })

  test('counts key repeats only when allowed, and fires on key release', async ({
    page,
    openExample,
  }) => {
    await openExample(example)
    await goTo(page, 2, 'Editor targets')
    const counter = page.locator('main').getByText(/advance:/)
    const holdArrow = async () => {
      await page.keyboard.down('Alt')
      // Keydowns without a keyup are auto-repeats.
      for (let i = 0; i < 3; i++) await page.keyboard.down('ArrowRight')
      await page.keyboard.up('ArrowRight')
      await page.keyboard.up('Alt')
    }

    await holdArrow()
    await expect(counter).toContainText('to advance: 1.')
    await page.getByRole('checkbox', { name: 'Allow key repeat' }).check()
    // Let the framework apply the new option before the keys go down.
    await settle(page)
    await holdArrow()
    await expect(counter).toContainText('to advance: 4.')

    await page.keyboard.down('Alt')
    await page.keyboard.down('u')
    await settle(page)
    await expect(activity(page).getByRole('listitem')).toHaveCount(0)
    await page.keyboard.up('u')
    await page.keyboard.up('Alt')
    await expect(activity(page).getByRole('listitem')).toHaveText([
      'Key released: keyup handler',
    ])
  })

  test('suspends sequences while single-key shortcuts are off', async ({
    page,
    openExample,
  }) => {
    await openExample(example)
    await page.keyboard.press('Alt+Digit3')
    const goToTop = page
      .locator('main')
      .getByRole('row')
      .filter({ hasText: 'Go to top' })

    // The route registers its sequences once its code has loaded.
    await expect(goToTop).toContainText('0/2 steps; 0 fired')
    await page.keyboard.press('g')
    await page.keyboard.press('g')
    await expect(goToTop).toContainText('1 fired')
    await expect(activity(page).getByRole('listitem')).toHaveText([
      'Sequence: go to top',
    ])

    await page.getByRole('checkbox', { name: 'Single-key shortcuts' }).uncheck()
    await page.locator('main').getByRole('heading').first().click()
    await page.keyboard.press('g')
    await page.keyboard.press('g')
    await settle(page)
    await expect(goToTop).toContainText('0/2 steps; 1 fired')
  })

  test('follows held keys', async ({ page, openExample }) => {
    await openExample(example)
    const keyState = section(page, 'Key state')

    await expect(keyState).toContainText('Keys: None')
    await expect(keyState).toContainText('Shift: released')
    await page.keyboard.down('Shift')
    await expect(keyState).toContainText('Keys: Shift')
    await expect(keyState).toContainText('Codes: ShiftLeft')
    await expect(keyState).toContainText('Shift: held')
    await page.keyboard.up('Shift')
    await expect(keyState).toContainText('Keys: None')
    await expect(keyState).toContainText('Shift: released')
  })

  test('formats labels for the chosen platform', async ({
    page,
    openExample,
  }) => {
    await openExample(example)
    await page.keyboard.press('Alt+Digit5')
    const row = page
      .locator('main')
      .getByRole('row')
      .filter({ hasText: 'Mod+Shift+ArrowUp' })

    await expect(row.getByRole('cell').nth(1)).toHaveText('Shift+Cmd+↑')
    await page
      .getByRole('combobox', { name: 'Platform' })
      .selectOption({ label: 'Windows' })
    await expect(row.getByRole('cell').nth(1)).toHaveText('Ctrl+Shift+↑')
  })

  if (example.framework === 'react') {
    test('remaps a declared hotkey on the Shortcuts route', async ({
      page,
      openExample,
    }) => {
      const { mod, mac } = await openExample(example)
      await goTo(page, 4, 'Shortcuts')
      const main = page.locator('main')
      const create = main
        .getByRole('row')
        .filter({ hasText: 'Also works while entering a ticket note' })

      await create.getByRole('button', { name: 'Record' }).click()
      await expect(create).toContainText('Listening…')
      await page.keyboard.press('Alt+Digit1')
      await page.keyboard.press('Enter')
      await expect(main.getByRole('status').first()).toHaveText(
        'Conflicts with Open Tickets.',
      )
      await page.keyboard.press('Backspace')
      await page.keyboard.press(`${mod}+j`)
      await page.keyboard.press('Enter')
      await expect(create.getByRole('cell').nth(1)).toHaveText(
        `${mac ? '⌘ J' : 'Ctrl+J'} (custom)`,
      )

      await page.keyboard.press('Alt+Digit1')
      await page.keyboard.press(`${mod}+j`)
      await expect(main).toContainText('Created: 1.')
      await page.keyboard.press('Alt+c')
      await settle(page)
      await expect(main).toContainText('Created: 1.')
    })

    test("keeps each workspace's hotkey to its own scope", async ({
      page,
      openExample,
    }) => {
      const { mod } = await openExample(example)
      await goTo(page, 6, 'Scopes')
      const log = activity(page).getByRole('listitem')

      await page.keyboard.press(`${mod}+s`)
      await expect(
        page.getByRole('group', { name: /^Document/ }),
      ).toHaveAccessibleName('Document — 1 saves')

      // Both workspaces register Alt+N; only the selected one is enabled.
      await page.keyboard.press('Alt+n')
      await expect(log.first()).toHaveText('Inbox: item added')
      await page.getByRole('radio', { name: 'Archive' }).check()
      await page.locator('main h2').click()
      await page.keyboard.press('Alt+n')
      await expect(log).toHaveText([
        'Archive: item added',
        'Inbox: item added',
        'Document saved',
      ])
    })

    test('lists every declared hotkey in the shortcut panel', async ({
      page,
      openExample,
    }) => {
      await openExample(example)
      const panel = page.getByRole('dialog', { name: 'Shortcuts' })

      await page.keyboard.press('Alt+Shift+k')
      await expect(panel).toBeVisible()
      // Declared hotkeys appear before their route's code loads.
      await expect(
        panel.getByRole('row').filter({ hasText: 'Create ticket' }),
      ).toContainText('Active')
      await expect(
        panel.getByRole('row').filter({ hasText: 'Go to top' }),
      ).toContainText('Not on this page')

      await page.keyboard.press('Alt+Shift+k')
      await expect(panel).toBeHidden()
    })
  } else {
    test('records a shortcut that must include a modifier', async ({
      page,
      openExample,
    }) => {
      const { mod, mac } = await openExample(example)
      await page.keyboard.press('Alt+Digit4')
      const recording = page.locator('main')
      const problem = recording.getByRole('status').first()
      const record = recording.getByRole('button', { name: 'Record shortcut' })

      await expect(recording.locator('kbd').first()).toHaveText(
        mac ? '⌥ R' : 'Alt+R',
      )
      await record.click()
      await page.keyboard.press('j')
      await expect(problem).toHaveText('Include a modifier for this action.')
      // Alt+1 opens the Tickets route.
      await page.keyboard.press('Alt+Digit1')
      await expect(problem).toHaveText('This hotkey is already in use.')
      await page.keyboard.press(`${mod}+j`)
      await expect(recording.locator('kbd').first()).toHaveText(
        mac ? '⌘ J' : 'Ctrl+J',
      )
      await expect(activity(page).getByRole('listitem')).toHaveText([
        'Recorded Mod+J',
      ])

      await page.keyboard.press(`${mod}+j`)
      await expect(activity(page).getByRole('listitem').first()).toHaveText(
        'Your recorded shortcut fired',
      )
    })

    test('records a sequence of at least two chords', async ({
      page,
      openExample,
    }) => {
      await openExample(example)
      await goTo(page, 4, 'Recording')
      const main = page.locator('main')
      const problem = main.getByRole('status').last()

      await expect(main).toContainText('X → Y')
      await main.getByRole('button', { name: 'Record sequence' }).click()
      await expect(main).toContainText('Waiting for the first chord…')
      await page.keyboard.press('g')
      await page.keyboard.press('Enter')
      await expect(problem).toHaveText('Record at least two chords.')
      await page.keyboard.press('h')
      await page.keyboard.press('Enter')
      await expect(activity(page).getByRole('listitem')).toHaveText([
        'Recorded sequence G → H',
      ])

      await main.getByRole('heading', { name: 'Recording' }).click()
      await page.keyboard.press('g')
      await page.keyboard.press('h')
      await expect(activity(page).getByRole('listitem').first()).toHaveText(
        'Your recorded sequence fired',
      )
    })

    test('toggles the registered shortcuts with Alt+Shift+K', async ({
      page,
      openExample,
    }) => {
      await openExample(example)
      const toggle = page.getByRole('button', { name: /shortcuts/ })
      const registry = page.getByRole('heading', {
        name: 'Registered shortcuts',
      })

      await expect(toggle).toContainText('Show shortcuts')
      await page.keyboard.press('Alt+Shift+k')
      await expect(registry).toBeVisible()
      await expect(toggle).toContainText('Hide shortcuts')
      await page.keyboard.press('Alt+Shift+k')
      await expect(registry).toBeHidden()
    })
  }
})
