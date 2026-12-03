import { ORIGIN, expect, serveApps, test } from './apps'
import type { Page } from '@playwright/test'

// A page-level `Escape` hotkey next to a real component library's dialog. One
// press closes the dialog, and the hotkey stays quiet. The two libraries need
// different parts of the Escape rule:
// - Radix UI closes its dialog before the hotkey's listener runs, so the
//   manager has to read the open layers when the key press starts.
// - Headless UI closes its dialog after the hotkey's listener runs, and only
//   if nobody prevented the event, so the hotkey has to leave the key alone.
const kits = [
  { name: 'Radix UI', open: '#open-radix', field: '#radix-field' },
  { name: 'Headless UI', open: '#open-headless', field: '#headless-field' },
]

/** Loads the overlays app, and reports page errors if it never renders. */
async function openOverlays(page: Page): Promise<void> {
  const errors: Array<string> = []
  page.on('pageerror', (error) => errors.push(error.message))
  await serveApps(page)
  await page.goto(`${ORIGIN}/react-overlays/index.html`)
  await page
    .locator('#fired')
    .waitFor({ timeout: 10_000 })
    .catch((error: unknown) => {
      throw new Error(
        `The overlays app never rendered. Page errors: ${errors.join('; ') || 'none'}`,
        { cause: error },
      )
    })
}

for (const kit of kits) {
  test(`Escape closes a ${kit.name} dialog without running a page hotkey`, async ({
    page,
  }) => {
    await openOverlays(page)
    await page.locator(kit.open).click()
    await page.locator(kit.field).focus()

    await page.keyboard.press('Escape')

    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(page.locator('#fired')).toHaveText('0')

    // The hotkey runs again once nothing is open.
    await page.keyboard.press('Escape')
    await expect(page.locator('#fired')).toHaveText('1')
  })
}
