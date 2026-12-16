import { defineAppHotkeys, defineHotkeyEntry } from '@tanstack/ember-hotkeys'
import { module, test } from 'qunit'
import type { EmberHotkeyDefinition, Hotkey } from '@tanstack/ember-hotkeys'

module('defineHotkeyEntry', function () {
  test('returns the definition it was given', function (assert) {
    const definition = { hotkey: 'Mod+S', callback: () => {} } as const
    assert.strictEqual(defineHotkeyEntry(definition), definition)
  })

  test('checks the hotkey, the callback, and the options by kind', function (assert) {
    const appHotkeys = defineAppHotkeys({
      save: { hotkey: 'Mod+S' },
      top: { hotkey: ['G', 'G'] },
    })
    // The type check of this function is the test.
    function check(wide: Hotkey) {
      const definitions: Array<EmberHotkeyDefinition> = [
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

        // @ts-expect-error not a hotkey
        defineHotkeyEntry({ hotkey: 'Mdo+S', callback: () => {} }),
        defineHotkeyEntry({
          hotkey: 'Mod+S',
          callback: () => {},
          // @ts-expect-error a chord has no timeout
          options: { timeout: 500 },
        }),
        defineHotkeyEntry({
          // @ts-expect-error `macos` is not a platform
          hotkey: { default: 'Mod+Y', macos: 'Mod+Shift+Z' },
          callback: () => {},
        }),
        defineHotkeyEntry({
          hotkey: { default: 'Mod+Y', mac: 'Mod+Shift+Z' },
          callback: () => {},
          // @ts-expect-error every hotkey of the object is a chord
          options: { timeout: 500 },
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
    assert.strictEqual(typeof check, 'function')
  })

  test('compiles in a wrapper whose hotkey is a type parameter', function (assert) {
    function shortcut<T extends Hotkey>(hotkey: T, callback: () => void) {
      return defineHotkeyEntry({ hotkey, callback })
    }
    assert.strictEqual(shortcut('Mod+S', () => {}).hotkey, 'Mod+S')
  })
})
