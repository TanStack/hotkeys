import { useLayoutEffect, useRef } from 'preact/hooks'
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
  useLayoutEffect(() => {
    setting.hold(owner, value)
  }, [setting, value])
  // Apart from the write, so a new value replaces the old one directly.
  useLayoutEffect(() => () => setting.hold(owner, undefined), [setting])
  useLayoutEffect(
    () => (onSet ? setting.onSet(onSet) : undefined),
    [setting, onSet],
  )
}
