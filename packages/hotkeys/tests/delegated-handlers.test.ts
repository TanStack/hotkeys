import { keydown, keyup } from '@tanstack/hotkeys-test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { HotkeyManager } from '../src/hotkey-manager'
import type { HotkeyChordOptions } from '../src/hotkey-manager'
import type { Target } from '../src/hotkey.types'

// React, Svelte and Octane run declarative key handlers from one listener on
// the app's root container, and Solid from one on the document. These tests
// stand in for that with a listener that calls each element's handler from the
// event's target outwards, as those frameworks do.

const log: Array<string> = []
const cleanups: Array<() => void> = []

afterEach(() => {
  cleanups.splice(0).forEach((cleanup) => cleanup())
  HotkeyManager.resetInstance()
  document.body.replaceChildren()
  log.length = 0
})

type Handler = (event: KeyboardEvent) => void

/** A root container whose listener runs handlers set with `on`, inner first. */
function delegatingRoot(listenOn?: Document) {
  const root = document.createElement('div')
  document.body.append(root)
  const handlers = new WeakMap<EventTarget, Handler>()
  const node: EventTarget = listenOn ?? root
  const listener = (event: Event) => {
    for (const element of event.composedPath()) {
      if (element === node || event.cancelBubble) break
      handlers.get(element)?.(event as KeyboardEvent)
    }
  }
  node.addEventListener('keydown', listener)
  cleanups.push(() => node.removeEventListener('keydown', listener))
  return {
    root,
    on: (element: EventTarget, handler: Handler) =>
      handlers.set(element, handler),
  }
}

/** A focusable panel with a child, both with delegated handlers. */
function panelWithChild(listenOn?: Document) {
  const { root, on } = delegatingRoot(listenOn)
  const panel = document.createElement('div')
  const child = document.createElement('span')
  panel.tabIndex = 0
  child.tabIndex = 0
  panel.append(child)
  root.append(panel)
  return { root, panel, child, on }
}

function register(
  name: string,
  target: Target,
  options: HotkeyChordOptions = {},
  hotkey = 'K',
) {
  return HotkeyManager.getInstance().register(
    hotkey as 'K',
    () => log.push(name),
    { target, afterDelegatedHandlers: true, ...options },
  )
}

describe('afterDelegatedHandlers', () => {
  it('rechecks a cached outer listener when the inner callback unregisters a chord', () => {
    const { panel, child } = panelWithChild()
    const outer = register('removed', panel)
    register('remaining', panel, { conflictBehavior: 'allow' })
    HotkeyManager.getInstance().register('K', () => outer.unregister(), {
      target: child,
      afterDelegatedHandlers: true,
      stopPropagation: false,
    })

    child.focus()
    keydown({ key: 'x', target: child })
    keydown({ key: 'k', target: child })
    expect(log).toEqual(['remaining'])
  })

  it("runs an element target's hotkey after delegated handlers inside it", () => {
    const { panel, child, on } = panelWithChild()
    on(child, () => log.push('child'))
    on(panel, () => log.push('panel'))
    register('hotkey', panel)

    child.focus()
    keydown({ key: 'k', target: child })

    expect(log).toEqual(['child', 'panel', 'hotkey'])
  })

  it('skips the hotkey when a delegated handler stops propagation', () => {
    const { panel, child, on } = panelWithChild()
    on(child, (event) => {
      log.push('child')
      event.stopPropagation()
    })
    register('hotkey', panel)

    child.focus()
    keydown({ key: 'k', target: child })

    expect(log).toEqual(['child'])
  })

  it('skips the hotkey when a handler on the document stops propagation first', () => {
    // Solid delegates to the document, where its listener runs before ours.
    const { panel, child, on } = panelWithChild(document)
    on(child, (event) => {
      log.push('child')
      event.stopPropagation()
    })
    register('element hotkey', panel)
    register('document hotkey', document, {}, 'J')

    child.focus()
    keydown({ key: 'k', target: child })
    keydown({ key: 'j', target: child })

    expect(log).toEqual(['child', 'child'])
  })

  it('ignores events outside the target', () => {
    const { panel, root } = panelWithChild()
    const outside = document.createElement('button')
    root.append(outside)
    register('hotkey', panel)

    outside.focus()
    keydown({ key: 'k', target: outside })

    expect(log).toEqual([])
  })

  it('runs before document hotkeys, and its stop skips them', () => {
    const { panel, child } = panelWithChild()
    register('document hotkey', document)
    register('panel hotkey', panel, { conflictBehavior: 'allow' })

    child.focus()
    keydown({ key: 'k', target: child })

    expect(log).toEqual(['panel hotkey'])
  })

  it('lets document hotkeys run after it when it does not stop propagation', () => {
    const { panel, child } = panelWithChild()
    register('document hotkey', document)
    register('panel hotkey', panel, {
      conflictBehavior: 'allow',
      stopPropagation: false,
    })

    child.focus()
    keydown({ key: 'k', target: child })

    expect(log).toEqual(['panel hotkey', 'document hotkey'])
  })

  it('runs nested targets inner first, and an inner stop skips the outer', () => {
    const { panel, child } = panelWithChild()
    register('outer', panel)
    register('inner', child, { conflictBehavior: 'allow' })

    child.focus()
    keydown({ key: 'k', target: child })
    expect(log).toEqual(['inner'])

    log.length = 0
    HotkeyManager.resetInstance()
    register('outer', panel, { stopPropagation: false })
    register('inner', child, { stopPropagation: false })
    keydown({ key: 'k', target: child })
    expect(log).toEqual(['inner', 'outer'])
  })

  it('still skips keys that a control inside the target uses', () => {
    const { panel } = panelWithChild()
    const input = document.createElement('input')
    panel.append(input)
    register('hotkey', panel)

    input.focus()
    keydown({ key: 'k', target: input })

    expect(log).toEqual([])
  })

  it('keeps capture registrations on the target', () => {
    const { panel, child, on } = panelWithChild()
    on(child, () => log.push('child'))
    register('hotkey', panel, { capture: true, stopPropagation: false })

    child.focus()
    keydown({ key: 'k', target: child })

    expect(log).toEqual(['hotkey', 'child'])
  })

  it('moves between listeners when options change, and stops after unregister', () => {
    const { panel, child, on } = panelWithChild()
    on(child, () => log.push('child'))
    const handle = register('hotkey', panel, { stopPropagation: false })

    child.focus()
    keydown({ key: 'k', target: child })
    handle.setOptions({ capture: true })
    keydown({ key: 'k', target: child })
    handle.setOptions({ capture: false })
    keydown({ key: 'k', target: child })
    handle.setOptions({ afterDelegatedHandlers: false })
    keydown({ key: 'k', target: child })
    handle.unregister()
    keydown({ key: 'k', target: child })

    expect(log).toEqual([
      'child',
      'hotkey',
      'hotkey',
      'child',
      'child',
      'hotkey',
      'hotkey',
      'child',
      'child',
    ])
  })

  it('without the option, keeps the element listener', () => {
    const { panel, child, on } = panelWithChild()
    on(child, () => log.push('child'))
    register('hotkey', panel, {
      afterDelegatedHandlers: false,
      stopPropagation: false,
    })

    child.focus()
    keydown({ key: 'k', target: child })

    expect(log).toEqual(['hotkey', 'child'])
  })
})

