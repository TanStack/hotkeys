import { afterEach, describe, expect, it, vi } from 'vitest'
import * as hotkeys from '../src'
import * as adapter from '../src/adapter'
import type { RegisterableHotkey } from '../src'

const {
  AppHotkeysStore,
  HotkeyManager,
  HotkeyRecorder,
  KeyStateTracker,
  assertValidHotkey,
  defineAppHotkeys,
  findHotkeyConflicts,
  getHotkeyManager,
  parseHotkey,
  provideAppHotkeys,
  publishAppHotkeysStore,
} = hotkeys

afterEach(() => {
  HotkeyManager.resetInstance()
  document.body.replaceChildren()
})

const members = (value: object) => Object.getOwnPropertyNames(value).sort()

describe('runtime exports', () => {
  it('keeps every export of the main entry', () => {
    expect(Object.keys(hotkeys).sort().join(' ')).toMatchInlineSnapshot(
      `"AppHotkeysStore DEFAULT_HOTKEY_HINT_DELAY DEFAULT_SEQUENCE_TIMEOUT HOTKEY_PLATFORMS HotkeyManager HotkeyRecorder KEY_DISPLAY_SYMBOLS KeyStateTracker LINUX_MODIFIER_LABELS MAC_MODIFIER_LABELS MAC_MODIFIER_SYMBOLS MODIFIER_ALIASES MODIFIER_KEYS MODIFIER_ORDER PUNCTUATION_CODE_MAP PUNCTUATION_KEY_DISPLAY_LABELS WINDOWS_MODIFIER_LABELS areHotkeysEqual assertValidHotkey checkHotkey createAppHotkeysStore createHotkeyChordHandler createMultiHotkeyChordHandler createSequenceMatcher defineAppHotkeys detectPlatform findAppHotkeyConflicts findHotkeyConflicts formatForAria formatForDisplay formatHotkey getAppHotkeyRegistrationOptions getHotkeyHintModeSetting getHotkeyHintStore getHotkeyManager getKeyStateTracker getKeyboardLayoutStore hasNonModifierKey hotkey installAppHotkeysStore isAppHotkey isCustomHotkey isHotkeySequence isModifierKey isPlatformHotkeys isSingleLetterKey loadKeyboardLayout matchesHeldModifiers matchesKeyboardEvent normalizeHotkey normalizeKeyName parseHotkey parseKeyboardEvent provideAppHotkeys publishAppHotkeysStore resolveAppHotkey resolveHotkeyAlternates resolveHotkeys resolveModifier resolvePlatformHotkey setHotkeyHintMode simplifyHotkey toHotkeyRegistrationView validateHotkey"`,
    )
  })

  it('keeps every export of the adapter entry', () => {
    expect(Object.keys(adapter).sort().join(' ')).toMatchInlineSnapshot(
      `"activateHotkeysProviderScope announceLiveHotkeys bindCustomHotkeyActions createAppHotkeysStore createFormatForDisplay createFormatter createHotkeyBindings createStore definedOptions followKeyboardLayout getHotkeyRegistrationViews getHotkeysProviderScopeKey getPublishedAppHotkeysStore getServerPlatformSnapshot getVisibleHotkeyHints installAppHotkeysStore isHotkeyHintVisible mergeHotkeysProviderDefaults namesPhysicalKey prepareHotkeyDefinitions requireAppHotkeysStore resolveMaybeGetter resolveRefTarget setSuspendCharacterKeys subscribePublishedAppHotkeys syncRecorderOptions withDefaults withFormatDisplayDefaults"`,
    )
  })

  it('keeps the members of each public class', () => {
    expect(
      Object.fromEntries(
        Object.entries({
          AppHotkeysStore,
          HotkeyManager,
          HotkeyRecorder,
          KeyStateTracker,
        }).map(([name, value]) => [
          name,
          `${members(value).join(' ')} | ${members(value.prototype).join(' ')}`,
        ]),
      ),
    ).toMatchInlineSnapshot(`
      {
        "AppHotkeysStore": "length name prototype | appHotkeys constructor customHotkeys findConflicts get getList platform resetCustomHotkey resetCustomHotkeys setAppHotkeys setCustomHotkey setOptions",
        "HotkeyManager": "getInstance length name prototype resetInstance | activateScope constructor destroy getRegistrationCount hasActiveRegistration isRegistered isScopeActive register resetSequenceProgress setSuspendCharacterKeys trigger",
        "HotkeyRecorder": "length name prototype | cancel commit constructor destroy setOptions start stop",
        "KeyStateTracker": "getInstance length name prototype resetInstance | areAllKeysHeld constructor destroy getHeldKeys getKeyLockState isAnyKeyHeld isKeyHeld",
      }
    `)
  })

  it('exposes only public fields on the manager', () => {
    expect(Object.keys(getHotkeyManager()).sort()).toMatchInlineSnapshot(`
      [
        "appHotkeys",
        "characterKeySetting",
        "registrations",
        "scopes",
      ]
    `)
  })
})

