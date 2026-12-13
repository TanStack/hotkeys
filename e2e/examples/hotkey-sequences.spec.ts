import {
  expect,
  forEachExample,
  pressEach,
  section,
  settle,
  test,
} from './fixtures'

const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown']

// Sequences with the singular API: an array of chords is one sequence.
forEachExample('hotkey-sequences', (example) => {
  test('fires Vim-style sequences that share a first step', async ({
    page,
    openExample,
  }) => {
    await openExample(example)
    const status = section(page, 'Vim-style commands').getByRole('status')

    await expect(status).toHaveText('Last command: none')
    await pressEach(page, ['g', 'g'])
    await expect(status).toHaveText('Last command: Go to top')
    // A one-step array is a plain chord.
    await page.keyboard.press('Shift+G')
    await expect(status).toHaveText('Last command: Go to bottom')
    await pressEach(page, ['d', 'd'])
    await expect(status).toHaveText('Last command: Delete line')
    await pressEach(page, ['y', 'y'])
    await expect(status).toHaveText('Last command: Yank line')
    await pressEach(page, ['d', 'w'])
    await expect(status).toHaveText('Last command: Delete word')
    await pressEach(page, ['c', 'i', 'w'])
    await expect(status).toHaveText('Last command: Change inner word')
  })

  test('allows 1.5 seconds between steps and starts over after a longer gap', async ({
    page,
    openExample,
  }) => {
    // Sequences time steps with Date.now() and setTimeout. The clock stays
    // paused while keys are pressed, so only the fast-forwards count, and
    // resumes before each check so the page can render.
    await page.clock.install()
    await openExample(example)
    const status = section(page, 'Set the time between steps').getByRole(
      'status',
    )
    // Jumps ahead a second, so the pause time isn't in the past by the time
    // it arrives. No sequence is in progress when it's called.
    const pause = async () =>
      page.clock.pauseAt((await page.evaluate(() => Date.now())) + 1000)

    await pause()
    await pressEach(page, ['ArrowUp', 'ArrowUp'])
    // Longer than the default 1 second
    await page.clock.fastForward(1400)
    await pressEach(page, ['ArrowDown', 'ArrowDown'])
    await page.clock.resume()
    await expect(status).toHaveText('Konami code: 1')

    // The gap clears the progress, so the next two keys don't finish it, and
    // the full sequence after them counts once.
    await pause()
    await pressEach(page, ['ArrowUp', 'ArrowUp'])
    await page.clock.fastForward(1600)
    await pressEach(page, ['ArrowDown', 'ArrowDown', ...KONAMI])
    await page.clock.resume()
    await expect(status).toHaveText('Konami code: 2')
  })

  test('turns a sequence off and on', async ({ page, openExample }) => {
    await openExample(example)
    const toggle = section(page, 'Turn a sequence on and off')
    const status = toggle.getByRole('status')
    const checkbox = toggle.getByRole('checkbox', {
      name: 'Enable the hello sequence',
    })

    await pressEach(page, ['h', 'e', 'l', 'l', 'o'])
    await expect(status).toHaveText('Hello: 1')

    await checkbox.uncheck()
    await pressEach(page, ['h', 'e', 'l', 'l', 'o'])
    await settle(page)
    await expect(status).toHaveText('Hello: 1')

    await checkbox.check()
    await pressEach(page, ['h', 'e', 'l', 'l', 'o'])
    await expect(status).toHaveText('Hello: 2')
  })

  test('shows the progress and resets it', async ({ page, openExample }) => {
    await openExample(example)
    const progress = section(page, 'Show and reset progress')
    const status = progress.getByRole('status')

    await expect(status).toHaveText('Pending: none, Save and quit: 0')
    await page.keyboard.press('z')
    await expect(status).toHaveText('Pending: Z, Save and quit: 0')

    await progress.getByRole('button', { name: 'Reset progress' }).click()
    await expect(status).toHaveText('Pending: none, Save and quit: 0')
    // After the reset, this Z starts the sequence again instead of finishing it.
    await page.keyboard.press('z')
    await expect(status).toHaveText('Pending: Z, Save and quit: 0')
    await page.keyboard.press('z')
    await expect(status).toHaveText('Pending: none, Save and quit: 1')
  })

  test('lists what can be pressed next once the user pauses', async ({
    page,
    openExample,
  }) => {
    await openExample(example)
    const nextKeys = page.getByRole('list', { name: 'Next keys' })
    const items = nextKeys.getByRole('listitem')

    await expect(items).toHaveCount(0)
    await page.keyboard.press('d')
    await expect(items).toHaveText([/D D\s*Delete line/, /D W\s*Delete word/])
    // The list empties when the sequence times out.
    await expect(items).toHaveCount(0)

    await page.keyboard.press('c')
    await expect(items).toHaveText([/C I W\s*Change inner word/])
    await pressEach(page, ['i', 'w'])
    await expect(items).toHaveCount(0)
    await expect(
      section(page, 'Vim-style commands').getByRole('status'),
    ).toHaveText('Last command: Change inner word')
  })

  test('types in a text field, except for a sequence that starts with F2', async ({
    page,
    openExample,
  }) => {
    await openExample(example)
    const typing = section(page, 'Typing in a text field')
    const field = typing.getByRole('textbox', { name: 'Notes' })

    await field.click()
    await pressEach(page, ['g', 'g'])
    await expect(field).toHaveValue('gg')

    await pressEach(page, ['F2', 'r'])
    await expect(typing.getByRole('status')).toHaveText('Rename: 1')
    // The R that finishes the sequence doesn't type.
    await expect(field).toHaveValue('gg')
    await settle(page)
    await expect(
      section(page, 'Vim-style commands').getByRole('status'),
    ).toHaveText('Last command: none')
  })

  test('keeps Shift held between steps', async ({ page, openExample }) => {
    await openExample(example)
    const status = section(page, 'Hold Shift between steps').getByRole('status')

    await page.keyboard.down('Shift')
    await pressEach(page, ['KeyR', 'KeyT'])
    await page.keyboard.up('Shift')
    await expect(status).toHaveText('Run tests: 1')

    // Shift pressed and released for each step works too.
    await pressEach(page, ['Shift+KeyR', 'Shift+KeyT'])
    await expect(status).toHaveText('Run tests: 2')
  })
})