describe('afterDelegatedHandlers listener bookkeeping', () => {
  it('removes the listener from the document it attached to after the target moves', () => {
    const { panel } = panelWithChild()
    const handle = register('hotkey', panel)
    const other = document.implementation.createHTMLDocument()
    other.body.append(other.adoptNode(panel))
    const remove = vi.spyOn(document, 'removeEventListener')

    handle.unregister()

    expect(remove.mock.calls.map(([type]) => type)).toEqual([
      'keydown',
      'keyup',
    ])
    remove.mockRestore()
  })

  it('moves the document listener after listeners added since, such as a framework that delegates later', () => {
    const { panel, child } = panelWithChild()
    // An earlier hotkey attached the document listener first.
    HotkeyManager.getInstance().register('X', () => {})
    const stop = (event: Event) => {
      log.push('delegated')
      event.stopPropagation()
    }
    document.addEventListener('keydown', stop)
    cleanups.push(() => document.removeEventListener('keydown', stop))
    register('hotkey', panel)

    child.focus()
    keydown({ key: 'k', target: child })

    expect(log).toEqual(['delegated'])
  })
})

describe('afterDelegatedHandlers listener placement', () => {
  it('reaches an element that is not in a document', () => {
    const panel = document.createElement('div')
    const child = document.createElement('span')
    panel.append(child)
    register('hotkey', panel)

    keydown({ key: 'k', target: child })

    expect(log).toEqual(['hotkey'])
  })

  it('does not move a shared capture listener', () => {
    const manager = HotkeyManager.getInstance()
    manager.register('X', () => {}, { capture: true })
    const later = () => log.push('later capture listener')
    document.addEventListener('keydown', later, true)
    cleanups.push(() => document.removeEventListener('keydown', later, true))
    register('hotkey', document, { capture: true, stopPropagation: false })

    keydown({ key: 'k', target: document.body })

    expect(log).toEqual(['hotkey', 'later capture listener'])
  })

  it('moves the listener when setOptions turns the option on', () => {
    const { child } = panelWithChild()
    const handle = register('hotkey', document, {
      afterDelegatedHandlers: false,
    })
    const stop = (event: Event) => {
      log.push('delegated')
      event.stopPropagation()
    }
    document.addEventListener('keydown', stop)
    cleanups.push(() => document.removeEventListener('keydown', stop))
    handle.setOptions({ afterDelegatedHandlers: true })

    child.focus()
    keydown({ key: 'k', target: child })

    expect(log).toEqual(['delegated'])
  })
})

