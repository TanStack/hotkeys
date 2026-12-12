import { keyEvent, keydown, keyup } from '@tanstack/hotkeys-test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { HotkeyManager, toHotkeyRegistrationView } from '../src/hotkey-manager'
import { createSequenceMatcher } from '../src/match'
import type {
  HotkeySequenceRegistrationView,
  HotkeySequenceOptions as SequenceOptions,
} from '../src/hotkey-manager'
import type {
  HotkeyChord,
  HotkeyEventType,
  HotkeySequence,
} from '../src/hotkey.types'

/** Reads a sequence registration's public view, including match progress. */
function sequenceView(id: string): HotkeySequenceRegistrationView {
  const registration = HotkeyManager.getInstance().registrations.state.get(id)
  return toHotkeyRegistrationView(
    registration!,
  ) as HotkeySequenceRegistrationView
}

/**
 * Helper to dispatch a keyboard event from a specific element.
 * Focuses the element first to set document.activeElement, then dispatches
 * on the element so listeners attached to it receive the event.
 */
function dispatchKeyFromElement(
  element: HTMLElement,
  key: string,
  options: {
    eventType?: HotkeyEventType
    ctrlKey?: boolean
    shiftKey?: boolean
    altKey?: boolean
    metaKey?: boolean
  } = {},
): KeyboardEvent {
  // Focus the element so document.activeElement is set
  element.focus()

  const { eventType = 'keydown', ...init } = options
  return keyEvent(eventType, { key, ...init, target: element })
}

