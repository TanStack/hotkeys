import { keydown, keyup } from '@tanstack/hotkeys-test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { isInputElement } from '../src/_event-target'
import { HotkeyManager } from '../src/hotkey-manager'
import type { HotkeyChord, HotkeyOptions } from '../src'

function register(hotkey: HotkeyChord, options: HotkeyOptions = {}) {
  const callback = vi.fn()
  HotkeyManager.getInstance().register(hotkey, callback, options)
  return callback
}

function renderAndFocus(markup: string, selector = 'input') {
  document.body.innerHTML = markup
  const element = document.querySelector<HTMLElement>(selector)!
  element.focus()
  return element
}

afterEach(() => {
  HotkeyManager.resetInstance()
  document.body.innerHTML = ''
})

describe('native inputs that are not text fields', () => {
  it.each(['checkbox', 'radio', 'range', 'color', 'file', 'image'])(
    'single-key hotkeys fire on a focused %s input',
    (type) => {
      const input = renderAndFocus(`<input type="${type}">`)
      expect(isInputElement(input)).toBe(false)
      const k = register('K')
      keydown({ key: 'k', target: input })
      expect(k).toHaveBeenCalledOnce()
    },
  )

  it.each([
    ['checkbox', ['Space'], ['ArrowDown']],
    ['radio', ['Space', 'ArrowDown', 'ArrowRight'], ['Enter']],
    [
      'range',
      ['ArrowLeft', 'ArrowUp', 'Home', 'End', 'PageUp', 'PageDown'],
      ['Space'],
    ],
    ['color', ['Enter', 'Space'], ['ArrowDown']],
    ['file', ['Enter', 'Space'], ['ArrowDown']],
    ['image', ['Enter', 'Space'], ['ArrowDown']],
  ] as const)(
    'a focused %s input keeps the keys it uses',
    (type, owned, free) => {
      const input = renderAndFocus(`<input type="${type}">`)
      for (const key of owned) {
        const callback = register(key)
        keydown({ key: key === 'Space' ? ' ' : key, target: input })
        expect(callback, key).not.toHaveBeenCalled()
      }
      for (const key of free) {
        const callback = register(key)
        keydown({ key, target: input })
        expect(callback, key).toHaveBeenCalledOnce()
      }
    },
  )

  it('single-key hotkeys fire on a read-only text input', () => {
    const input = renderAndFocus('<input type="text" readonly>')
    expect(isInputElement(input)).toBe(false)
    const k = register('K')
    keydown({ key: 'k', target: input })
    expect(k).toHaveBeenCalledOnce()
  })

  it('a read-only textarea lets single keys fire and keeps caret keys', () => {
    const area = renderAndFocus('<textarea readonly></textarea>', 'textarea')
    expect(isInputElement(area)).toBe(false)
    const k = register('K')
    const down = register('ArrowDown')
    keydown({ key: 'k', target: area })
    keydown({ key: 'ArrowDown', target: area })
    expect(k).toHaveBeenCalledOnce()
    expect(down).not.toHaveBeenCalled()
  })

  it('a read-only text input does not keep Up and Down', () => {
    const input = renderAndFocus('<input type="text" readonly>')
    const down = register('ArrowDown')
    keydown({ key: 'ArrowDown', target: input })
    expect(down).toHaveBeenCalledOnce()
  })

  it('a read-only text input keeps caret keys', () => {
    const input = renderAndFocus('<input type="text" readonly>')
    const home = register('Home')
    const left = register('ArrowLeft')
    keydown({ key: 'Home', target: input })
    keydown({ key: 'ArrowLeft', target: input })
    expect(home).not.toHaveBeenCalled()
    expect(left).not.toHaveBeenCalled()
  })

  it.each(['number', 'date', 'time', 'datetime-local', 'month', 'week', 'url'])(
    'a %s input still counts as a text field',
    (type) => {
      const input = renderAndFocus(`<input type="${type}">`)
      expect(isInputElement(input)).toBe(true)
    },
  )
})

