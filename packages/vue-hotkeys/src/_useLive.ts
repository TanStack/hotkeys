import {
  getCurrentInstance,
  getCurrentScope,
  onActivated,
  onDeactivated,
  ref,
} from 'vue'
import type { ComponentInternalInstance, Ref } from 'vue'

/**
 * The component whose lifecycle a composable called now follows, or `null`.
 * A component is also current while it creates a Pinia store, or runs any
 * other detached scope, but what is made there outlives the component.
 */
export function getOwnerInstance(): ComponentInternalInstance | null {
  const instance = getCurrentInstance()
  if (!instance) return null
  // Vue's types leave out `parent` and the instance's `scope`.
  const own = (instance as any).scope
  let scope: any = getCurrentScope()
  // Vue 3.6 drops `parent` and `detached`, so there every scope counts as the
  // component's.
  if (!scope || !('detached' in scope)) return instance
  while (scope && scope !== own && !scope.detached) scope = scope.parent
  return scope === own ? instance : null
}

/**
 * Whether the component is shown. A component in a page cached by
 * `<KeepAlive>` is not live while the page is hidden. Always true outside a
 * component, where the hooks would warn.
 */
export function useLive(): Readonly<Ref<boolean>> {
  const live = ref(true)
  if (getOwnerInstance()) {
    onActivated(() => (live.value = true))
    onDeactivated(() => (live.value = false))
  }
  return live
}
