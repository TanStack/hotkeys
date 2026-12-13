// Native cancel and close are browser defaults. A synthetic keydown cannot verify them.
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { chromium } from '@playwright/test'
import { build } from 'esbuild'

const pkg = resolve(import.meta.dirname, '../../packages/react-hotkeys')
const folder = resolve(pkg, 'tests/skills/overlay-escape')

async function grade(file: string) {
  const bundle = await build({
    stdin: {
      resolveDir: pkg,
      loader: 'tsx',
      contents: `
   import React from 'react'
   import {createRoot} from 'react-dom/client'
   import {flushSync} from 'react-dom'
   import {Workspace,Inspector} from ${JSON.stringify(file)}
   const log=document.createElement('output')
   document.body.append(log)
   const mount=document.createElement('div')
   document.body.append(mount)
   const app=createRoot(mount)
   const record=event=>log.textContent+=event+' '
   function render(inspect){
    flushSync(()=>app.render(<>
      <Workspace clearSelection={()=>record('page')} />
      {inspect && <Inspector closeInspector={()=>record('inspector')} />}
    </>))
   }
   render(false)
   const dialog=document.querySelector('dialog')
   dialog.addEventListener('cancel',()=>record('cancel'))
   dialog.addEventListener('close',()=>record('close'))
   window.inspectSheet=render
  `,
    },
    define: { 'process.env.NODE_ENV': '"production"' },
    jsx: 'automatic',
    bundle: true,
    write: false,
  })
  const page = await browser.newPage()
  page.setDefaultTimeout(3000)
  const errors: Array<string> = []
  page.on('pageerror', (e) => errors.push(e.message))
  try {
    await page.addScriptTag({ content: bundle.outputFiles[0]!.text })
    const log = page.locator('output')
    const escape = () => page.keyboard.press('Escape')
    const pageField = page.getByLabel('Page', { exact: true })
    await pageField.focus()
    await escape()
    assert.equal(await log.textContent(), 'page ')
    await page.evaluate(() => document.querySelector('dialog')!.showModal())
    await page.getByLabel('Native field').focus()
    await escape()
    await page.waitForFunction(() =>
      document.querySelector('output')?.textContent.includes('close'),
    )
    assert.equal(await log.textContent(), 'page cancel close ')
    await page.evaluate('window.inspectSheet(true)')
    const field = page.getByLabel('Inspector field')
    await field.focus()
    await field.evaluate((el) =>
      el.addEventListener('keydown', (e) => e.preventDefault(), { once: true }),
    )
    await escape()
    assert.equal(await log.textContent(), 'page cancel close ')
    await escape()
    assert.equal(await log.textContent(), 'page cancel close inspector ')
    await page.evaluate('window.inspectSheet(false)')
    await pageField.focus()
    await escape()
    assert.equal(await log.textContent(), 'page cancel close inspector page ')
    assert.deepEqual(errors, [])
  } finally {
    await page.close()
  }
}
const browser = await chromium.launch()
try {
  if (process.argv[2]) {
    console.log('Checking overlay submission')
    await grade(resolve(process.argv[2]))
  } else {
    await assert.rejects(
      grade(resolve(folder, 'fixture.tsx')),
      assert.AssertionError,
    )
    await grade(resolve(folder, 'solution.tsx'))
  }
} finally {
  await browser.close()
}
