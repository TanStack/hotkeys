import { defineAppHotkeys } from '@tanstack/hotkeys'
import { describe, expect, it } from 'vitest'
import { computed, ref } from 'vue'
import { defineHotkeyEntry } from '../src'
import type { Hotkey } from '@tanstack/hotkeys'
import type { UseHotkeyDefinition } from '../src'

describe('defineHotkeyEntry', () => {
  it('returns the definition it was given', () => {
    const definition = { hotkey: 'Mod+S', callback: () => {} } as const
    expect(defineHotkeyEntry(definition)).toBe(definition)
  })

  it('checks the hotkey, the callback, and the options by kind', () => {
    const appHotkeys = defineAppHotkeys({
      save: { hotkey: 'Mod+S' },
      top: { hotkey: ['G', 'G'] },
    })
    // The type check of this function is the test.
    function check(wide: Hotkey) {
      const definitions: Array<UseHotkeyDefinition> = [
        defineHotkeyEntry({
          hotkey: 'Mod+S',
          callback: (_event, context) => {
            void (context.hotkey satisfies string)
          },
          options: { requireReset: true },
        }),
        defineHotkeyEntry({
          hotkey: ['G', 'G'],
          callback: () => {},
          options: { timeout: 500 },
        }),
        defineHotkeyEntry({
          hotkey: { default: 'Mod+Y', mac: 'Mod+Shift+Z', alternates: ['F4'] },
          callback: () => {},
          options: { requireReset: true },
        }),
        defineHotkeyEntry({
          hotkey: { default: 'Mod+K', alternates: [['G', 'S']] },
          callback: () => {},
          options: { requireReset: true, timeout: 500 },
        }),
        defineHotkeyEntry({
          hotkey: appHotkeys.top,
          callback: () => {},
          options: { timeout: 500 },
        }),
        defineHotkeyEntry({ hotkey: wide, callback: () => {} }),
        defineHotkeyEntry({ hotkey: null, callback: () => {} }),
        // The hotkey and the options may be getters.
        defineHotkeyEntry({
          hotkey: () => ['G', 'G'],
          callback: () => {},
          options: () => ({ timeout: 500 }),
        }),
        // Refs work too, as does a ref for `enabled`.
        defineHotkeyEntry({
          hotkey: ref('Mod+S' as const),
          callback: () => {},
          options: computed(() => ({ requireReset: true, enabled: ref(true) })),
        }),
        defineHotkeyEntry({
          hotkey: 'Mod+S',
          callback: () => {},
          options: { enabled: ref(true) },
        }),
        defineHotkeyEntry({
          hotkey: () => 'Mod+S',
          callback: () => {},
          // @ts-expect-error a chord has no timeout
          options: () => ({ timeout: 500 }),
        }),

        // @ts-expect-error not a hotkey
        defineHotkeyEntry({ hotkey: 'Mdo+S', callback: () => {} }),
        defineHotkeyEntry({
          hotkey: 'Mod+S',
          callback: () => {},
          // @ts-expect-error a chord has no timeout
          options: { timeout: 500 },
        }),
        defineHotkeyEntry({
          hotkey: { default: 'Mod+Y', mac: 'Mod+Shift+Z' },
          callback: () => {},
          // @ts-expect-error every hotkey of the object is a chord
          options: { timeout: 500 },
        }),
        defineHotkeyEntry({
          // @ts-expect-error `macos` is not a platform
          hotkey: { default: 'Mod+Y', macos: 'Mod+Shift+Z' },
          callback: () => {},
        }),
        defineHotkeyEntry({
          hotkey: appHotkeys.save,
          callback: () => {},
          // @ts-expect-error the app hotkey's default is a chord
          options: { timeout: 500 },
        }),
      ]
      // A hotkey object held in a variable is checked too.
      const misspelled = { default: 'Mod+Y', macos: 'Mod+Shift+Z' } as const
      // @ts-expect-error `macos` is not a platform
      defineHotkeyEntry({ hotkey: misspelled, callback: () => {} })
      return definitions
    }
    expect(check).toBeTypeOf('function')
  })

  it('compiles in a wrapper whose hotkey is a type parameter', () => {
    function shortcut<T extends Hotkey>(hotkey: T, callback: () => void) {
      return defineHotkeyEntry({ hotkey, callback })
    }
    expect(shortcut('Mod+S', () => {}).hotkey).toBe('Mod+S')
  })
})
