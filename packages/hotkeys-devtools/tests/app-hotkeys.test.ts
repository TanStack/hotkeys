import { describe, expect, it } from 'vitest'
import { describeConflictPlatforms } from '../src/_app-hotkeys'

describe('describeConflictPlatforms', () => {
  it('names each platform with its keys', () => {
    expect(
      describeConflictPlatforms([
        { platform: 'mac', hotkeys: ['⌘ S', '⌘ S'] },
        { platform: 'windows', hotkeys: ['Ctrl+S', 'Ctrl+S'] },
      ]),
    ).toBe('macOS (⌘ S), Windows (Ctrl+S)')
  })

  it('merges platforms with the same keys', () => {
    expect(
      describeConflictPlatforms([
        { platform: 'mac', hotkeys: ['G → I', 'G'] },
        { platform: 'windows', hotkeys: ['G → I', 'G'] },
        { platform: 'linux', hotkeys: ['G → I', 'G'] },
      ]),
    ).toBe('every platform (G → I and G)')
    expect(
      describeConflictPlatforms([
        { platform: 'mac', hotkeys: ['⌘ K', '⌘ K'] },
        { platform: 'windows', hotkeys: ['Ctrl+K', 'Ctrl+K'] },
        { platform: 'linux', hotkeys: ['Ctrl+K', 'Ctrl+K'] },
      ]),
    ).toBe('macOS (⌘ K), Windows and Linux (Ctrl+K)')
  })
})