describe('HotkeyManager', () => {
  beforeEach(() => {
    HotkeyManager.resetInstance()
    vi.useFakeTimers()
  })

  afterEach(() => {
    HotkeyManager.resetInstance()
    vi.useRealTimers()
  })

  describe('singleton pattern', () => {
    it('should return the same instance', () => {
      const instance1 = HotkeyManager.getInstance()
      const instance2 = HotkeyManager.getInstance()
      expect(instance1).toBe(instance2)
    })
  })

  describe('sequence registration', () => {
    it('should register a sequence', () => {
      const manager = HotkeyManager.getInstance()
      const callback = vi.fn()

      manager.register(['G', 'G'], callback)

      expect(manager.getRegistrationCount()).toBe(1)
    })

    it('should unregister a sequence', () => {
      const manager = HotkeyManager.getInstance()
      const callback = vi.fn()

      const handle = manager.register(['G', 'G'], callback)
      expect(manager.getRegistrationCount()).toBe(1)

      handle.unregister()
      expect(manager.getRegistrationCount()).toBe(0)
    })

    it('should keep registration when disabled and skip callback until re-enabled', () => {
      const manager = HotkeyManager.getInstance()
      const callback = vi.fn()

      const handle = manager.register(['G', 'G'], callback, { enabled: false })

      expect(manager.getRegistrationCount()).toBe(1)
      expect(
        [...manager.registrations.state.values()][0]?.options.enabled,
      ).toBe(false)

      keydown({ key: 'g', target: document })
      keydown({ key: 'g', target: document })
      expect(callback).not.toHaveBeenCalled()

      handle.setOptions({ enabled: true })
      keydown({ key: 'g', target: document })
      keydown({ key: 'g', target: document })
      expect(callback).toHaveBeenCalledTimes(1)
    })

    it('should return handle with callback and setOptions', () => {
      const manager = HotkeyManager.getInstance()
      const callback1 = vi.fn()
      const callback2 = vi.fn()

      const handle = manager.register(['G', 'G'], callback1)

      expect(handle.id).toBeDefined()
      expect(handle.isActive).toBe(true)

      handle.callback = callback2
      keydown({ key: 'g', target: document })
      keydown({ key: 'g', target: document })
      expect(callback2).toHaveBeenCalledTimes(1)
      expect(callback1).not.toHaveBeenCalled()

      handle.setOptions({ timeout: 2000 })
      handle.unregister()
      expect(handle.isActive).toBe(false)
    })

    it('should register nothing for an empty sequence', () => {
      const manager = HotkeyManager.getInstance()
      const handle = manager.register([], vi.fn())
      expect(handle.isActive).toBe(false)
      expect(manager.registrations.state.size).toBe(0)
    })
  })

  describe('sequence matching', () => {
    it('should trigger callback when sequence is completed', () => {
      const manager = HotkeyManager.getInstance()
      const callback = vi.fn()

      manager.register(['G', 'G'], callback)

      keydown({ key: 'g', target: document })
      expect(callback).not.toHaveBeenCalled()

      keydown({ key: 'g', target: document })
      expect(callback).toHaveBeenCalledTimes(1)
    })

    it('should expose partial match progress on the registrations store', () => {
      const manager = HotkeyManager.getInstance()
      const callback = vi.fn()
      const handle = manager.register(['G', 'G'], callback)
      const id = handle.id

      keydown({ key: 'g', target: document })
      expect(callback).not.toHaveBeenCalled()
      expect(sequenceView(id).matchedStepCount).toBe(1)
      expect(sequenceView(id).partialMatchLastKeyTime).toBeGreaterThan(0)

      keydown({ key: 'g', target: document })
      expect(callback).toHaveBeenCalledTimes(1)
      expect(sequenceView(id).matchedStepCount).toBe(0)
    })

    it('should increment triggerCount on the registrations store when a sequence completes', () => {
      const manager = HotkeyManager.getInstance()
      const callback = vi.fn()
      const handle = manager.register(['G', 'G'], callback)
      const id = handle.id

      expect(manager.registrations.state.get(id)?.triggerCount).toBe(0)

      keydown({ key: 'g', target: document })
      keydown({ key: 'g', target: document })
      expect(callback).toHaveBeenCalledTimes(1)
      expect(manager.registrations.state.get(id)?.triggerCount).toBe(1)

      keydown({ key: 'g', target: document })
      keydown({ key: 'g', target: document })
      expect(callback).toHaveBeenCalledTimes(2)
      expect(manager.registrations.state.get(id)?.triggerCount).toBe(2)
    })

    it('should pass context to callback', () => {
      const manager = HotkeyManager.getInstance()
      const callback = vi.fn()

      manager.register(['D', 'D'], callback)

      keydown({ key: 'd', target: document })
      keydown({ key: 'd', target: document })

      expect(callback).toHaveBeenCalledWith(
        expect.any(KeyboardEvent),
        expect.objectContaining({
          hotkey: ['D', 'D'],
        }),
      )
    })

    it('should reset on wrong key', () => {
      const manager = HotkeyManager.getInstance()
      const callback = vi.fn()

      manager.register(['G', 'G'], callback)

      keydown({ key: 'g', target: document })
      keydown({ key: 'x', target: document }) // Wrong key
      keydown({ key: 'g', target: document }) // Start over
      expect(callback).not.toHaveBeenCalled()

      keydown({ key: 'g', target: document })
      expect(callback).toHaveBeenCalledTimes(1)
    })

    it('should restart sequence if first key of sequence is pressed', () => {
      const manager = HotkeyManager.getInstance()
      const callback = vi.fn()

      manager.register(['G', 'G'], callback)

      keydown({ key: 'g', target: document })
      keydown({ key: 'g', target: document })
      expect(callback).toHaveBeenCalledTimes(1)

      // Press g g again
      keydown({ key: 'g', target: document })
      keydown({ key: 'g', target: document })
      expect(callback).toHaveBeenCalledTimes(2)
    })
  })

  describe('timeout', () => {
    it('should reset sequence after timeout', () => {
      const manager = HotkeyManager.getInstance()
      const callback = vi.fn()

      manager.register(['G', 'G'], callback, { timeout: 500 })

      keydown({ key: 'g', target: document })
      vi.advanceTimersByTime(600) // Exceed timeout
      keydown({ key: 'g', target: document })

      expect(callback).not.toHaveBeenCalled()
    })

    it.each([Infinity, 2 ** 31])('timeout: %s starts no timer', (timeout) => {
      const manager = HotkeyManager.getInstance()
      const callback = vi.fn()
      manager.register(['G', 'G'], callback, { timeout })

      keydown({ key: 'g', target: document })
      expect(vi.getTimerCount()).toBe(0)
      vi.advanceTimersByTime(86_400_000)
      keydown({ key: 'g', target: document })
      expect(callback).toHaveBeenCalledTimes(1)
    })

    it('should complete sequence within timeout', () => {
      const manager = HotkeyManager.getInstance()
      const callback = vi.fn()

      manager.register(['G', 'G'], callback, { timeout: 500 })

      keydown({ key: 'g', target: document })
      vi.advanceTimersByTime(400) // Within timeout
      keydown({ key: 'g', target: document })

      expect(callback).toHaveBeenCalledTimes(1)
    })
  })

  describe('ignoreInputs option', () => {
    it('should ignore single-key sequences in input elements by default', () => {
      const manager = HotkeyManager.getInstance()
      const callback = vi.fn()

      manager.register(['G', 'G'], callback)

      const input = document.createElement('input')
      document.body.appendChild(input)

      dispatchKeyFromElement(input, 'g')
      dispatchKeyFromElement(input, 'g')

      expect(callback).not.toHaveBeenCalled()

      document.body.removeChild(input)
    })

    it('should ignore single-key sequences in textarea elements by default', () => {
      const manager = HotkeyManager.getInstance()
      const callback = vi.fn()

      manager.register(['G', 'G'], callback)

      const textarea = document.createElement('textarea')
      document.body.appendChild(textarea)

      dispatchKeyFromElement(textarea, 'g')
      dispatchKeyFromElement(textarea, 'g')

      expect(callback).not.toHaveBeenCalled()

      document.body.removeChild(textarea)
    })

    it('should ignore single-key sequences in a shadow-dom textarea by default', () => {
      const manager = HotkeyManager.getInstance()
      const callback = vi.fn()

      manager.register(['G', 'G'], callback)

      const host = document.createElement('div')
      const shadowRoot = host.attachShadow({ mode: 'open' })
      const textarea = document.createElement('textarea')
      shadowRoot.appendChild(textarea)
      document.body.appendChild(host)

      textarea.focus()
      keydown({ key: 'g', composed: true, target: textarea })
      keydown({ key: 'g', composed: true, target: textarea })

      expect(callback).not.toHaveBeenCalled()

      document.body.removeChild(host)
    })

    it('should ignore single-key sequences in contenteditable elements by default', () => {
      const manager = HotkeyManager.getInstance()
      const callback = vi.fn()

      manager.register(['G', 'G'], callback)

      const div = document.createElement('div')
      div.contentEditable = 'true'
      document.body.appendChild(div)

      dispatchKeyFromElement(div, 'g')
      dispatchKeyFromElement(div, 'g')

      expect(callback).not.toHaveBeenCalled()

      document.body.removeChild(div)
    })

    it('should fire sequences starting with Mod key in inputs by default', () => {
      const manager = HotkeyManager.getInstance()
      const callback = vi.fn()

      manager.register(['Mod+K', 'S'], callback, { platform: 'mac' })

      const input = document.createElement('input')
      document.body.appendChild(input)

      dispatchKeyFromElement(input, 'k', { metaKey: true })
      dispatchKeyFromElement(input, 's')

      expect(callback).toHaveBeenCalledTimes(1)

      document.body.removeChild(input)
    })

    it('should respect explicit ignoreInputs: true even for Mod sequences', () => {
      const manager = HotkeyManager.getInstance()
      const callback = vi.fn()

      manager.register(['Mod+K', 'S'], callback, {
        platform: 'mac',
        ignoreInputs: true,
      })

      const input = document.createElement('input')
      document.body.appendChild(input)

      dispatchKeyFromElement(input, 'k', { metaKey: true })
      dispatchKeyFromElement(input, 's')

      expect(callback).not.toHaveBeenCalled()

      document.body.removeChild(input)
    })

    it('should respect explicit ignoreInputs: false for single-key sequences', () => {
      const manager = HotkeyManager.getInstance()
      const callback = vi.fn()

      manager.register(['G', 'G'], callback, { ignoreInputs: false })

      const input = document.createElement('input')
      document.body.appendChild(input)

      dispatchKeyFromElement(input, 'g')
      dispatchKeyFromElement(input, 'g')

      expect(callback).toHaveBeenCalledTimes(1)

      document.body.removeChild(input)
    })

    it('should fire single-key sequences outside of input elements', () => {
      const manager = HotkeyManager.getInstance()
      const callback = vi.fn()

      manager.register(['G', 'G'], callback)

      // dispatch from a non-input element
      keydown({ key: 'g', target: document })
      keydown({ key: 'g', target: document })

      expect(callback).toHaveBeenCalledTimes(1)
    })

    it('should not ignore button-type inputs', () => {
      const manager = HotkeyManager.getInstance()
      const callback = vi.fn()

      manager.register(['G', 'G'], callback)

      const button = document.createElement('input')
      button.type = 'button'
      document.body.appendChild(button)

      dispatchKeyFromElement(button, 'g')
      dispatchKeyFromElement(button, 'g')

      expect(callback).toHaveBeenCalledTimes(1)

      document.body.removeChild(button)
    })

    it('should fire sequence when target is the input element itself', () => {
      const manager = HotkeyManager.getInstance()
      const callback = vi.fn()

      const input = document.createElement('input')
      document.body.appendChild(input)

      manager.register(['G', 'G'], callback, { target: input })

      dispatchKeyFromElement(input, 'g')
      dispatchKeyFromElement(input, 'g')

      expect(callback).toHaveBeenCalledTimes(1)

      document.body.removeChild(input)
    })

    it('should ignore sequences when activeElement is an input but event.target is different (React Aria pattern)', () => {
      const manager = HotkeyManager.getInstance()
      const callback = vi.fn()

      manager.register(['G', 'G'], callback)

      const input = document.createElement('input')
      input.type = 'text'
      const listItem = document.createElement('li')
      document.body.appendChild(input)
      document.body.appendChild(listItem)

      input.focus()

      for (let i = 0; i < 2; i++) {
        const event = keydown({ key: 'g' })
        Object.defineProperty(event, 'target', {
          value: listItem,
          writable: false,
          configurable: true,
        })
        Object.defineProperty(event, 'currentTarget', {
          value: document,
          writable: false,
          configurable: true,
        })
        document.dispatchEvent(event)
      }

      expect(callback).not.toHaveBeenCalled()

      document.body.removeChild(input)
      document.body.removeChild(listItem)
    })

    it('should fire Mod sequences when activeElement is an input but event.target is different (React Aria pattern)', () => {
      const manager = HotkeyManager.getInstance()
      const callback = vi.fn()

      manager.register(['Mod+K', 'S'], callback, { platform: 'mac' })

      const input = document.createElement('input')
      input.type = 'text'
      const listItem = document.createElement('li')
      document.body.appendChild(input)
      document.body.appendChild(listItem)

      input.focus()

      const event1 = keydown({ key: 'k', metaKey: true })
      Object.defineProperty(event1, 'target', {
        value: listItem,
        writable: false,
        configurable: true,
      })
      Object.defineProperty(event1, 'currentTarget', {
        value: document,
        writable: false,
        configurable: true,
      })
      document.dispatchEvent(event1)

      const event2 = keydown({ key: 's' })
      Object.defineProperty(event2, 'target', {
        value: listItem,
        writable: false,
        configurable: true,
      })
      Object.defineProperty(event2, 'currentTarget', {
        value: document,
        writable: false,
        configurable: true,
      })
      document.dispatchEvent(event2)

      expect(callback).toHaveBeenCalledTimes(1)

      document.body.removeChild(input)
      document.body.removeChild(listItem)
    })

    it('should ignore sequences when listener target is inside an iframe and focus is in an input there', () => {
      const manager = HotkeyManager.getInstance()
      const callback = vi.fn()
      const iframe = document.createElement('iframe')
      document.body.appendChild(iframe)
      const idoc = iframe.contentDocument
      expect(idoc).toBeTruthy()
      if (!idoc) {
        document.body.removeChild(iframe)
        return
      }

      const container = idoc.createElement('div')
      const input = idoc.createElement('input')
      input.type = 'text'
      container.appendChild(input)
      idoc.body.appendChild(container)

      const handle = manager.register(['G', 'G'], callback, {
        target: container,
      })

      input.focus()
      for (let i = 0; i < 2; i++) {
        const event = keydown({ key: 'g' })
        Object.defineProperty(event, 'currentTarget', {
          value: container,
          writable: false,
          configurable: true,
        })
        container.dispatchEvent(event)
      }

      expect(callback).not.toHaveBeenCalled()

      handle.unregister()
      document.body.removeChild(iframe)
    })
  })

  describe('target option', () => {
    it('should fire sequence only for events inside target element', () => {
      const manager = HotkeyManager.getInstance()
      const callback = vi.fn()

      const div = document.createElement('div')
      document.body.appendChild(div)

      manager.register(['G', 'G'], callback, { target: div })

      dispatchKeyFromElement(div, 'g')
      dispatchKeyFromElement(div, 'g')

      expect(callback).toHaveBeenCalledTimes(1)

      document.body.removeChild(div)
    })

    it('should not fire sequence for events outside target element', () => {
      const manager = HotkeyManager.getInstance()
      const callback = vi.fn()

      const divA = document.createElement('div')
      const divB = document.createElement('div')
      document.body.appendChild(divA)
      document.body.appendChild(divB)

      manager.register(['G', 'G'], callback, { target: divA })

      dispatchKeyFromElement(divB, 'g')
      dispatchKeyFromElement(divB, 'g')

      expect(callback).not.toHaveBeenCalled()

      document.body.removeChild(divA)
      document.body.removeChild(divB)
    })
  })

  describe('eventType option', () => {
    it('should support eventType keyup sequences', () => {
      const manager = HotkeyManager.getInstance()
      const callback = vi.fn()

      manager.register(['G', 'G'], callback, { eventType: 'keyup' })

      keydown({ key: 'g', target: document })
      keyup({ key: 'g', target: document })
      expect(callback).not.toHaveBeenCalled()

      keydown({ key: 'g', target: document })
      keyup({ key: 'g', target: document })
      expect(callback).toHaveBeenCalledTimes(1)
    })
  })

  describe('conflictBehavior option', () => {
    it('should warn by default when same sequence is registered twice', () => {
      const manager = HotkeyManager.getInstance()
      const callback1 = vi.fn()
      const callback2 = vi.fn()
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})

      manager.register(['G', 'G'], callback1)
      manager.register(['G', 'G'], callback2)

      keydown({ key: 'g', target: document })
      keydown({ key: 'g', target: document })

      expect(callback1).toHaveBeenCalledTimes(1)
      expect(callback2).toHaveBeenCalledTimes(1)
      expect(warnSpy).toHaveBeenCalled()

      warnSpy.mockRestore()
    })

    it('should throw with conflictBehavior error', () => {
      const manager = HotkeyManager.getInstance()
      const callback = vi.fn()

      manager.register(['G', 'G'], callback)
      expect(() =>
        manager.register(['G', 'G'], callback, { conflictBehavior: 'error' }),
      ).toThrow(/already registered/)

      keydown({ key: 'g', target: document })
      keydown({ key: 'g', target: document })
      expect(callback).toHaveBeenCalledTimes(1)
    })

    it('should allow multiple with conflictBehavior allow', () => {
      const manager = HotkeyManager.getInstance()
      const callback1 = vi.fn()
      const callback2 = vi.fn()
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})

      manager.register(['G', 'G'], callback1, { conflictBehavior: 'allow' })
      manager.register(['G', 'G'], callback2, { conflictBehavior: 'allow' })

      keydown({ key: 'g', target: document })
      keydown({ key: 'g', target: document })

      expect(callback1).toHaveBeenCalledTimes(1)
      expect(callback2).toHaveBeenCalledTimes(1)
      expect(warnSpy).not.toHaveBeenCalled()

      warnSpy.mockRestore()
    })
  })

  describe('SequenceOptions type', () => {
    it('should not include requireReset (compile-time check)', () => {
      // requireReset is excluded from SequenceOptions - this should type-error if someone adds it back
      const options: SequenceOptions = {
        timeout: 500,
        // @ts-expect-error - requireReset is not in SequenceOptions
        requireReset: true,
      }
      expect(options.timeout).toBe(500)
    })
  })

  describe('longer sequences', () => {
    it('should match three-key sequences', () => {
      const manager = HotkeyManager.getInstance()
      const callback = vi.fn()

      manager.register(['D', 'I', 'W'], callback)

      keydown({ key: 'd', target: document })
      keydown({ key: 'i', target: document })
      expect(callback).not.toHaveBeenCalled()

      keydown({ key: 'w', target: document })
      expect(callback).toHaveBeenCalledTimes(1)
    })
  })

  describe('modifier key handling', () => {
    it('should not reset sequence when modifier key is pressed between steps', () => {
      const manager = HotkeyManager.getInstance()
      const callback = vi.fn()

      manager.register(['Z', 'Shift+C'], callback)

      keydown({ key: 'z', target: document })
      // Pressing Shift before Shift+C should not reset the sequence
      keydown({ key: 'Shift', target: document })
      keydown({ key: 'c', shiftKey: true, target: document })

      expect(callback).toHaveBeenCalledTimes(1)
    })

    it('should reset sequence when a wrong non-modifier key is pressed between steps', () => {
      const manager = HotkeyManager.getInstance()
      const callback = vi.fn()

      manager.register(['Z', 'Shift+C'], callback)

      keydown({ key: 'z', target: document })
      keydown({ key: 'x', target: document }) // Wrong key resets the sequence
      keydown({ key: 'c', shiftKey: true, target: document })

      expect(callback).not.toHaveBeenCalled()
    })

    describe.each([
      ['CapsLock', 'CapsLock'],
      ['NumLock', 'NumLock'],
      ['ScrollLock', 'ScrollLock'],
      ['Fn', 'Fn'],
      ['FnLock', 'FnLock'],
      ['Dead', 'Quote'],
    ])('a %s keydown between steps', (key, code) => {
      it('keeps the sequence going', () => {
        const callback = vi.fn()
        HotkeyManager.getInstance().register(['G', 'T'], callback)

        keydown({ key: 'g', code: 'KeyG', target: document })
        keydown({ key, code, target: document })
        keydown({ key: 't', code: 'KeyT', target: document })

        expect(callback).toHaveBeenCalledTimes(1)
      })

      it('keeps a standalone sequence matcher going', () => {
        const matcher = createSequenceMatcher(['G', 'T'])

        matcher.match(keydown({ key: 'g', code: 'KeyG' }))
        expect(matcher.match(keydown({ key, code }))).toBe(false)
        expect(matcher.getProgress()).toBe(1)
        expect(matcher.match(keydown({ key: 't', code: 'KeyT' }))).toBe(true)
      })
    })

    it('resets other sequences when a lock key completes one', () => {
      const lock = vi.fn()
      const letters = vi.fn()
      const manager = HotkeyManager.getInstance()
      manager.register(['G', 'CapsLock'], lock)
      manager.register(['G', 'T'], letters)

      keydown({ key: 'g', code: 'KeyG', target: document })
      keydown({ key: 'CapsLock', code: 'CapsLock', target: document })
      keydown({ key: 't', code: 'KeyT', target: document })

      expect(lock).toHaveBeenCalledTimes(1)
      expect(letters).not.toHaveBeenCalled()
    })

    it('resets other sequences when a lock key advances one', () => {
      const lock = vi.fn()
      const letters = vi.fn()
      const manager = HotkeyManager.getInstance()
      manager.register(['G', 'CapsLock', 'X'], lock)
      manager.register(['G', 'T'], letters)

      keydown({ key: 'g', code: 'KeyG', target: document })
      keydown({ key: 'CapsLock', code: 'CapsLock', target: document })
      keydown({ key: 't', code: 'KeyT', target: document })

      expect(letters).not.toHaveBeenCalled()
    })

    it('keeps a keyup sequence going across a CapsLock keyup', () => {
      const callback = vi.fn()
      HotkeyManager.getInstance().register(['G', 'T'], callback, {
        eventType: 'keyup',
      })

      keyup({ key: 'g', code: 'KeyG', target: document })
      keyup({ key: 'CapsLock', code: 'CapsLock', target: document })
      keyup({ key: 't', code: 'KeyT', target: document })

      expect(callback).toHaveBeenCalledTimes(1)
    })

    it('still advances on a lock key that is the next step', () => {
      const callback = vi.fn()
      HotkeyManager.getInstance().register(['G', 'CapsLock'], callback)

      keydown({ key: 'g', code: 'KeyG', target: document })
      keydown({ key: 'CapsLock', code: 'CapsLock', target: document })

      expect(callback).toHaveBeenCalledTimes(1)
    })

    // US International types é with a dead ' and then E
    it('completes a step typed through a dead key', () => {
      const callback = vi.fn()
      HotkeyManager.getInstance().register(['G', 'é'] as never, callback)

      keydown({ key: 'g', code: 'KeyG', target: document })
      keydown({ key: 'Dead', code: 'Quote', target: document })
      keydown({ key: 'é', code: 'KeyE', target: document })

      expect(callback).toHaveBeenCalledTimes(1)
    })

    it('resets when the key after a dead key does not continue the sequence', () => {
      const callback = vi.fn()
      HotkeyManager.getInstance().register(['G', 'E'], callback)

      keydown({ key: 'g', code: 'KeyG', target: document })
      keydown({ key: 'Dead', code: 'Quote', target: document })
      keydown({ key: 'é', code: 'KeyE', target: document })
      keydown({ key: 'e', code: 'KeyE', target: document })

      expect(callback).not.toHaveBeenCalled()
    })

    // German AltGr+Q types `@`. Windows sends a Control keydown before the
    // AltGraph keydown, and reports Control+Alt on the character.
    describe.each([
      ['linux', {}, [{ key: 'AltGraph', code: 'AltRight' }]],
      [
        'windows',
        { ctrlKey: true, altKey: true },
        [
          { key: 'Control', code: 'ControlLeft', ctrlKey: true },
          { key: 'AltGraph', code: 'AltRight', ctrlKey: true, altKey: true },
        ],
      ],
    ] as const)('a step typed with AltGr on %s', (platform, held, presses) => {
      const typeAt = (
        send: (options: Parameters<typeof keydown>[0]) => void,
      ) => {
        for (const press of presses) send({ ...press, altGraph: true })
        send({ key: '@', code: 'KeyQ', altGraph: true, ...held })
      }

      it('completes the sequence', () => {
        const callback = vi.fn()
        HotkeyManager.getInstance().register(['G', '@'], callback, { platform })

        keydown({ key: 'g', code: 'KeyG', target: document })
        typeAt((options) => keydown({ ...options, target: document }))

        expect(callback).toHaveBeenCalledTimes(1)
      })

      it('completes a standalone sequence matcher', () => {
        const matcher = createSequenceMatcher(['G', '@'], { platform })
        const results: Array<boolean> = []

        matcher.match(keydown({ key: 'g', code: 'KeyG' }))
        typeAt((options) => results.push(matcher.match(keydown(options))))

        expect(results.at(-1)).toBe(true)
        expect(results.slice(0, -1)).not.toContain(true)
      })
    })
  })
})

