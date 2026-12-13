'use client'

import { useRef } from 'react'
import { useIsomorphicLayoutEffect } from './_useIsomorphicLayoutEffect'
import type { HotkeySetting } from '@tanstack/hotkeys'

/**
 * Writes a provider prop to an app-wide setting while mounted, and calls
 * `onSet` after the setter changes it. An `undefined` value writes nothing.
 */
export function useProviderSetting<T>(
  setting: HotkeySetting<T>,
  value: T | undefined,
  onSet: ((value: T) => void) | undefined,
): void {
  // Identifies this provider's write.
  const owner = useRef(null)
  useIsomorphicLayoutEffect(() => {
    setting.hold(owner, value)
  }, [setting, value])
  // Apart from the write, so a new value replaces the old one directly.
  useIsomorphicLayoutEffect(
    () => () => setting.hold(owner, undefined),
    [setting],
  )
  useIsomorphicLayoutEffect(
    () => (onSet ? setting.onSet(onSet) : undefined),
    [setting, onSet],
  )
}