describe('ARIA text roles', () => {
  it.each(['textbox', 'searchbox'])(
    'role="%s" blocks single keys but not Mod chords or Escape',
    (role) => {
      const element = renderAndFocus(
        `<div role="${role}" tabindex="0"></div>`,
        'div',
      )
      expect(isInputElement(element)).toBe(true)
      const k = register('K')
      const modK = register('Mod+K', { platform: 'linux' })
      const escape = register('Escape')
      keydown({ key: 'k', target: element })
      keydown({ key: 'k', ctrlKey: true, target: element })
      keydown({ key: 'Escape', target: element })
      expect(k).not.toHaveBeenCalled()
      expect(modK).toHaveBeenCalledOnce()
      expect(escape).toHaveBeenCalledOnce()
    },
  )

  it('reads the first role token, ignoring surrounding whitespace', () => {
    const element = renderAndFocus(
      '<div role="  textbox  menu" tabindex="0"></div>',
      'div',
    )
    expect(isInputElement(element)).toBe(true)
  })

  it('a hotkey targeted at the text role element still fires', () => {
    const element = renderAndFocus(
      '<div role="textbox" tabindex="0"></div>',
      'div',
    )
    const k = register('K', { target: element })
    keydown({ key: 'k', target: element })
    expect(k).toHaveBeenCalledOnce()
  })
})

let tagId = 0
function defineElement(
  setup: (host: HTMLElement) => void,
  formAssociated = false,
) {
  const tag = `x-field-${++tagId}`
  customElements.define(
    tag,
    class extends HTMLElement {
      static formAssociated = formAssociated
      connectedCallback() {
        setup(this)
      }
    },
  )
  return tag
}

describe('custom elements whose contents are hidden', () => {
  it('a text field in a closed shadow root blocks single keys', () => {
    const tag = defineElement((host) => {
      const root = host.attachShadow({ mode: 'closed' })
      root.innerHTML = '<input type="text">'
      root.querySelector('input')!.focus()
    })
    document.body.innerHTML = `<${tag}></${tag}>`
    const host = document.querySelector(tag)!
    expect(document.activeElement).toBe(host)

    const k = register('K')
    const modK = register('Mod+K', { platform: 'linux' })
    keydown({ key: 'k', composed: true, target: host })
    keydown({ key: 'k', ctrlKey: true, composed: true, target: host })
    expect(k).not.toHaveBeenCalled()
    expect(modK).toHaveBeenCalledOnce()
  })

  it('a form-associated element without a role blocks single keys', () => {
    const tag = defineElement((host) => (host.tabIndex = 0), true)
    document.body.innerHTML = `<${tag}></${tag}>`
    const host = document.querySelector<HTMLElement>(tag)!
    host.focus()
    const k = register('K')
    keydown({ key: 'k', target: host })
    expect(k).not.toHaveBeenCalled()
  })

  it('a form-associated element with a non-text role keeps only its keys', () => {
    const tag = defineElement((host) => (host.tabIndex = 0), true)
    document.body.innerHTML = `<${tag} role="checkbox"></${tag}>`
    const host = document.querySelector<HTMLElement>(tag)!
    host.focus()
    const k = register('K')
    keydown({ key: 'k', target: host })
    expect(k).toHaveBeenCalledOnce()
  })

  it('a focusable custom element without a shadow root does not block', () => {
    document.body.innerHTML = '<app-row tabindex="0"></app-row>'
    const row = document.querySelector<HTMLElement>('app-row')!
    row.focus()
    const k = register('K')
    keydown({ key: 'k', target: row })
    expect(k).toHaveBeenCalledOnce()
  })

  it('an open-root checkbox inside a form-associated host does not block', () => {
    const tag = defineElement((host) => {
      const root = host.attachShadow({ mode: 'open' })
      root.innerHTML = '<input type="checkbox">'
    }, true)
    document.body.innerHTML = `<${tag}></${tag}>`
    const inner = document
      .querySelector(tag)!
      .shadowRoot!.querySelector('input')!
    inner.focus()
    const k = register('K')
    keydown({ key: 'k', composed: true, target: inner })
    expect(k).toHaveBeenCalledOnce()
  })
})