describe('afterDelegatedHandlers after the target moves', () => {
  /** A same-origin iframe's document, like a Picture-in-Picture window's. */
  function frameDocument(): Document {
    const iframe = document.createElement('iframe')
    document.body.append(iframe)
    return iframe.contentDocument!
  }

  it('follows its element into another document', () => {
    const { panel, child } = panelWithChild()
    register('hotkey', panel)
    keydown({ key: 'k', target: child })
    const other = frameDocument()
    other.body.append(panel)

    child.focus()
    keydown({ key: 'k', target: child })
    keydown({ key: 'k', target: child })

    expect(log).toEqual(['hotkey', 'hotkey', 'hotkey'])
  })

  it('runs after handlers delegated in the new document', () => {
    const { panel, child } = panelWithChild()
    register('K', panel)
    register('J', panel, {}, 'J')
    const other = frameDocument()
    const delegated = (event: Event) => {
      const { key } = event as KeyboardEvent
      log.push(`delegated ${key}`)
      if (key === 'j') event.stopPropagation()
    }
    other.addEventListener('keydown', delegated)
    other.body.append(panel)

    child.focus()
    keydown({ key: 'k', target: child })
    keydown({ key: 'j', target: child })

    expect(log).toEqual(['delegated k', 'K', 'delegated j'])
  })

  it('follows its element into a closed shadow root', () => {
    const { panel, child } = panelWithChild()
    register('hotkey', panel)
    const host = document.createElement('div')
    document.body.append(host)
    host.attachShadow({ mode: 'closed' }).append(panel)

    keydown({ key: 'k', target: child })

    expect(log).toEqual(['hotkey'])
  })

  it('stops listening in the old document and leaves no listener after unregistering', () => {
    const { panel, child } = panelWithChild()
    const handle = register('hotkey', panel)
    const other = frameDocument()
    other.body.append(panel)
    const removeOld = vi.spyOn(document, 'removeEventListener')
    const removeNew = vi.spyOn(other, 'removeEventListener')
    cleanups.push(
      () => removeOld.mockRestore(),
      () => removeNew.mockRestore(),
    )

    keydown({ key: 'k', target: child })
    expect(removeOld.mock.calls.map(([type]) => type)).toEqual([
      'keydown',
      'keyup',
    ])
    handle.unregister()
    keydown({ key: 'k', target: child })

    expect(removeNew.mock.calls.map(([type]) => type)).toEqual([
      'keydown',
      'keyup',
    ])
    expect(log).toEqual(['hotkey'])
  })

  it('moves its listener when focus enters the element, before a key press', () => {
    const { panel, child } = panelWithChild()
    register('hotkey', panel)
    const other = frameDocument()
    other.body.append(panel)
    const addNew = vi.spyOn(other, 'addEventListener')
    cleanups.push(() => addNew.mockRestore())

    child.dispatchEvent(new FocusEvent('focusin', { bubbles: true }))

    expect(addNew.mock.calls.map(([type]) => type)).toEqual([
      'keydown',
      'keyup',
    ])
  })

  it('moves its listener on focus when the page stops focusin', () => {
    const { panel, child } = panelWithChild()
    register('hotkey', panel)
    const other = frameDocument()
    other.body.append(panel)
    other.addEventListener('focusin', (event) => event.stopPropagation(), true)
    const addNew = vi.spyOn(other, 'addEventListener')
    cleanups.push(() => addNew.mockRestore())

    child.dispatchEvent(new FocusEvent('focusin', { bubbles: true }))
    child.dispatchEvent(new FocusEvent('focus'))

    expect(addNew.mock.calls.map(([type]) => type)).toEqual([
      'keydown',
      'keyup',
    ])
  })

  it('keeps following for the hotkeys left on an element after one unregisters', () => {
    const { panel, child } = panelWithChild()
    const k = register('K', panel)
    const j = register('J', panel, {}, 'J')
    k.unregister()
    frameDocument().body.append(panel)

    keydown({ key: 'k', target: child })
    keydown({ key: 'j', target: child })
    const remove = vi.spyOn(panel, 'removeEventListener')
    j.unregister()

    expect(log).toEqual(['J'])
    expect(
      remove.mock.calls.map(([type, , capture]) => [type, capture]),
    ).toEqual([
      ['focus', true],
      ['focusin', true],
      ['keydown', true],
      ['keyup', true],
    ])
  })

  it('follows its element once setOptions turns the option on, and stops once it turns off', () => {
    const { panel, child } = panelWithChild()
    const handle = register('hotkey', panel, { afterDelegatedHandlers: false })
    handle.setOptions({ afterDelegatedHandlers: true })
    const other = frameDocument()
    other.body.append(panel)

    keydown({ key: 'k', target: child })
    handle.setOptions({ afterDelegatedHandlers: false })
    const remove = vi.spyOn(panel, 'removeEventListener')
    handle.unregister()

    expect(log).toEqual(['hotkey'])
    // Only the element's own listener is left to remove.
    expect(
      remove.mock.calls.map(([type, , capture]) => [type, capture]),
    ).toEqual([
      ['keydown', false],
      ['keyup', false],
    ])
  })

  it('fires a keyup hotkey after its element moves', () => {
    const { panel, child } = panelWithChild()
    register('hotkey', panel, { eventType: 'keyup' })
    frameDocument().body.append(panel)

    keydown({ key: 'k', target: child })
    keyup({ key: 'k', target: child })

    expect(log).toEqual(['hotkey'])
  })
})
