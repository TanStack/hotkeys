import { describe, expect, it } from 'vitest'
import { formatForDisplay } from '../src'
import { prepareHotkeyDefinitions } from '../src/adapter'

// Safari before 15.4 and older Android WebViews do not have Object.hasOwn.
// Vitest uses it too, so remove it only while our code runs.
function withoutObjectHasOwn<T>(run: () => T): T {
  const objectHasOwn = Object.hasOwn
  // @ts-expect-error removing it on purpose
  delete Object.hasOwn
  try {
    return run()
  } finally {
    Object.hasOwn = objectHasOwn
  }
}

describe('without Object.hasOwn', () => {
  it('prepares hotkey definitions', () => {
    const [definition] = withoutObjectHasOwn(() =>
      prepareHotkeyDefinitions([
        { hotkey: 'K', callback: () => {}, options: { target: null } },
      ]),
    )
    expect(definition!.options).toEqual({ target: null })
  })

  it('formats hotkeys for display', () => {
    expect(
      withoutObjectHasOwn(() => formatForDisplay('[KeyA]', { keyLabels: {} })),
    ).toBe('A')
  })
})