describe('hasActiveRegistration with shadow DOM focus', () => {
  function renderSlotted() {
    document.body.innerHTML = '<div id="host"><button>Slotted</button></div>'
    const host = document.getElementById('host')!
    const root = host.attachShadow({ mode: 'open' })
    root.innerHTML =
      '<div id="wrapper"><slot></slot><button id="inner">Inner</button></div>'
    const slotted = host.querySelector('button')!
    // happy-dom doesn't assign slots; browsers set this to the slot.
    Object.defineProperty(slotted, 'assignedSlot', {
      value: root.querySelector('slot'),
    })
    return {
      wrapper: root.getElementById('wrapper')!,
      slotted,
      inner: root.getElementById('inner')!,
    }
  }

  it('is true when focus is on content slotted into the target', () => {
    const { wrapper, slotted } = renderSlotted()
    register('Shift+Q', { target: wrapper })
    slotted.focus()
    expect(HotkeyManager.getInstance().hasActiveRegistration('Shift+Q')).toBe(
      true,
    )
  })

  it('is true when focus is on a shadow child of the target', () => {
    const { wrapper, inner } = renderSlotted()
    register('Shift+Q', { target: wrapper })
    inner.focus()
    expect(HotkeyManager.getInstance().hasActiveRegistration('Shift+Q')).toBe(
      true,
    )
  })

  it('is true when focus is in a nested open shadow root inside the target', () => {
    document.body.innerHTML = '<section><div id="outer"></div></section>'
    const target = document.querySelector('section')!
    const outer = document
      .getElementById('outer')!
      .attachShadow({ mode: 'open' })
    outer.innerHTML = '<div id="inner-host"></div>'
    const inner = outer
      .getElementById('inner-host')!
      .attachShadow({ mode: 'open' })
    inner.innerHTML = '<button>Deep</button>'
    register('Shift+Q', { target })
    inner.querySelector('button')!.focus()
    expect(HotkeyManager.getInstance().hasActiveRegistration('Shift+Q')).toBe(
      true,
    )
  })

  it('is false when focus is outside the target', () => {
    const { wrapper } = renderSlotted()
    document.body.insertAdjacentHTML(
      'beforeend',
      '<button id="out">Out</button>',
    )
    register('Shift+Q', { target: wrapper })
    document.getElementById('out')!.focus()
    expect(HotkeyManager.getInstance().hasActiveRegistration('Shift+Q')).toBe(
      false,
    )
  })
})

