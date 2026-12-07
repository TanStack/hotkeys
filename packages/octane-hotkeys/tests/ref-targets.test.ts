import { HotkeyManager, getHotkeyManager } from '@tanstack/hotkeys'
import { createRoot, flushSync } from 'octane'
// Octane 0.31 moved these test helpers out of the public entry
import { delegateEvents } from 'octane/internal/client'
import { afterEach, beforeEach, expect, it } from 'vitest'
import {
  AncestorRefFixture,
  RefTargetFixture,
  refTargetLog,
} from './ref-targets.tsrx'
import { flush } from './utils'
import type { Root } from 'octane'

delegateEvents(['click'])
let root: Root
let container: HTMLDivElement

function press(key: string, target: EventTarget) {
  flushSync(() => {
    target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))
  })
  flush()
}
function click(id: string) {
  flushSync(() => {
    container.querySelector<HTMLButtonElement>(id)!.click()
  })
  flush()
}
function targets() {
  return Object.fromEntries(
    [...getHotkeyManager().registrations.state.values()].map((registration) => [
      registration.hotkey,
      registration.target,
    ]),
  )
}

beforeEach(() => {
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
  flushSync(() => root.render(RefTargetFixture))
  flush()
})
afterEach(() => {
  root.unmount()
  flush()
  container.remove()
  HotkeyManager.resetInstance()
  refTargetLog.length = 0
})

it('waits while a ref object is unset, then follows its element across renders', () => {
  expect(targets()).toEqual({})
  press('k', document.body)
  press('j', document.body)
  expect(refTargetLog).toEqual([])

  click('#show-a')
  const a = container.querySelector('#a')!
  const shared = container.querySelector('#shared')!
  expect(targets()).toEqual({ K: a, J: shared })
  press('k', a)
  press('j', shared)
  expect(refTargetLog).toEqual(['K', 'J'])

  click('#show-b')
  const b = container.querySelector('#b')!
  expect(targets()).toEqual({ K: b, J: shared })
  press('k', b)
  expect(refTargetLog).toEqual(['K', 'J', 'K'])
})

it('registers a hotkey whose target is a ref on an ancestor element', () => {
  flushSync(() => root.render(AncestorRefFixture))
  flush()
  refTargetLog.length = 0
  press('l', container.querySelector('#ancestor')!)
  expect(refTargetLog).toEqual(['L'])
})