describe('error messages', () => {
  const conflict = (hotkey: RegisterableHotkey) => () => {
    const options = { platform: 'windows', conflictBehavior: 'error' } as const
    getHotkeyManager().register(hotkey, () => {}, options)
    getHotkeyManager().register(hotkey, () => {}, options)
  }

  it.each([
    [
      'a duplicate chord',
      conflict('Mod+S'),
      "[hotkeys] 'Mod+S' is already registered",
    ],
    [
      'a duplicate sequence',
      conflict(['G', 'G']),
      "[hotkeys] 'G G' is already registered",
    ],
    [
      'an unknown modifier',
      () => assertValidHotkey('Ctl+K'),
      "[hotkeys] Invalid hotkey 'Ctl+K': unknown-modifier 'Ctl'",
    ],
    [
      'an empty hotkey',
      () => assertValidHotkey(''),
      "[hotkeys] Invalid hotkey '': empty",
    ],
    [
      'a code in the key field',
      () => parseHotkey({ key: '[KeyS]' } as never),
      "[hotkeys] Put '[KeyS]' in the code field, not key",
    ],
  ])('names the problem for %s', (_, run, expected) => {
    let message = ''
    try {
      run()
    } catch (error) {
      message = (error as Error).message
    }
    expect(message).toBe(expected)
  })
})

describe('findHotkeyConflicts edge cases', () => {
  it('finds nothing for an empty sequence', () => {
    getHotkeyManager().register('K', () => {})
    expect(findHotkeyConflicts([] as never)).toEqual([])
  })

  it('throws for an invalid candidate while nothing is registered', () => {
    expect(() => findHotkeyConflicts({ key: '[KeyS]' } as never)).toThrow(
      'code field',
    )
  })

  it('treats a window as overlapping its own document only', () => {
    const frame = document.body.appendChild(document.createElement('iframe'))
    getHotkeyManager().register('K', () => {}, { target: window })
    expect(findHotkeyConflicts('K', { target: document })).toHaveLength(1)
    expect(findHotkeyConflicts('K', { target: window })).toHaveLength(1)
    expect(
      findHotkeyConflicts('K', { target: frame.contentDocument! }),
    ).toEqual([])
  })

  it('applies a custom exclusion to the registration view', () => {
    const handle = getHotkeyManager().register('K', () => {})
    const exclude = vi.fn(({ id }: { id: string }) => id === handle.id)
    expect(findHotkeyConflicts('K', { exclude })).toEqual([])
    expect(exclude).toHaveBeenCalledOnce()
  })
})

describe('published app hotkeys', () => {
  const appHotkeys = defineAppHotkeys({ save: { hotkey: 'Mod+S' } })

  it('publishes a store and removes it on dispose', () => {
    const { store, dispose } = provideAppHotkeys(appHotkeys)
    expect(getHotkeyManager().appHotkeys.state).toBe(store)
    dispose()
    expect(getHotkeyManager().appHotkeys.state).toBeNull()
  })

  it('keeps a newer store when an older one is disposed', () => {
    const { dispose } = provideAppHotkeys(appHotkeys)
    const newer = new AppHotkeysStore(appHotkeys)
    const disposeNewer = publishAppHotkeysStore(newer)
    dispose()
    expect(getHotkeyManager().appHotkeys.state).toBe(newer)
    disposeNewer()
    expect(getHotkeyManager().appHotkeys.state).toBeNull()
  })
})