describe('what does not block a hotkey', () => {
  it('a radiogroup keeps Space but not letters', () => {
    const group = renderAndFocus(
      '<div role="radiogroup" tabindex="0"></div>',
      'div',
    )
    const space = register('Space')
    const k = register('K')
    keydown({ key: ' ', target: group })
    keydown({ key: 'k', target: group })
    expect(space).not.toHaveBeenCalled()
    expect(k).toHaveBeenCalledOnce()
  })

  it('an image map area with an href keeps Enter', () => {
    document.body.innerHTML =
      '<map name="m"><area id="with" href="#a"><area id="without"></map>'
    const enter = register('Enter')
    keydown({ key: 'Enter', target: document.getElementById('with')! })
    expect(enter).not.toHaveBeenCalled()
    keydown({ key: 'Enter', target: document.getElementById('without')! })
    expect(enter).toHaveBeenCalledOnce()
  })

  it('a hotkey targeted at a custom element with hidden contents still fires', () => {
    const tag = defineElement((host) => {
      const root = host.attachShadow({ mode: 'closed' })
      root.innerHTML = '<input type="text">'
      root.querySelector('input')!.focus()
    })
    document.body.innerHTML = `<${tag}></${tag}>`
    const host = document.querySelector<HTMLElement>(tag)!
    const k = register('K', { target: host })
    keydown({ key: 'k', composed: true, target: host })
    expect(k).toHaveBeenCalledOnce()
  })

  it('a custom element with hidden contents outside the target does not block it', () => {
    const tag = defineElement((host) => {
      const root = host.attachShadow({ mode: 'closed' })
      root.innerHTML = '<input type="text">'
      root.querySelector('input')!.focus()
    })
    document.body.innerHTML = `<${tag}></${tag}><div id="panel" tabindex="0"></div>`
    const panel = document.getElementById('panel')!
    const k = register('K', { target: panel })
    // The event starts inside the target, so focus elsewhere doesn't matter
    keydown({ key: 'k', composed: true, target: panel })
    expect(k).toHaveBeenCalledOnce()
  })

  it('a focused text field outside an element target does not block it', () => {
    document.body.innerHTML =
      '<input id="field" type="text"><div id="panel" tabindex="0"></div>'
    document.getElementById('field')!.focus()
    const panel = document.getElementById('panel')!
    const k = register('K', { target: panel })
    keydown({ key: 'k', target: panel })
    expect(k).toHaveBeenCalledOnce()
  })

  it('a text field inside the target blocks it, but the target itself does not', () => {
    document.body.innerHTML =
      '<div id="editor" contenteditable="true"><span id="inner"></span></div>'
    const editor = document.getElementById('editor')!
    const k = register('K', { target: editor })
    keydown({ key: 'k', target: document.getElementById('inner')! })
    expect(k).not.toHaveBeenCalled()
  })

  it('a key dispatched on the document checks the focused element', () => {
    const input = renderAndFocus('<input type="text">')
    const k = register('K')
    keydown({ key: 'k', target: document })
    expect(k).not.toHaveBeenCalled()
    input.blur()
    keydown({ key: 'k', target: document })
    expect(k).toHaveBeenCalledOnce()
  })

  it('a key dispatched on the document checks focus inside open shadow roots', () => {
    document.body.innerHTML = '<div id="host"></div>'
    const root = document.getElementById('host')!.attachShadow({ mode: 'open' })
    root.innerHTML =
      '<div role="menu"><div role="menuitem" tabindex="0"></div></div>'
    root.querySelector<HTMLElement>('[role="menuitem"]')!.focus()
    const down = register('ArrowDown')
    keydown({ key: 'ArrowDown', composed: true, target: document })
    expect(down).not.toHaveBeenCalled()
  })
})