describe('createSequenceMatcher', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('should match sequence', () => {
    const matcher = createSequenceMatcher(['G', 'G'])

    const event1 = keydown({ key: 'g' })
    expect(matcher.match(event1)).toBe(false)
    expect(matcher.getProgress()).toBe(1)

    const event2 = keydown({ key: 'g' })
    expect(matcher.match(event2)).toBe(true)
    expect(matcher.getProgress()).toBe(0) // Reset after match
  })

  it('should reset on wrong key', () => {
    const matcher = createSequenceMatcher(['G', 'G'])

    matcher.match(keydown({ key: 'g' }))
    expect(matcher.getProgress()).toBe(1)

    matcher.match(keydown({ key: 'x' }))
    expect(matcher.getProgress()).toBe(0)
  })

  it('should reset manually', () => {
    const matcher = createSequenceMatcher(['G', 'G'])

    matcher.match(keydown({ key: 'g' }))
    expect(matcher.getProgress()).toBe(1)

    matcher.reset()
    expect(matcher.getProgress()).toBe(0)
  })

  it('should respect timeout', () => {
    const matcher = createSequenceMatcher(['G', 'G'], { timeout: 500 })

    matcher.match(keydown({ key: 'g' }))
    vi.advanceTimersByTime(600)

    expect(matcher.match(keydown({ key: 'g' }))).toBe(false)
    expect(matcher.getProgress()).toBe(1) // Started new sequence
  })
})

