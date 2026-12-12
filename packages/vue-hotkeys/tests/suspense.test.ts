import { HotkeyManager, getHotkeyManager } from '@tanstack/hotkeys'
import { mount } from '@vue/test-utils'
import { flushPromises } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  Suspense,
  defineComponent,
  effectScope,
  h,
  nextTick,
  onBeforeMount,
  onMounted,
  shallowRef,
} from 'vue'
import { useHotkey } from '../src/useHotkey'
import type { Component } from 'vue'

function press(key: string) {
  const init = { key, code: `Key${key.toUpperCase()}`, bubbles: true }
  document.dispatchEvent(new KeyboardEvent('keydown', init))
  document.dispatchEvent(new KeyboardEvent('keyup', init))
}

const fired: Array<string> = []

function page(name: string, wait?: Promise<void>) {
  return defineComponent({
    async setup() {
      useHotkey('K', () => fired.push(name))
      if (wait) await wait
      return () => h('p', name)
    },
  })
}

const size = () => getHotkeyManager().registrations.state.size

describe('hotkeys register when their component mounts', () => {
  let warn: ReturnType<typeof vi.spyOn>
  let unmount: (() => void) | undefined

  beforeEach(() => {
    fired.length = 0
    warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  })

  afterEach(() => {
    unmount?.()
    unmount = undefined
    warn.mockRestore()
    HotkeyManager.resetInstance()
  })

  it('only the page on screen answers while the next one is pending', async () => {
    let resolve!: () => void
    const loaded = new Promise<void>((done) => (resolve = done))
    const current = shallowRef<Component>(page('a'))
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(Suspense, null, {
            default: () => h(current.value),
            fallback: () => h('p', 'loading'),
          }),
      }),
    )
    unmount = () => wrapper.unmount()
    await flushPromises()
    expect(wrapper.text()).toBe('a')

    current.value = page('b', loaded)
    await nextTick()
    expect(wrapper.text()).toBe('a')
    press('k')
    expect(fired).toEqual(['a'])

    resolve()
    await flushPromises()
    expect(wrapper.text()).toBe('b')
    press('k')
    expect(fired).toEqual(['a', 'b'])
    expect(
      warn.mock.calls.filter(([message]: Array<unknown>) =>
        String(message).includes('already registered'),
      ),
    ).toEqual([])
  })

  it('a page abandoned while pending never registers', async () => {
    const current = shallowRef<Component>(page('a'))
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(Suspense, null, { default: () => h(current.value) }),
      }),
    )
    unmount = () => wrapper.unmount()
    await flushPromises()
    current.value = page('b', new Promise(() => {}))
    await nextTick()
    current.value = page('c')
    await flushPromises()
    expect(size()).toBe(1)
    press('k')
    expect(fired).toEqual(['c'])
  })

  it('registers by the time mount returns', () => {
    const wrapper = mount(
      defineComponent({
        setup() {
          useHotkey('K', () => fired.push('setup'))
          onMounted(() => useHotkey('K', () => fired.push('mounted')))
          return () => null
        },
      }),
    )
    unmount = () => wrapper.unmount()
    press('k')
    expect(fired).toEqual(['setup', 'mounted'])
    wrapper.unmount()
    unmount = undefined
    expect(size()).toBe(0)
  })

  it('pausing a nested scope pauses its hotkey updates', async () => {
    const hotkey = shallowRef<'K' | 'J'>('K')
    let own!: ReturnType<typeof effectScope>
    const wrapper = mount(
      defineComponent({
        setup() {
          own = effectScope()
          own.run(() => useHotkey(hotkey, () => fired.push(hotkey.value)))
          return () => null
        },
      }),
    )
    unmount = () => wrapper.unmount()
    own.pause()
    hotkey.value = 'J'
    await nextTick()
    const registered = () =>
      [...getHotkeyManager().registrations.state.values()].map(
        (registration) => registration.hotkey,
      )
    expect(registered()).toEqual(['K'])
    own.resume()
    await nextTick()
    expect(registered()).toEqual(['J'])
  })

  // Vue ignores an onMounted hook added this late.
  it('registers from onBeforeMount', () => {
    const wrapper = mount(
      defineComponent({
        setup() {
          onBeforeMount(() => useHotkey('K', () => fired.push('k')))
          return () => null
        },
      }),
    )
    unmount = () => wrapper.unmount()
    press('k')
    expect(fired).toEqual(['k'])
  })

  it('a nested scope stopped before mount registers nothing', () => {
    const wrapper = mount(
      defineComponent({
        setup() {
          const scope = effectScope()
          scope.run(() => useHotkey('K', () => fired.push('stopped')))
          scope.stop()
          return () => null
        },
      }),
    )
    unmount = () => wrapper.unmount()
    expect(size()).toBe(0)
  })
})