describe('characters typed into a text field', () => {
  it('reach only the hotkeys that take them', () => {
    const input = renderAndFocus('<input type="text">')
    const k = register('K')
    keydown({ key: 'k', target: input })
    expect(k).not.toHaveBeenCalled()

    const j = register('J', { ignoreInputs: false })
    const l = register('L', { target: input })
    keydown({ key: 'j', target: input })
    keydown({ key: 'l', target: input })
    keydown({ key: 'k', target: input })
    expect(j).toHaveBeenCalledOnce()
    expect(l).toHaveBeenCalledOnce()
    expect(k).not.toHaveBeenCalled()
  })

  it('still end a keyup hotkey pressed before them', () => {
    const input = renderAndFocus('<input type="text">')
    const escape = register('Escape', { eventType: 'keyup' })
    keydown({ key: 'Escape', target: input })
    keydown({ key: 'j', target: input })
    keyup({ key: 'Escape', target: input })
    expect(escape).not.toHaveBeenCalled()
  })

  it('keeps the first keyup input check even when no chord matched the press', () => {
    const target = renderAndFocus('<input>')
    register('J', { capture: true, eventType: 'keyup' })
    const callback = vi.fn()
    HotkeyManager.getInstance().register(['K', 'M'], callback, {
      eventType: 'keyup',
    })
    target.addEventListener('keyup', () => target.setAttribute('readonly', ''))

    // Capture sees the writable field, so the K release cannot start K M
    // even though the field becomes read-only before the sequence sees it.
    for (const key of ['k', 'm']) {
      keydown({ key, target })
      keyup({ key, target })
    }
    expect(callback).not.toHaveBeenCalled()
  })

  it('keeps listener order when a chord changes phase and a physical key is disabled', () => {
    const manager = HotkeyManager.getInstance()
    const calls: Array<string> = []
    const moved = manager.register('A', () => calls.push('moved'), {
      capture: true,
    })
    manager.register('A', () => calls.push('existing'), {
      conflictBehavior: 'allow',
    })
    manager.register('[KeyA]', () => calls.push('physical'), { enabled: false })
    moved.setOptions({ capture: false })
    keydown({ key: 'a', code: 'KeyA', target: document.body })
    expect(calls).toEqual(['existing', 'moved'])
  })

  it('checks later sequences that opt in to typing after a protected sequence', () => {
    const target = renderAndFocus('<input>')
    const manager = HotkeyManager.getInstance()
    const callback = vi.fn()
    manager.register(['G', 'G'], vi.fn())
    const handle = manager.register(['G', 'K'], callback)
    keydown({ key: 'g', target })
    keyup({ key: 'g', target })
    handle.setOptions({ ignoreInputs: false })
    for (const key of ['g', 'k']) {
      keydown({ key, target })
      keyup({ key, target })
    }
    expect(callback).toHaveBeenCalledOnce()
  })

  it('keeps the input decision from capture when a listener toggles readOnly', () => {
    const target = renderAndFocus('<input>')
    register('J', { capture: true })
    const k = register('K')
    target.addEventListener('keydown', () => target.toggleAttribute('readonly'))

    // The field was writable when capture first checked it.
    keydown({ key: 'k', target })
    expect(k).not.toHaveBeenCalled()
    keyup({ key: 'k', target })

    // The next press starts read-only and becomes writable before bubbling.
    keydown({ key: 'k', target })
    expect(k).toHaveBeenCalledOnce()
  })

  it('preserves opted-in shortcuts on both sides of the first protected chord', () => {
    const target = renderAndFocus('<input>')
    const before = register('K', { ignoreInputs: false })
    const protectedKey = register('J')
    const after = register('K', {
      ignoreInputs: false,
      conflictBehavior: 'allow',
    })
    keydown({ key: 'k', target })
    keydown({ key: 'j', target })
    expect(before).toHaveBeenCalledOnce()
    expect(after).toHaveBeenCalledOnce()
    expect(protectedKey).not.toHaveBeenCalled()
  })

  it('picks up changes to release handling and enabled getters between presses', () => {
    const target = renderAndFocus('<input>')
    const callback = vi.fn()
    const handle = HotkeyManager.getInstance().register('K', callback, {
      ignoreInputs: false,
      enabled: false,
    })
    const press = () => keydown({ key: 'k', code: 'KeyK', target })
    const release = () => keyup({ key: 'k', code: 'KeyK', target })
    press()
    release()
    handle.setOptions({ enabled: true, eventType: 'keyup' })
    press()
    expect(callback).not.toHaveBeenCalled()
    release()
    expect(callback).toHaveBeenCalledOnce()

    let enabled = false
    handle.setOptions({ eventType: 'keydown', enabled: () => enabled })
    target.addEventListener(
      'keydown',
      () => {
        enabled = true
      },
      { once: true },
    )
    press()
    expect(callback).toHaveBeenCalledOnce()
    release()
    press()
    expect(callback).toHaveBeenCalledTimes(2)
  })

  it('lets a modifier-led sequence finish on a plain character', () => {
    const target = renderAndFocus('<input>')
    const save = vi.fn()
    HotkeyManager.getInstance().register(['Control+K', 'S'], save)
    keydown({ key: 'k', ctrlKey: true, target })
    keyup({ key: 'k', ctrlKey: true, target })
    keydown({ key: 's', target })
    expect(save).toHaveBeenCalledOnce()
  })

  it('uses the latest input policy and listener membership for each press', () => {
    const target = renderAndFocus('<input>')
    const manager = HotkeyManager.getInstance()
    const callback = vi.fn()
    const handle = manager.register('K', callback)
    const press = () => keydown({ key: 'k', target })
    press()
    handle.setOptions({ ignoreInputs: false })
    press()
    expect(callback).toHaveBeenCalledOnce()

    handle.setOptions({ ignoreInputs: 'auto' })
    const own = register('K', { target, stopPropagation: false })
    press()
    expect(own).toHaveBeenCalledOnce()
    expect(callback).toHaveBeenCalledOnce()
    const other = register('K', {
      ignoreInputs: false,
      conflictBehavior: 'allow',
    })
    handle.unregister()
    press()
    expect(other).toHaveBeenCalledOnce()
  })

  it('keeps a matched release for the bubble listener after capture ends the press', () => {
    const target = renderAndFocus('<input>')
    register('Escape', { capture: true })
    const save = register('Control+S', { eventType: 'keyup' })
    keydown({ key: 's', code: 'KeyS', ctrlKey: true, target })
    // Another listener swallowed the Control release.
    keyup({ key: 's', code: 'KeyS', target })
    expect(save).toHaveBeenCalledOnce()
  })
})