describe('HotkeyManager meta option', () => {
  beforeEach(() => {
    HotkeyManager.resetInstance()
    vi.useFakeTimers()
  })

  afterEach(() => {
    HotkeyManager.resetInstance()
    vi.useRealTimers()
  })

  it('should store meta in registration view options', () => {
    const manager = HotkeyManager.getInstance()
    const callback = vi.fn()

    manager.register(['G', 'G'], callback, {
      meta: { name: 'Go to top', description: 'Scroll to the top of the page' },
    })

    const view = Array.from(manager.registrations.state.values())[0]!
    expect(view.options.meta).toEqual({
      name: 'Go to top',
      description: 'Scroll to the top of the page',
    })
  })

  it('should allow registering sequences without meta', () => {
    const manager = HotkeyManager.getInstance()
    const callback = vi.fn()

    manager.register(['D', 'D'], callback)

    const view = Array.from(manager.registrations.state.values())[0]!
    expect(view.options.meta).toBeUndefined()
  })
})

describe('HotkeyManager hasFired', () => {
  beforeEach(() => {
    HotkeyManager.resetInstance()
    vi.useFakeTimers()
  })

  afterEach(() => {
    HotkeyManager.resetInstance()
    vi.useRealTimers()
  })

  it('should start with hasFired as false', () => {
    const manager = HotkeyManager.getInstance()
    const callback = vi.fn()

    manager.register(['G', 'G'], callback)

    const view = Array.from(manager.registrations.state.values())[0]!
    expect(view.hasFired).toBe(false)
  })

  it('should set hasFired to true after sequence triggers', () => {
    const manager = HotkeyManager.getInstance()
    const callback = vi.fn()

    manager.register(['G', 'G'], callback)

    keydown({ key: 'g', target: document })
    keydown({ key: 'g', target: document })

    expect(callback).toHaveBeenCalledTimes(1)

    const view = Array.from(manager.registrations.state.values())[0]!
    expect(view.hasFired).toBe(true)
  })

  it('should expose hasFired in the SequenceRegistrationView', () => {
    const manager = HotkeyManager.getInstance()
    const callback = vi.fn()

    manager.register(['D', 'D'], callback)

    // Before trigger
    let view = Array.from(manager.registrations.state.values())[0]!
    expect(view).toHaveProperty('hasFired')
    expect(view.hasFired).toBe(false)

    // Trigger sequence
    keydown({ key: 'd', target: document })
    keydown({ key: 'd', target: document })

    // After trigger
    view = Array.from(manager.registrations.state.values())[0]!
    expect(view.hasFired).toBe(true)
    expect(view.triggerCount).toBe(1)
  })
})

