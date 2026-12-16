import type {
  HotkeyRegistrationView,
  HotkeyScopesState,
} from '@tanstack/hotkeys'

/**
 * Whether a scope's hotkeys can fire.
 * - `'exclusive'`: the exclusive scope; other scopes fire only if nested in
 *   it or allowed by it
 * - `'allowed'`: activated, and allowed by the exclusive scope
 * - `'active'`: `'global'` or activated, and not suspended
 * - `'suspended'`: activated, but another scope is exclusive
 * - `'inactive'`: not activated, such as a provider that is not mounted
 */
export type ScopeStatus =
  | 'exclusive'
  | 'allowed'
  | 'active'
  | 'suspended'
  | 'inactive'

export const scopeStatusDescriptions: Record<ScopeStatus, string> = {
  exclusive:
    'Exclusive: only hotkeys in this scope, scopes nested in it, and scopes it allows fire',
  allowed: 'Allowed: the exclusive scope lets hotkeys in this scope fire',
  active: 'Active: hotkeys in this scope fire',
  suspended: 'Suspended: another scope is exclusive',
  inactive: 'Inactive: nothing has activated this scope',
}

export function getScopeStatus(
  scope: string,
  state: HotkeyScopesState,
): ScopeStatus {
  if (scope === state.exclusive) return 'exclusive'
  if (state.allowed.includes(scope)) return 'allowed'
  if (state.suspended.includes(scope)) return 'suspended'
  return scope === 'global' || state.active.includes(scope)
    ? 'active'
    : 'inactive'
}

export interface ScopeGroup {
  scope: string
  status: ScopeStatus
  registrations: Array<HotkeyRegistrationView>
}

/**
 * Groups registrations by scope, highest precedence first: the exclusive
 * scope, other activated scopes from most to least recent, `'global'`, then
 * inactive scopes by name.
 */
export function groupByScope(
  registrations: ReadonlyArray<HotkeyRegistrationView>,
  state: HotkeyScopesState,
): Array<ScopeGroup> {
  const byScope = new Map<string, Array<HotkeyRegistrationView>>()
  for (const registration of registrations) {
    const scope = registration.options.scope ?? 'global'
    const list = byScope.get(scope)
    if (list) list.push(registration)
    else byScope.set(scope, [registration])
  }
  const rank = (scope: string) => {
    if (scope === state.exclusive) return Infinity
    if (scope === 'global') return 0
    return state.active.indexOf(scope) + 1 || -1
  }
  return [...byScope.keys()]
    .sort((a, b) => rank(b) - rank(a) || a.localeCompare(b))
    .map((scope) => ({
      scope,
      status: getScopeStatus(scope, state),
      registrations: byScope.get(scope)!,
    }))
}

/**
 * Why core reports a registration as `'suspended'`:
 * - `'scope-exclusive'`: another scope is exclusive
 * - `'scope-inactive'`: nothing has activated its scope
 * - `'character-keys'`: `suspendCharacterKeys` is on and the hotkey types a
 *   character page-wide, the only other cause core has
 */
export type SuspensionReason =
  | 'scope-exclusive'
  | 'scope-inactive'
  | 'character-keys'

/** Why a registration is suspended, or `undefined` when it isn't. */
export function getSuspensionReason(
  registration: HotkeyRegistrationView,
  state: HotkeyScopesState,
): SuspensionReason | undefined {
  if (registration.status !== 'suspended') return undefined
  const status = getScopeStatus(registration.options.scope ?? 'global', state)
  return status === 'suspended'
    ? 'scope-exclusive'
    : status === 'inactive'
      ? 'scope-inactive'
      : 'character-keys'
}

/** A sentence for why a registration is suspended, or `undefined` when it isn't. */
export function describeSuspension(
  registration: HotkeyRegistrationView,
  state: HotkeyScopesState,
): string | undefined {
  const scope = registration.options.scope ?? 'global'
  switch (getSuspensionReason(registration, state)) {
    case 'scope-exclusive':
      return `The '${state.exclusive}' scope is exclusive, so hotkeys in the '${scope}' scope don't fire.`
    case 'scope-inactive':
      return `Nothing has activated the '${scope}' scope.`
    case 'character-keys':
      return 'suspendCharacterKeys is on, and this hotkey types a character on the whole page.'
    default:
      return undefined
  }
}