describe('focus that moves during a key press', () => {
  // Presses K on the body while the page's own listener moves focus into a
  // text field, between a capture-phase `J` hotkey and the bubble-phase `K`.
  function pressWhileFocusMoves(earlier: HotkeyOptions) {
    document.body.innerHTML = '<input>'
    const input = document.querySelector('input')!
    register('J', { ...earlier, capture: true })
    const k = register('K')
    const focusInput = () => input.focus()
    document.body.addEventListener('keydown', focusInput)
    keydown({ key: 'k', target: document.body })
    document.body.removeEventListener('keydown', focusInput)
    expect(document.activeElement).toBe(input)
    return k
  }

  it('judges every hotkey by the focus read for the first one that skips text fields', () => {
    // `J` is for another key, but it reads focus first, on the body.
    expect(pressWhileFocusMoves({})).toHaveBeenCalledOnce()
  })

  it('reads focus later when no earlier hotkey skips text fields', () => {
    // `J` never asks, so `K` is the first to read focus, now in the field.
    expect(pressWhileFocusMoves({ ignoreInputs: false })).not.toHaveBeenCalled()
  })
})

describe('keys dispatched by tests', () => {
  it('an unfocused custom element is not a hidden text field', () => {
    // Component tests often dispatch keys on a host element such as <app-root>
    document.body.innerHTML = '<app-root></app-root>'
    const k = register('K')
    keydown({ key: 'k', target: document.querySelector('app-root')! })
    expect(k).toHaveBeenCalledOnce()
  })

  it('a key dispatched on an ancestor of the focused text field is blocked', () => {
    document.body.innerHTML =
      '<div id="panel"><input id="field" type="text"></div>'
    document.getElementById('field')!.focus()
    const panel = document.getElementById('panel')!
    const k = register('K', { target: panel })
    keydown({ key: 'k', target: panel })
    expect(k).not.toHaveBeenCalled()
  })
})

describe('hotkeys in an iframe', () => {
  function renderFrame() {
    const iframe = document.createElement('iframe')
    document.body.appendChild(iframe)
    const doc = iframe.contentDocument!
    doc.body.innerHTML = '<div id="panel"><input id="field" type="text"></div>'
    const field = doc.getElementById('field')!
    field.focus()
    return {
      doc,
      win: iframe.contentWindow!,
      panel: doc.getElementById('panel')!,
      field,
    }
  }

  it.each(['document', 'window', 'element'] as const)(
    'reads focus from the iframe for a %s target',
    (kind) => {
      const { doc, win, panel } = renderFrame()
      const target = kind === 'document' ? doc : kind === 'window' ? win : panel
      const k = register('K', { target })
      keydown({ key: 'k', target: kind === 'element' ? panel : doc })
      expect(k).not.toHaveBeenCalled()
    },
  )
})