// A Russian layout types й in the Q position. It matches Й exactly and Q
// through the position fallback, so both candidates compete.
const RUSSIAN_Q = 'Й' as HotkeyChord

describe('sequence matching regressions', () => {
  afterEach(() => {
    HotkeyManager.resetInstance()
    vi.useRealTimers()
  })

  describe('sequence match priority', () => {
    it.each([false, true])(
      'prefers exact output regardless of registration order (%s)',
      (reverse) => {
        const manager = HotkeyManager.getInstance()
        const exact = vi.fn()
        const fallback = vi.fn()
        const registrations: Array<[HotkeySequence, typeof exact]> = [
          [['G', RUSSIAN_Q], exact],
          [['G', 'Q'], fallback],
        ]
        for (const [sequence, callback] of reverse
          ? registrations.reverse()
          : registrations)
          manager.register(sequence, callback)
        keydown({ key: 'g', code: 'KeyG', target: document })
        keydown({ key: 'й', code: 'KeyQ', target: document })
        expect(exact).toHaveBeenCalledOnce()
        expect(fallback).not.toHaveBeenCalled()
        // A losing match must not leave progress that can fire on the next key.
        keydown({ key: 'q', code: 'KeyQ', target: document })
        expect(fallback).not.toHaveBeenCalled()
      },
    )

    it('prefers physical matches over logical fallbacks on an intermediate step', () => {
      const manager = HotkeyManager.getInstance()
      const exact = vi.fn()
      const fallback = vi.fn()
      manager.register(['G', '[KeyQ]', 'X'], exact)
      manager.register(['G', 'Q', 'X'], fallback)
      keydown({ key: 'g', code: 'KeyG', target: document })
      keydown({ key: 'й', code: 'KeyQ', target: document })
      keydown({ key: 'x', code: 'KeyX', target: document })
      expect(exact).toHaveBeenCalledOnce()
      expect(fallback).not.toHaveBeenCalled()
    })

    it('keeps equally strong matches and permits fallback when no exact match is eligible', () => {
      const manager = HotkeyManager.getInstance()
      const logical = vi.fn()
      const physical = vi.fn()
      const disabled = vi.fn()
      manager.register(['G', 'Q'], logical)
      manager.register(['G', '[KeyQ]'], physical)
      manager.register(['G', '/'], disabled, { enabled: false })
      keydown({ key: 'g', code: 'KeyG', target: document })
      keydown({ key: 'q', code: 'KeyQ', target: document })
      expect(logical).toHaveBeenCalledOnce()
      expect(physical).toHaveBeenCalledOnce()
      HotkeyManager.resetInstance()
      const nextManager = HotkeyManager.getInstance()
      nextManager.register(['G', 'Q'], logical)
      nextManager.register(['G', RUSSIAN_Q], disabled, {
        enabled: false,
      })
      keydown({ key: 'g', code: 'KeyG', target: document })
      // Russian layout: Q's position types й
      keydown({ key: 'й', code: 'KeyQ', target: document })
      expect(logical).toHaveBeenCalledTimes(2)
      expect(disabled).not.toHaveBeenCalled()
    })
  })

  describe.each(['key', 'code'] as const)(
    'sequence event filtering (%s)',
    (mode) => {
      const g = mode === 'key' ? 'G' : '[KeyG]'
      const c = mode === 'key' ? 'Shift+C' : 'Shift+[KeyC]'

      it.each(['modifier', 'composition'] as const)(
        'standalone matcher ignores %s events without losing progress',
        (kind) => {
          const matcher = createSequenceMatcher([g, c])
          matcher.match(keydown({ key: 'g', code: 'KeyG' }))
          const ignored =
            kind === 'modifier'
              ? keydown({ key: 'Shift', code: 'ShiftLeft', shiftKey: true })
              : keydown({ key: 'Process', code: 'KeyA', isComposing: true })
          expect(matcher.match(ignored)).toBe(false)
          expect(matcher.getProgress()).toBe(1)
          expect(
            matcher.match(keydown({ key: 'C', code: 'KeyC', shiftKey: true })),
          ).toBe(true)
        },
      )

      // Chrome on Linux Wayland reports Ctrl+` as key Unidentified (#229)
      it('treats an Unidentified key as a key press, not composition', () => {
        const step = mode === 'key' ? 'Control+`' : 'Control+[Backquote]'
        const matcher = createSequenceMatcher([g, step], { platform: 'linux' })
        const unidentified = () =>
          keydown({ key: 'Unidentified', code: 'Backquote', ctrlKey: true })
        matcher.match(keydown({ key: 'g', code: 'KeyG' }))
        expect(matcher.match(unidentified())).toBe(true)

        // Without a usable code it tells us nothing, so progress is kept
        matcher.match(keydown({ key: 'g', code: 'KeyG' }))
        expect(matcher.match(keydown({ key: 'Unidentified', code: '' }))).toBe(
          false,
        )
        expect(
          matcher.match(keydown({ key: 'Unidentified', code: 'Unidentified' })),
        ).toBe(false)
        // A modifier key is never a step
        expect(
          matcher.match(
            keydown({
              key: 'Unidentified',
              code: 'ControlLeft',
              ctrlKey: true,
            }),
          ),
        ).toBe(false)
        expect(matcher.getProgress()).toBe(1)

        // On another key it resets progress, like any wrong key
        matcher.match(
          keydown({ key: 'Unidentified', code: 'Minus', ctrlKey: true }),
        )
        expect(matcher.getProgress()).toBe(0)
      })

      it('keeps manager progress across an Unidentified modifier key', () => {
        const step = mode === 'key' ? 'Control+C' : 'Control+[KeyC]'
        const callback = vi.fn()
        HotkeyManager.getInstance().register([g, step], callback, {
          platform: 'linux',
        })
        keydown({ key: 'g', code: 'KeyG', target: document })
        keydown({
          key: 'Unidentified',
          code: 'ControlLeft',
          ctrlKey: true,
          target: document,
        })
        keydown({ key: 'c', code: 'KeyC', ctrlKey: true, target: document })
        expect(callback).toHaveBeenCalledOnce()
      })

      it('ignoring events does not extend the standalone timeout', () => {
        vi.useFakeTimers()
        const matcher = createSequenceMatcher([g, c], { timeout: 100 })
        matcher.match(keydown({ key: 'g', code: 'KeyG' }))
        vi.advanceTimersByTime(90)
        matcher.match(
          keydown({ key: 'Shift', code: 'ShiftLeft', shiftKey: true }),
        )
        vi.advanceTimersByTime(20)
        expect(
          matcher.match(keydown({ key: 'C', code: 'KeyC', shiftKey: true })),
        ).toBe(false)
      })

      it('requires separate presses in the manager and standalone matcher', () => {
        const callback = vi.fn()
        const manager = HotkeyManager.getInstance()
        manager.register([g, g], callback)
        const matcher = createSequenceMatcher([g, g])
        keydown({ key: 'g', code: 'KeyG', target: document })
        matcher.match(keydown({ key: 'g', code: 'KeyG' }))
        keydown({ key: 'g', code: 'KeyG', repeat: true, target: document })
        expect(
          matcher.match(keydown({ key: 'g', code: 'KeyG', repeat: true })),
        ).toBe(false)
        expect(callback).not.toHaveBeenCalled()
        expect(matcher.getProgress()).toBe(1)
        keyup({ key: 'g', code: 'KeyG', target: document })
        keydown({ key: 'g', code: 'KeyG', target: document })
        expect(matcher.match(keydown({ key: 'g', code: 'KeyG' }))).toBe(true)
        expect(callback).toHaveBeenCalledOnce()
      })
    },
  )

  it('applies match priority when restarting a partially matched sequence', () => {
    const manager = HotkeyManager.getInstance()
    const exact = vi.fn()
    const fallback = vi.fn()
    manager.register([RUSSIAN_Q, 'X'], exact)
    manager.register(['Q', 'Y'], fallback)
    keydown({ key: 'q', code: 'KeyQ', target: document })
    keydown({ key: 'й', code: 'KeyQ', target: document })
    keydown({ key: 'y', code: 'KeyY', target: document })
    expect(fallback).not.toHaveBeenCalled()
    keydown({ key: 'й', code: 'KeyQ', target: document })
    keydown({ key: 'x', code: 'KeyX', target: document })
    expect(exact).toHaveBeenCalledOnce()
  })

  it('uses priority for keyup sequences without letting keydown registrations suppress them', () => {
    const manager = HotkeyManager.getInstance()
    const exact = vi.fn()
    const fallback = vi.fn()
    const keydownCallback = vi.fn()
    manager.register(['G', RUSSIAN_Q], exact, { eventType: 'keyup' })
    manager.register(['G', 'Q'], fallback, { eventType: 'keyup' })
    manager.register(['G', '[KeyQ]'], keydownCallback)
    for (const [key, code] of [
      ['g', 'KeyG'],
      ['й', 'KeyQ'],
    ] as const)
      keyup({ key, code, target: document })
    expect(exact).toHaveBeenCalledOnce()
    expect(fallback).not.toHaveBeenCalled()
    expect(keydownCallback).not.toHaveBeenCalled()
  })

  it('repeat events neither begin a sequence nor extend its timeout', () => {
    vi.useFakeTimers()
    const callback = vi.fn()
    const manager = HotkeyManager.getInstance()
    manager.register(['[KeyG]', '[KeyG]'], callback, { timeout: 100 })
    const matcher = createSequenceMatcher(['[KeyG]', '[KeyG]'], {
      timeout: 100,
    })
    keydown({ key: 'g', code: 'KeyG', repeat: true, target: document })
    matcher.match(keydown({ key: 'g', code: 'KeyG', repeat: true }))
    expect(matcher.getProgress()).toBe(0)
    keydown({ key: 'g', code: 'KeyG', target: document })
    matcher.match(keydown({ key: 'g', code: 'KeyG' }))
    expect(callback).not.toHaveBeenCalled()
    vi.advanceTimersByTime(90)
    keydown({ key: 'g', code: 'KeyG', repeat: true, target: document })
    matcher.match(keydown({ key: 'g', code: 'KeyG', repeat: true }))
    vi.advanceTimersByTime(20)
    keydown({ key: 'g', code: 'KeyG', target: document })
    expect(matcher.match(keydown({ key: 'g', code: 'KeyG' }))).toBe(false)
    expect(callback).not.toHaveBeenCalled()
  })

  describe('equivalent sequence conflicts', () => {
    it.each([
      [
        ['Control+S', 'Escape'],
        ['Ctrl+S', 'Escape'],
      ],
      [
        ['Ctrl+Shift+S', 'G'],
        ['Shift+Control+S', 'g'],
      ],
      [
        ['Control+[KeyS]', '[Enter]'],
        ['Ctrl+[KeyS]', '[Enter]'],
      ],
    ] as Array<[HotkeySequence, HotkeySequence]>)(
      'rejects equivalent steps %j and %j',
      (original, equivalent) => {
        const manager = HotkeyManager.getInstance()
        manager.register(original, vi.fn())
        expect(() =>
          manager.register(equivalent, vi.fn(), { conflictBehavior: 'error' }),
        ).toThrow(/already registered/)
        expect(manager.getRegistrationCount()).toBe(1)
      },
    )

    it('treats an alias spelling as a conflict and preserves the supplied spelling', () => {
      const manager = HotkeyManager.getInstance()
      const oldCallback = vi.fn()
      const newCallback = vi.fn()
      const oldHandle = manager.register(['Control+S', 'Escape'], oldCallback)
      // Exercise a modifier alias accepted by the parser but omitted from canonical types.
      const sequence = ['Ctrl+S', 'Escape'] as unknown as HotkeySequence
      expect(() =>
        manager.register(sequence, () => {}, { conflictBehavior: 'error' }),
      ).toThrow(/already registered/)
      oldHandle.unregister()
      manager.register(sequence, newCallback)
      expect(manager.getRegistrationCount()).toBe(1)
      expect([...manager.registrations.state.values()][0]?.hotkey).toEqual(
        sequence,
      )
      expect(sequence).toEqual(['Ctrl+S', 'Escape'])
      keydown({ key: 's', code: 'KeyS', ctrlKey: true, target: document })
      keydown({ key: 'Escape', code: 'Escape', target: document })
      expect(oldCallback).not.toHaveBeenCalled()
      expect(newCallback).toHaveBeenCalledOnce()
    })

    it('warns for aliases by default and honors allow', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
      try {
        const manager = HotkeyManager.getInstance()
        manager.register(['Control+S', 'G'], vi.fn())
        manager.register(['Ctrl+S', 'G'] as HotkeySequence, vi.fn())
        expect(warn).toHaveBeenCalledOnce()
        manager.register(['Ctrl+S', 'G'] as HotkeySequence, vi.fn(), {
          conflictBehavior: 'allow',
        })
        expect(warn).toHaveBeenCalledOnce()
        expect(manager.getRegistrationCount()).toBe(3)
      } finally {
        warn.mockRestore()
      }
    })

    it('compares Mod using each registration’s resolved platform', () => {
      const manager = HotkeyManager.getInstance()
      manager.register(['Mod+S', 'G'], vi.fn(), { platform: 'mac' })
      expect(() =>
        manager.register(['Meta+S', 'G'], vi.fn(), {
          platform: 'windows',
          conflictBehavior: 'error',
        }),
      ).toThrow(/already registered/)
      expect(() =>
        manager.register(['Mod+S', 'G'], vi.fn(), {
          platform: 'windows',
          conflictBehavior: 'error',
        }),
      ).not.toThrow()
    })

    it('keeps different identities, step order, lengths, modifiers, and targets distinct', () => {
      const manager = HotkeyManager.getInstance()
      manager.register(['Ctrl+Enter', 'G'] as HotkeySequence, vi.fn())
      for (const sequence of [
        ['Ctrl+[Enter]', 'G'],
        ['Ctrl+Enter', 'G', 'G'],
        ['G', 'Ctrl+Enter'],
        ['Ctrl+Shift+Enter', 'G'],
      ] as Array<HotkeySequence>) {
        expect(() =>
          manager.register(sequence, vi.fn(), { conflictBehavior: 'error' }),
        ).not.toThrow()
      }
      expect(() =>
        manager.register(['Control+Enter', 'G'], vi.fn(), {
          target: document.createElement('div'),
          conflictBehavior: 'error',
        }),
      ).not.toThrow()
    })
  })

  describe('sequence steps before the last', () => {
    afterEach(() => {
      vi.useRealTimers()
      HotkeyManager.resetInstance()
    })

    it('prevents the default of each step that advances, and stops propagation only on the last', () => {
      const manager = HotkeyManager.getInstance()
      const callback = vi.fn()
      const outer = vi.fn()
      window.addEventListener('keydown', outer)
      manager.register(['Mod+K', 'Mod+C'], callback, { platform: 'windows' })

      expect(
        keydown({ key: 'k', ctrlKey: true, target: document }).defaultPrevented,
      ).toBe(true)
      expect(outer).toHaveBeenCalledTimes(1)
      expect(
        keydown({ key: 'c', ctrlKey: true, target: document }).defaultPrevented,
      ).toBe(true)
      expect(outer).toHaveBeenCalledTimes(1)
      expect(callback).toHaveBeenCalledOnce()
      expect(keydown({ key: 'x', target: document }).defaultPrevented).toBe(
        false,
      )
      window.removeEventListener('keydown', outer)
    })

    it('leaves earlier steps alone with preventDefault: false', () => {
      const manager = HotkeyManager.getInstance()
      manager.register(['G', 'H'], () => {}, { preventDefault: false })
      expect(keydown({ key: 'g', target: document }).defaultPrevented).toBe(
        false,
      )
      expect(keydown({ key: 'h', target: document }).defaultPrevented).toBe(
        false,
      )
    })

    it('clears progress and notifies subscribers once the timeout passes', () => {
      vi.useFakeTimers()
      const manager = HotkeyManager.getInstance()
      const handle = manager.register(['G', 'H'], () => {}, { timeout: 500 })
      const progress = () => {
        const registration = manager.registrations.state.get(handle.id)!
        return registration.kind === 'sequence' ? registration.currentIndex : -1
      }
      const listener = vi.fn()
      const subscription = manager.registrations.subscribe(listener)

      keydown({ key: 'g', target: document })
      expect(progress()).toBe(1)
      listener.mockClear()
      vi.advanceTimersByTime(500)
      expect(progress()).toBe(1)
      expect(listener).not.toHaveBeenCalled()
      vi.advanceTimersByTime(1)
      expect(progress()).toBe(0)
      expect(listener).toHaveBeenCalled()

      keydown({ key: 'g', target: document })
      vi.advanceTimersByTime(400)
      keydown({ key: 'h', target: document })
      expect(progress()).toBe(0)
      keydown({ key: 'g', target: document })
      handle.unregister()
      expect(vi.getTimerCount()).toBe(0)
      subscription.unsubscribe()
    })

    it('does not extend the timeout for a CapsLock keydown between steps', () => {
      vi.useFakeTimers()
      const manager = HotkeyManager.getInstance()
      const handle = manager.register(['G', 'H'], () => {}, { timeout: 500 })
      const progress = () => {
        const registration = manager.registrations.state.get(handle.id)!
        return registration.kind === 'sequence' ? registration.currentIndex : -1
      }

      keydown({ key: 'g', target: document })
      vi.advanceTimersByTime(400)
      keydown({ key: 'CapsLock', code: 'CapsLock', target: document })
      expect(progress()).toBe(1)
      vi.advanceTimersByTime(101)
      expect(progress()).toBe(0)
      handle.unregister()
    })
  })

  describe('a sequence that starts a longer one', () => {
    it('completes without waiting for the longer sequence', () => {
      const manager = HotkeyManager.getInstance()
      const fired: Array<string> = []
      manager.register(['G', 'G'], () => fired.push('G G'))
      manager.register(['G', 'G', 'G'], () => fired.push('G G G'))
      keydown({ key: 'g', code: 'KeyG', target: document })
      keydown({ key: 'g', code: 'KeyG', target: document })
      expect(fired).toEqual(['G G'])
      keydown({ key: 'g', code: 'KeyG', target: document })
      expect(fired).toEqual(['G G', 'G G G'])
      // The third G belonged to G G G, so G G starts over on the fourth.
      keydown({ key: 'g', code: 'KeyG', target: document })
      expect(fired).toEqual(['G G', 'G G G'])
      keydown({ key: 'g', code: 'KeyG', target: document })
      expect(fired).toEqual(['G G', 'G G G', 'G G'])
    })
  })

  describe('a sequence that ends another one', () => {
    it('does not start on a key that continues the longer sequence', () => {
      const manager = HotkeyManager.getInstance()
      const fired: Array<string> = []
      manager.register(['A', 'B', 'C'], () => fired.push('A B C'))
      manager.register(['B', 'C'], () => fired.push('B C'))

      for (const key of ['a', 'b', 'c']) {
        keydown({ key, code: `Key${key.toUpperCase()}`, target: document })
      }
      expect(fired).toEqual(['A B C'])

      for (const key of ['b', 'c']) {
        keydown({ key, code: `Key${key.toUpperCase()}`, target: document })
      }
      expect(fired).toEqual(['A B C', 'B C'])
    })

    it('does not restart on a key that continues another sequence', () => {
      const manager = HotkeyManager.getInstance()
      const fired: Array<string> = []
      manager.register(['D', 'D'], () => fired.push('D D'))
      manager.register(['D', 'W'], () => fired.push('D W'))

      for (const key of ['d', 'd', 'w']) {
        keydown({ key, code: `Key${key.toUpperCase()}`, target: document })
      }
      expect(fired).toEqual(['D D'])
    })
  })
})