describe('the keys each control keeps', () => {
  const KEYS = [
    'ArrowUp',
    'ArrowDown',
    'ArrowLeft',
    'ArrowRight',
    'Home',
    'End',
    'PageUp',
    'PageDown',
    'Enter',
    'Space',
    'k',
  ] as const
  type Key = (typeof KEYS)[number]
  const ARROWS: Array<Key> = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']
  const UP_DOWN: Array<Key> = ['ArrowUp', 'ArrowDown']
  const LEFT_RIGHT: Array<Key> = ['ArrowLeft', 'ArrowRight']
  const EDGES: Array<Key> = ['Home', 'End']
  const PAGES: Array<Key> = ['PageUp', 'PageDown']
  const ACTIVATE: Array<Key> = ['Enter', 'Space']

  // [focused markup, keys it keeps]. Every other key in KEYS must fire.
  const CASES: Array<[string, Array<Key>]> = [
    ['<div role="menu">', [...ARROWS, ...EDGES, ...ACTIVATE, 'k']],
    ['<div role="menubar">', [...ARROWS, ...EDGES, ...ACTIVATE, 'k']],
    ['<div role="tree">', [...ARROWS, ...EDGES, ...ACTIVATE, 'k']],
    ['<div role="listbox">', [...UP_DOWN, ...EDGES, ...ACTIVATE, 'k']],
    [
      '<div role="listbox" aria-orientation="horizontal">',
      [...LEFT_RIGHT, ...EDGES, ...ACTIVATE, 'k'],
    ],
    ['<div role="combobox">', [...UP_DOWN, ...EDGES, ...ACTIVATE, 'k']],
    ['<div role="tablist">', [...LEFT_RIGHT, ...EDGES, ...ACTIVATE]],
    [
      '<div role="tablist" aria-orientation="vertical">',
      [...UP_DOWN, ...EDGES, ...ACTIVATE],
    ],
    ['<div role="toolbar">', [...LEFT_RIGHT, ...EDGES]],
    [
      '<div role="toolbar" aria-orientation="vertical">',
      [...UP_DOWN, ...EDGES],
    ],
    ['<div role="grid">', [...ARROWS, ...EDGES, ...PAGES, ...ACTIVATE]],
    ['<div role="treegrid">', [...ARROWS, ...EDGES, ...PAGES, ...ACTIVATE]],
    ['<div role="radiogroup">', [...ARROWS, 'Space']],
    ['<div role="slider">', [...ARROWS, ...EDGES, ...PAGES]],
    ['<div role="spinbutton">', [...UP_DOWN, ...EDGES, ...PAGES]],
    ['<div role="button">', ACTIVATE],
    ['<div role="tab">', ACTIVATE],
    ['<div role="option">', ACTIVATE],
    ['<div role="treeitem">', ACTIVATE],
    ['<div role="menuitem">', ACTIVATE],
    ['<div role="menuitemcheckbox">', ACTIVATE],
    ['<div role="menuitemradio">', ACTIVATE],
    ['<div role="link">', ['Enter']],
    ['<div role="checkbox">', ['Space']],
    ['<div role="switch">', ['Space']],
    ['<div role="radio">', ['Space']],
    ['<button>', ACTIVATE],
    ['<summary>', ACTIVATE],
    ['<a href="#x">', ['Enter']],
    ['<a>', []],
    ['<input type="button">', ACTIVATE],
    ['<input type="submit">', ACTIVATE],
    ['<input type="reset">', ACTIVATE],
    ['<input type="image">', ACTIVATE],
    ['<input type="color">', ACTIVATE],
    ['<input type="file">', ACTIVATE],
    ['<input type="checkbox">', ['Space']],
    ['<input type="radio">', [...ARROWS, 'Space']],
    ['<input type="range">', [...ARROWS, ...EDGES, ...PAGES]],
    ['<input type="text" readonly>', [...LEFT_RIGHT, ...EDGES]],
    ['<textarea readonly>', [...ARROWS, ...EDGES, ...PAGES]],
    ['<div>', []],
  ]

  it.each(CASES)('%s keeps %j', (markup, kept) => {
    const tag = /^<(\w+)/.exec(markup)![1]!
    const isVoid = tag === 'input'
    document.body.innerHTML = isVoid ? markup : `${markup}</${tag}>`
    const element = document.body.firstElementChild as HTMLElement
    element.tabIndex = 0
    element.focus()
    for (const key of KEYS) {
      const callback = register((key === 'k' ? 'K' : key) as HotkeyChord)
      keydown({ key: key === 'Space' ? ' ' : key, target: element })
      if (kept.includes(key)) expect(callback, key).not.toHaveBeenCalled()
      else expect(callback, key).toHaveBeenCalledOnce()
      HotkeyManager.resetInstance()
    }
  })
})
