import { resolveHotkeys } from './_alternates'
import { setAppHotkeysStoreFactory } from './_app-hotkeys-factory'
import { chordHasKey, hotkeySteps } from './_chord'
import { GLOBAL_SCOPE } from './_constants'
import { canWarn } from './_dev'
import { ownValue } from './_keys'
import { stepsOverlap } from './_steps'
import { createStore } from './_store'
import { HOTKEY_PLATFORMS } from './constants'
import { getHotkeyManager } from './hotkey-manager'
import { areHotkeysEqual } from './match'
import { normalizeHotkey, parseHotkey, simplifyHotkey } from './parse'
import { detectPlatform, isPlatformHotkeys } from './platform'
import { validateHotkey } from './validate'
import type { Store } from './_store'
import type {
  HotkeyChordOptions,
  HotkeyRegistrationStatus,
  HotkeyRegistrationView,
  HotkeySequenceOptions,
} from './hotkey-manager'
import type {
  Hotkey,
  HotkeyChord,
  HotkeyMeta,
  HotkeySequence,
  KnownHotkey,
  PlatformHotkeyEntries,
  PlatformHotkeys,
  RegisterableChordOrSequence,
  RegisterableHotkey,
} from './hotkey.types'
import type { HotkeyPlatform } from './platform'
import type { Register } from './register'

type DeclaredOptionKeys =
  | 'capture'
  | 'conflictBehavior'
  | 'eventType'
  | 'ignoreInputs'
  | 'preventDefault'
  | 'stopPropagation'

/** Declared options for an app hotkey whose default is a chord. */
export type AppHotkeyChordOptions = Pick<
  HotkeyChordOptions,
  DeclaredOptionKeys | 'requireReset'
>

/** Declared options for an app hotkey whose default is a sequence. */
export type AppHotkeySequenceOptions = Pick<
  HotkeySequenceOptions,
  DeclaredOptionKeys | 'timeout'
>

/** Every declared option. Kind-specific options apply only while the effective hotkey has that kind. */
export type AppHotkeyOptions = AppHotkeyChordOptions & AppHotkeySequenceOptions

/**
 * The hotkey of an app hotkey: a chord, a sequence, one of those per
 * platform, or `null` for none. Read every hotkey of one for a platform with
 * `resolveHotkeys`, or its entry alone with `resolvePlatformHotkey`.
 */
export type AppHotkeyBinding = Hotkey | PlatformHotkeys<Hotkey> | null

/** One declaration passed to `defineAppHotkeys`. */
export interface AppHotkeyInput {
  /**
   * Default hotkey: a chord, a sequence, one of those per platform, or `null`
   * for an action without a default.
   */
  hotkey: AppHotkeyBinding
  /** Display metadata for cheat sheets and settings screens. */
  meta?: HotkeyMeta
  /**
   * Scope this hotkey fires in, such as `'editor'`. Overrides the scope of the
   * provider it registers under. App hotkeys in different scopes may share a
   * hotkey; one in the `'global'` scope conflicts with any app hotkey that
   * shares its hotkey.
   */
  scope?: string
  /**
   * Options that describe the hotkey itself. Chord defaults accept
   * `requireReset`; sequence defaults accept `timeout`.
   */
  options?: AppHotkeyOptions
}

/**
 * A declared app hotkey. It never holds a callback: register it with
 * `useHotkey(appHotkey, callback)` or the equivalent adapter API.
 *
 * `TDefault` is the kind of the declared default (`HotkeyChord`,
 * `HotkeySequence`, `PlatformHotkeys` of either, or `null`). Adapters use it
 * to type kind-specific options.
 */
export interface AppHotkey<
  TId extends string = string,
  TDefault extends AppHotkeyBinding = AppHotkeyBinding,
> {
  /** Brand that distinguishes app hotkeys from raw hotkey objects. */
  readonly '~appHotkey': true
  /** Stable id. Saved custom hotkeys are keyed by this value. */
  readonly id: TId
  /**
   * Effective hotkey: the user's custom hotkey, or the default. `null` means
   * unbound. A default declared per platform stays an object here.
   */
  readonly hotkey: AppHotkeyBinding
  /** Hotkey declared in `defineAppHotkeys`. */
  readonly defaultHotkey: TDefault
  readonly meta?: HotkeyMeta
  readonly scope?: string
  readonly options?: AppHotkeyOptions
}

/** A map of app hotkeys keyed by id. */
export type AppHotkeys = Readonly<Record<string, AppHotkey>>

// An array is a sequence even when TypeScript widens it to `string[]`, as
// for an array literal in a conditional expression.
// Arrays, `null` and strings are answered first: reading the entries of
// every declared hotkey tripled the type work of a large declaration.
type AllowedOptions<THotkey> =
  THotkey extends ReadonlyArray<unknown>
    ? AppHotkeySequenceOptions
    : THotkey extends null
      ? AppHotkeyOptions
      : THotkey extends string | UncheckedHotkey
        ? AppHotkeyChordOptions
        : AllowedEntryOptions<PlatformHotkeyEntries<THotkey>>

// Every entry of a hotkey object must take the option, its alternates too,
// so mixed kinds and an object of only `null` take both kinds' options.
type AllowedEntryOptions<TEntry> = [TEntry] extends [never]
  ? AppHotkeyOptions
  : [TEntry] extends [ReadonlyArray<unknown>]
    ? AppHotkeySequenceOptions
    : [Extract<TEntry, ReadonlyArray<unknown>>] extends [never]
      ? AppHotkeyChordOptions
      : AppHotkeyOptions

type StrictOptions<TOptions, TAllowed> = TOptions extends object
  ? { [P in Exclude<keyof TOptions, keyof TAllowed>]: never } & TAllowed
  : TAllowed

declare const uncheckedHotkey: unique symbol

/**
 * A marker in `AppHotkeyDeclaration['hotkey']` that no hotkey value has. A
 * hotkey type that includes it is the constraint itself, seen while the
 * declarations are still being inferred, not a value someone wrote.
 */
interface UncheckedHotkey {
  readonly [uncheckedHotkey]: true
}

/** The entries of a hotkey object before `defineAppHotkeys` checks them. */
type UncheckedPlatformEntries = {
  readonly [K in HotkeyPlatform | 'default']?:
    | string
    | ReadonlyArray<string>
    | null
}

/** A hotkey object before `defineAppHotkeys` checks its entries. */
type UncheckedPlatformHotkeys = UncheckedPlatformEntries & {
  readonly alternates?: ReadonlyArray<
    string | ReadonlyArray<string> | UncheckedPlatformEntries
  >
}

/**
 * The shape of a declaration before `defineAppHotkeys` checks its hotkey and
 * options. `DefinedAppHotkeys` takes a map of these.
 *
 * It names no hotkey type on purpose. While TypeScript infers the
 * declarations, it checks every literal in the call against contextual types
 * built from this shape, and each check walks any union it finds. With the
 * chord union (thousands of members) here, each keystroke in a large
 * declaration took seconds in editors. `ValidatedAppHotkeyInputs` checks each
 * hotkey once the declarations are inferred.
 */
export interface AppHotkeyDeclaration {
  /**
   * Default hotkey: a chord, a sequence, one of those per platform, or `null`
   * for an action without a default.
   */
  hotkey:
    | string
    | ReadonlyArray<string>
    | UncheckedHotkey
    | null
    | UncheckedPlatformHotkeys
  /** Display metadata for cheat sheets and settings screens. */
  meta?: HotkeyMeta
  /**
   * Scope this hotkey fires in, such as `'editor'`. Overrides the scope of the
   * provider it registers under. App hotkeys in different scopes may share a
   * hotkey; one in the `'global'` scope conflicts with any app hotkey that
   * shares its hotkey.
   */
  scope?: string
  /**
   * Options that describe the hotkey itself. Chord defaults accept
   * `requireReset`; sequence defaults accept `timeout`.
   */
  options?: AppHotkeyOptions
}

/**
 * The property docs of a declaration, for hover in editors. Each property is
 * `unknown`, so intersecting it leaves the declaration's types unchanged.
 */
interface AppHotkeyDeclarationDocs {
  /**
   * Default hotkey: a chord, a sequence, one of those per platform, or `null`
   * for an action without a default.
   */
  hotkey?: unknown
  /** Display metadata for cheat sheets and settings screens. */
  meta?: unknown
  /**
   * Scope this hotkey fires in, such as `'editor'`. Overrides the scope of the
   * provider it registers under. App hotkeys in different scopes may share a
   * hotkey; one in the `'global'` scope conflicts with any app hotkey that
   * shares its hotkey.
   */
  scope?: unknown
  /**
   * Options that describe the hotkey itself. Chord defaults accept
   * `requireReset`; sequence defaults accept `timeout`.
   */
  options?: unknown
}

/**
 * Whether a declared hotkey is valid. A string is checked against the chord
 * union and a sequence step by step, which avoids relating each sequence to
 * every chord. The unresolved constraint, seen while the declarations are
 * still being inferred, counts as valid so that contextual types stay free
 * of the hotkey unions.
 */
type IsValidHotkey<THotkey> = [UncheckedHotkey] extends [THotkey]
  ? // `{}` includes the marker too, and nothing else here takes a number.
    [0] extends [THotkey]
    ? false
    : true
  : [THotkey] extends [string | ReadonlyArray<unknown> | null]
    ? IsValidEntry<THotkey>
    : [THotkey] extends [object]
      ? IsValidPlatformHotkeys<THotkey>
      : [THotkey] extends [AppHotkeyBinding]
        ? true
        : false

/** Whether a chord, a sequence, or `null` is valid. */
type IsValidEntry<THotkey> = [THotkey] extends [null]
  ? true
  : [THotkey] extends [string]
    ? [THotkey] extends [HotkeyChord]
      ? true
      : false
    : [THotkey] extends [ReadonlyArray<infer TStep>]
      ? [TStep] extends [HotkeyChord]
        ? true
        : false
      : [THotkey] extends [Hotkey | null]
        ? true
        : false

/**
 * Whether a hotkey object is valid: it names only platforms, `default`, and
 * `alternates`, it has a `default`, every entry is a valid chord, sequence,
 * or `null`, and every alternate is a valid chord, sequence, or object of
 * entries.
 */
type IsValidPlatformHotkeys<THotkey> = [
  // Each member of a union is checked on its own: its keys, its entries, and
  // its alternates.
  THotkey extends unknown ? IsValidPlatformObject<THotkey> : never,
] extends [true]
  ? true
  : false

type IsValidPlatformObject<THotkey> = [keyof THotkey] extends [
  HotkeyPlatform | 'default' | 'alternates',
]
  ? [IsValidPlatformEntries<THotkey>] extends [true]
    ? // An optional property too. `unknown` means the object has none.
      [THotkey] extends [{ alternates?: infer TAlternates }]
      ? [unknown] extends [TAlternates]
        ? true
        : [NonNullable<TAlternates>] extends [never]
          ? true
          : [NonNullable<TAlternates>] extends [ReadonlyArray<infer TAlternate>]
            ? [
                TAlternate extends string | ReadonlyArray<unknown>
                  ? IsValidEntry<TAlternate>
                  : TAlternate extends object
                    ? keyof TAlternate extends HotkeyPlatform | 'default'
                      ? IsValidPlatformEntries<TAlternate>
                      : false
                    : false,
              ] extends [true]
              ? true
              : false
            : false
      : true
    : false
  : false

/** Whether an object has a `default` and only valid entries. */
type IsValidPlatformEntries<THotkey> = [THotkey] extends [{ default: unknown }]
  ? [
      {
        [K in Exclude<keyof THotkey, 'alternates'>]: IsValidEntry<THotkey[K]>
      }[Exclude<keyof THotkey, 'alternates'>],
    ] extends [true]
    ? true
    : false
  : false

/**
 * The kind of a spread-in app hotkey's `hotkey`: its declared kind while it
 * is the unchanged `AppHotkeyBinding`, or the kind of a replacement.
 */
type SpreadInKind<THotkey, TDefault> = [THotkey] extends [null]
  ? null
  : [AppHotkeyBinding] extends [THotkey]
    ? TDefault
    : AppHotkeyDefaultKind<THotkey>

/**
 * Rejects options that do not apply to a declaration's default kind. A
 * spread-in app hotkey keeps its declared kind unless the declaration
 * replaces its `hotkey`, and its unchanged options were checked by its own
 * `defineAppHotkeys` call.
 */
type ValidatedOptions<TInput, THotkey> =
  TInput extends AppHotkey<string, infer TDefault>
    ? [AppHotkeyOptions] extends [NonNullable<TInput['options']>]
      ? unknown
      : {
          options?: StrictOptions<
            TInput['options'],
            AllowedOptions<SpreadInKind<THotkey, TDefault>>
          >
        }
    : {
        options?: StrictOptions<
          TInput extends { options: infer TOptions } ? TOptions : {},
          AllowedOptions<THotkey>
        >
      }

/**
 * Checks each declaration once `T` is inferred. Options must match the
 * default's kind. An invalid hotkey string or step is reported against
 * `Hotkey | null`, which gives TypeScript's "Did you mean" suggestion. Each
 * checked entry is intersected with `AppHotkeyDeclarationDocs` so editors
 * show its property docs on hover.
 *
 * The valid branch repeats the declaration (`T[K]`) rather than its
 * `hotkey` type. Repeating the hotkey type makes TypeScript 5.7 and later
 * intersect two copies of the hotkey unions, which takes seconds and
 * gigabytes for a few dozen entries.
 */
type ValidatedAppHotkeyInputs<T> = {
  [K in keyof T]: T[K] extends { hotkey: infer THotkey }
    ? IsValidHotkey<THotkey> extends true
      ? T[K] & AppHotkeyDeclarationDocs & ValidatedOptions<T[K], THotkey>
      : Omit<T[K], 'hotkey'> & {
          hotkey: InvalidHotkeyFallback<THotkey>
        } & AppHotkeyDeclarationDocs &
          ValidatedOptions<T[K], THotkey>
    : // Reached only on TypeScript before 6.0, which can't infer a declaration
      // with more than a `hotkey` through this type. The message names the
      // cause, where `never` gave "not assignable to type 'never'".
      'defineAppHotkeys needs TypeScript 6.0 or later'
}

/**
 * What an invalid hotkey is checked against, so the error names the hotkey.
 * An object from a variable keeps extra keys, so each key that
 * `PlatformHotkeys` doesn't know becomes `never`, for every member of a union
 * and for each object in `alternates`.
 */
type InvalidHotkeyFallback<THotkey> = (THotkey extends
  | string
  | ReadonlyArray<unknown>
  | null
  ? Hotkey | null
  : PlatformHotkeys<Hotkey>) &
  ([UnknownPlatformKeys<THotkey>] extends [never]
    ? unknown
    : { [P in UnknownPlatformKeys<THotkey>]: never }) &
  // The same for the objects in `alternates`.
  KnownHotkey<Exclude<THotkey, null>, unknown>

type UnknownPlatformKeys<THotkey> = THotkey extends
  | string
  | ReadonlyArray<unknown>
  | null
  ? never
  : Exclude<keyof THotkey, keyof PlatformHotkeys>

/**
 * The kind of a declared default hotkey; a one-step sequence is a chord. A
 * hotkey per platform is `PlatformHotkeys` of the kinds of its entries.
 */
export type AppHotkeyDefaultKind<THotkey> = THotkey extends
  | string
  | ReadonlyArray<unknown>
  | null
  | UncheckedHotkey
  ? AppHotkeyEntryKind<THotkey>
  : PlatformHotkeys<
      [PlatformHotkeyEntries<THotkey>] extends [never]
        ? Hotkey
        : AppHotkeyEntryKind<PlatformHotkeyEntries<THotkey>>
    >

type AppHotkeyEntryKind<THotkey> = THotkey extends null
  ? null
  : THotkey extends readonly [unknown]
    ? HotkeyChord
    : THotkey extends ReadonlyArray<unknown>
      ? HotkeySequence
      : HotkeyChord

/**
 * The app hotkeys returned by `defineAppHotkeys` for a declaration object. An
 * entry that is already an app hotkey, spread in from another
 * `defineAppHotkeys` call, keeps the kind of its default. Spread the results
 * of `defineAppHotkeys`, not app hotkeys read from a store: their `hotkey` is
 * the user's custom hotkey, which would become the new default.
 */
export type DefinedAppHotkeys<T extends Record<string, AppHotkeyDeclaration>> =
  {
    readonly [K in keyof T & string]: AppHotkey<K, DeclaredDefaultKind<T[K]>>
  }

/**
 * The default kind of one declaration. A spread-in app hotkey keeps its own
 * kind unless the declaration replaces its `hotkey`. The hotkey type is read
 * with `infer`: inside the `AppHotkey` branch, `TInput['hotkey']` would be
 * intersected with `Hotkey | null`, and with a generic id, such as
 * `typeof appHotkeys[TId]`, that intersection is too large to represent.
 */
type DeclaredDefaultKind<TInput extends AppHotkeyDeclaration> = TInput extends {
  hotkey: infer THotkey
}
  ? TInput extends AppHotkey<string, infer TDefault>
    ? SpreadInKind<THotkey, TDefault>
    : AppHotkeyDefaultKind<THotkey>
  : never

export type { Register } from './register'

/** The app hotkeys type from `Register`, or a generic map when none is registered. */
export type RegisteredAppHotkeys = Register extends {
  appHotkeys: infer T extends AppHotkeys
}
  ? T
  : AppHotkeys

/** Ids of the registered app hotkeys. */
export type AppHotkeyId = keyof RegisteredAppHotkeys & string

/**
 * The user's hotkeys that differ from the declared defaults, keyed by app
 * hotkey id. This is the shape to save. `null` means the user unbound it.
 */
export type CustomHotkeys<T extends AppHotkeys = RegisteredAppHotkeys> = {
  -readonly [K in keyof T]?: Hotkey | null
}

/**
 * Declares every app hotkey up front, without registering any, so cheat
 * sheets and settings screens can list hotkeys whose components have not
 * mounted. Pass the result to `HotkeysProvider` as `appHotkeys`.
 *
 * Spread the results of other `defineAppHotkeys` calls to combine
 * declarations from several files. To pick declarations at runtime, call
 * `defineAppHotkeys` in each branch: a union of declaration objects doesn't
 * type-check.
 *
 * @example
 * ```ts
 * export const appHotkeys = defineAppHotkeys({
 *   'doc.save': { hotkey: 'Mod+S', meta: { name: 'Save', group: 'Document' } },
 *   'nav.home': { hotkey: ['G', 'H'], meta: { name: 'Go home' }, options: { timeout: 800 } },
 *   'palette.open': { hotkey: null, meta: { name: 'Command palette' } },
 * })
 * ```
 */
export function defineAppHotkeys<
  const T extends Record<string, AppHotkeyDeclaration>,
>(definitions: ValidatedAppHotkeyInputs<T>): DefinedAppHotkeys<T> {
  installAppHotkeysStore()
  const result: Record<string, AppHotkey> = {}
  for (const [id, input] of Object.entries(
    definitions as Record<string, AppHotkeyInput>,
  )) {
    const declared = input.hotkey
    // Kept as an object: the platform is not known at module scope.
    const hotkey = simplifyBinding(declared)
    result[id] = {
      '~appHotkey': true,
      id,
      hotkey,
      defaultHotkey: hotkey,
      meta: input.meta,
      scope: input.scope,
      options: input.options,
    }
  }
  return result as DefinedAppHotkeys<T>
}

/** Collapses the one-step sequences of a hotkey, an entry, or an alternate. */
function simplifyBinding(hotkey: AppHotkeyBinding): AppHotkeyBinding {
  if (!isPlatformHotkeys(hotkey)) return hotkey && simplifyHotkey(hotkey)
  return Object.fromEntries(
    Object.entries(hotkey).map(([key, entry]) => [
      key,
      key === 'alternates'
        ? // Optional, so it can be set to `undefined`.
          (entry as ReadonlyArray<AppHotkeyBinding> | undefined)?.map(
            simplifyBinding,
          )
        : simplifyBinding(entry as Hotkey | null),
    ]),
  ) as unknown as PlatformHotkeys<Hotkey>
}

/**
 * Lets providers in this bundle create stores for app hotkeys.
 * `defineAppHotkeys` calls it. Adapters call it where the declarations can
 * arrive from another bundle, such as from a React Server Component.
 */
export function installAppHotkeysStore(): void {
  setAppHotkeysStoreFactory(
    (appHotkeys, options) => new AppHotkeysStore(appHotkeys, options),
  )
}

/** Whether a value is an app hotkey created by `defineAppHotkeys`. */
export function isAppHotkey(value: unknown): value is AppHotkey {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as { '~appHotkey'?: unknown })['~appHotkey'] === true
  )
}

function hotkeysEqual(
  left: AppHotkeyBinding,
  right: AppHotkeyBinding,
  platform: HotkeyPlatform,
): boolean {
  // With alternates, each hotkey in order.
  const a = resolveHotkeys(left, platform)
  const b = resolveHotkeys(right, platform)
  return (
    a.length === b.length &&
    a.every((hotkey, index) => areHotkeysEqual(hotkey, b[index]!, platform))
  )
}

/** Whether an app hotkey's effective hotkey differs from its default. */
export function isCustomHotkey(
  appHotkey: AppHotkey,
  platform: HotkeyPlatform = detectPlatform(),
): boolean {
  return !hotkeysEqual(appHotkey.hotkey, appHotkey.defaultHotkey, platform)
}

/** Parses a saved custom hotkey. Returns `undefined` when it is not a valid hotkey. */
function parseCustomHotkey(value: unknown): Hotkey | null | undefined {
  if (value === null) return null
  const valid =
    (typeof value === 'string' ||
      (Array.isArray(value) &&
        value.every((step) => typeof step === 'string'))) &&
    validateHotkey(value).valid
  return valid ? simplifyHotkey(value as Hotkey) : undefined
}

/** Applies custom hotkeys to declarations. Unchanged entries keep their identity. */
function applyCustomHotkeys<T extends AppHotkeys>(
  appHotkeys: T,
  customHotkeys: CustomHotkeys<T>,
  previous?: T,
): T {
  const custom = customHotkeys as Record<string, Hotkey | null | undefined>
  const result: Record<string, AppHotkey> = {}
  for (const [id, appHotkey] of Object.entries(appHotkeys)) {
    const hotkey =
      custom[id] === undefined ? appHotkey.defaultHotkey : custom[id]
    const prev = previous?.[id]
    result[id] =
      hotkey === appHotkey.hotkey
        ? appHotkey
        : prev && sameSavedValue(prev.hotkey, hotkey)
          ? prev
          : { ...appHotkey, hotkey }
  }
  return result as T
}

/** Keeps only valid custom hotkeys for known ids and silently drops the rest. */
function sanitizeCustomHotkeys<T extends AppHotkeys>(
  appHotkeys: T,
  saved: unknown,
): CustomHotkeys<T> {
  const result: Record<string, Hotkey | null> = {}
  if (typeof saved !== 'object' || saved === null) return result
  for (const [id, value] of Object.entries(saved)) {
    if (value === undefined) continue
    // Own ids only: saved data can hold names such as toString or __proto__
    if (!Object.hasOwn(appHotkeys, id)) continue
    const hotkey = parseCustomHotkey(value)
    if (hotkey !== undefined) result[id] = hotkey
  }
  return result
}

/** Whether two saved values hold the same data. Nothing saved equals `{}`. */
function sameSavedValue(left: unknown, right: unknown): boolean {
  if (Object.is(left, right)) return true
  if (Array.isArray(left) || Array.isArray(right)) {
    return (
      Array.isArray(left) &&
      Array.isArray(right) &&
      left.length === right.length &&
      left.every((step, i) => Object.is(step, right[i]))
    )
  }
  if (typeof left !== 'object' || typeof right !== 'object') return false
  if (left === null || right === null) return false
  const keys = Object.keys(left)
  return (
    keys.length === Object.keys(right).length &&
    keys.every(
      (key) =>
        Object.hasOwn(right, key) &&
        sameSavedValue(
          (left as Record<string, unknown>)[key],
          (right as Record<string, unknown>)[key],
        ),
    )
  )
}

/** Copies saved custom hotkeys, so later changes made in place are detected. */
function copySavedCustomHotkeys(saved: unknown): unknown {
  if (typeof saved !== 'object' || saved === null) return saved
  const copy: Record<string, unknown> = {}
  for (const [id, value] of Object.entries(saved)) {
    copy[id] = Array.isArray(value) ? [...value] : value
  }
  return copy
}

/** Whether two saved custom hotkeys objects hold the same data. */
function sameSavedCustomHotkeys(left: unknown, right: unknown): boolean {
  // Never passed equals {}. null is a distinct value, so a change to it clears.
  return sameSavedValue(
    left === undefined ? {} : left,
    right === undefined ? {} : right,
  )
}

/** Whether two app hotkeys can apply at the same time. */
function scopesOverlap(
  a: { readonly scope?: string },
  b: { readonly scope?: string },
): boolean {
  const left = a.scope ?? GLOBAL_SCOPE
  const right = b.scope ?? GLOBAL_SCOPE
  return left === GLOBAL_SCOPE || right === GLOBAL_SCOPE || left === right
}

/**
 * The key presses that recorded a hotkey. A recorder passes them to `validate`
 * and `onRecord` as its context, which can be passed on as is.
 */
export interface RecordedKeyPresses {
  /** The key press that recorded a chord. */
  event?: KeyboardEvent
  /** The key press that recorded each step of a sequence. */
  events?: ReadonlyArray<KeyboardEvent>
}

/**
 * Whether two hotkeys collide: at every step they share, the chords are equal
 * or the key press that recorded the left one fires both. One sequence that
 * starts with the other collides too.
 */
function hotkeysOverlap(
  left: Hotkey,
  right: Hotkey,
  platform: HotkeyPlatform,
  events?: ReadonlyArray<KeyboardEvent>,
): boolean {
  return stepsOverlap(
    hotkeySteps(left),
    hotkeySteps(right),
    [platform, platform],
    events,
  )
}

/**
 * A hotkey for `findAppHotkeyConflicts` to check. An app hotkey is one, and
 * so is any object with a `hotkey` typed as a hotkey, such as
 * `RegisterableHotkey`, and an optional `scope`.
 */
export interface AppHotkeyConflictInput {
  /** A chord, a sequence, one of those per platform, or `null` for none. */
  readonly hotkey: RegisterableHotkey | null
  /** Scope it fires in, as for app hotkeys. Defaults to `'global'`. */
  readonly scope?: string
}

/** Options for `findAppHotkeyConflicts`. */
export interface FindAppHotkeyConflictsOptions {
  /** Platforms to check. Defaults to every platform, `HOTKEY_PLATFORMS`. */
  platforms?: ReadonlyArray<HotkeyPlatform>
}

/** Two hotkeys that collide on one platform. */
export interface AppHotkeyConflict<TId extends string = string> {
  /** The platform the two hotkeys collide on. */
  platform: HotkeyPlatform
  /** The two ids, in the order of the record's keys. */
  ids: [TId, TId]
  /**
   * The hotkey of each that collides, normalized for the platform. It is the
   * platform's hotkey or one of its alternates.
   */
  hotkeys: [Hotkey, Hotkey]
}

/**
 * Finds every pair of hotkeys that collide, on each platform. Two hotkeys
 * collide by the rules `setCustomHotkey` enforces: their scopes match or
 * either is `'global'`, and their hotkeys are equal or one sequence starts
 * with the other. Each platform's hotkey and its alternates are checked.
 * It compares the hotkeys as written, as `findConflicts` does without a
 * recorder's `context`, so `'?'` and `'Shift+[Slash]'` don't collide here.
 *
 * It reads no live registrations and needs no DOM, so it fits a unit test.
 * Pass an `AppHotkeysStore`'s `appHotkeys` instead of the declarations to
 * include the hotkeys users customized.
 *
 * @param appHotkeys - App hotkeys, or any record of `{ hotkey, scope }`
 * @param options - The platforms to check
 * @returns Each colliding pair once per platform, in the record's key order.
 * When two hotkeys collide on several hotkeys or alternates, the first is
 * reported.
 *
 * @example
 * ```ts
 * it('declares no conflicting hotkeys', () => {
 *   expect(findAppHotkeyConflicts(appHotkeys)).toEqual([])
 * })
 * ```
 */
export function findAppHotkeyConflicts<TId extends string>(
  appHotkeys: Readonly<Record<TId, AppHotkeyConflictInput>>,
  options: FindAppHotkeyConflictsOptions = {},
): Array<AppHotkeyConflict<TId>> {
  const entries = Object.entries(appHotkeys) as Array<
    [TId, AppHotkeyConflictInput]
  >
  const conflicts: Array<AppHotkeyConflict<TId>> = []
  for (const platform of new Set(options.platforms ?? HOTKEY_PLATFORMS)) {
    const resolved = entries.map(([id, input]) => ({
      id,
      scope: input.scope,
      hotkeys: resolveHotkeys(input.hotkey, platform)
        .map((hotkey: RegisterableChordOrSequence) => ({
          hotkey,
          steps: hotkeySteps(hotkey),
        }))
        // A step without a key never registers, as with `'Foo+S'`.
        .filter(({ steps }) =>
          steps.every((step) => chordHasKey(parseHotkey(step, platform))),
        ),
    }))
    resolved.forEach((left, index) => {
      for (let next = index + 1; next < resolved.length; next++) {
        const right = resolved[next]!
        if (!scopesOverlap(left, right)) continue
        for (const ours of left.hotkeys) {
          const theirs = right.hotkeys.find((other) =>
            stepsOverlap(ours.steps, other.steps, [platform, platform]),
          )
          if (!theirs) continue
          conflicts.push({
            platform,
            ids: [left.id, right.id],
            hotkeys: [
              normalizeHotkey(ours.hotkey, platform),
              normalizeHotkey(theirs.hotkey, platform),
            ],
          })
          break
        }
      }
    })
  }
  return conflicts
}

/**
 * Status of an app hotkey in the running app.
 * - `'active'`: at least one enabled registration
 * - `'suspended'`: has an enabled registration, but none can fire: its scope is
 *   inactive, or it is a character key shortcut while character keys are suspended
 * - `'disabled'`: registered, but every registration is disabled
 * - `'inactive'`: has a hotkey, but nothing has registered it
 * - `'unbound'`: no hotkey assigned, or none for the store's platform
 */
export type AppHotkeyStatus = HotkeyRegistrationStatus | 'inactive' | 'unbound'

/** One row of an app hotkey cheat sheet. */
export interface AppHotkeyListItem<T extends AppHotkey = AppHotkey> {
  appHotkey: T
  status: AppHotkeyStatus
  /** Whether the effective hotkey differs from the declared default. */
  isCustom: boolean
  /** Live registrations of this app hotkey (for example, one per list row). */
  registrations: Array<HotkeyRegistrationView>
}

/** State of an `AppHotkeysStore`. */
export interface AppHotkeysState<T extends AppHotkeys = AppHotkeys> {
  /** Effective app hotkeys: declarations with custom hotkeys applied. */
  appHotkeys: T
  /** The user's hotkeys that differ from the defaults. */
  customHotkeys: CustomHotkeys<T>
}

/** A cheat sheet row for one of the registered app hotkeys. */
export type RegisteredAppHotkeyListItem = AppHotkeyListItem<
  RegisteredAppHotkeys[keyof RegisteredAppHotkeys]
>

/** Actions that change the user's custom hotkeys, as adapters return them. */
export interface CustomHotkeyActions {
  /**
   * Sets the user's hotkey for an app hotkey. `null` unbinds it.
   * Returns conflicting app hotkeys; when any exist, nothing changes. Pass
   * the recorder's `context` for a recorded hotkey, as for `findConflicts`.
   */
  setCustomHotkey: (
    id: AppHotkeyId,
    hotkey: Hotkey | null,
    recordedWith?: RecordedKeyPresses,
  ) => Array<AppHotkey>
  /** Restores the default hotkey for an app hotkey. */
  resetCustomHotkey: (id: AppHotkeyId) => void
  /** Restores every default hotkey. */
  resetCustomHotkeys: () => void
  /**
   * Other app hotkeys that would collide if `id` used `hotkey`. Pass the
   * recorder's `context` for a recorded hotkey: it has the key press, which
   * also finds a hotkey written differently that the same press fires.
   */
  findConflicts: (
    id: AppHotkeyId,
    hotkey: Hotkey,
    recordedWith?: RecordedKeyPresses,
  ) => Array<AppHotkey>
}

/** Options for `AppHotkeysStore`. */
export interface AppHotkeysStoreOptions<T extends AppHotkeys = AppHotkeys> {
  /**
   * The user's saved custom hotkeys. Unknown ids and invalid entries are
   * ignored. Passing a different value to `setOptions` later, such as data
   * that finished loading or another user's data, replaces the current
   * custom hotkeys. `undefined` leaves them unchanged; a change to `null`
   * clears them.
   */
  customHotkeys?: CustomHotkeys<T> | null
  /** Called with the custom hotkeys after every change, ready to save. */
  onCustomHotkeysChange?: (customHotkeys: CustomHotkeys<T>) => void
  /** Platform used to compare hotkeys. Defaults to detection. */
  platform?: HotkeyPlatform
}

/**
 * Holds declared app hotkeys and the user's custom hotkeys. Framework
 * providers create one and expose it through hooks; devtools read it from
 * `HotkeyManager.appHotkeys`.
 *
 * @example
 * ```ts
 * const store = new AppHotkeysStore(appHotkeys, {
 *   customHotkeys: JSON.parse(localStorage.getItem('hotkeys') ?? '{}'),
 *   onCustomHotkeysChange: (custom) =>
 *     localStorage.setItem('hotkeys', JSON.stringify(custom)),
 * })
 * store.setCustomHotkey('doc.save', 'Mod+Shift+S')
 * ```
 */
export class AppHotkeysStore<T extends AppHotkeys = AppHotkeys> {
  readonly store: Store<AppHotkeysState<T>>
  #declarations: T
  #options: AppHotkeysStoreOptions<T>
  /** The `customHotkeys` option last passed in, compared by value. */
  #savedCustomHotkeys: unknown

  constructor(appHotkeys: T, options: AppHotkeysStoreOptions<T> = {}) {
    this.#declarations = appHotkeys
    this.#options = options
    this.#savedCustomHotkeys = copySavedCustomHotkeys(options.customHotkeys)
    const customHotkeys = sanitizeCustomHotkeys(
      appHotkeys,
      options.customHotkeys,
    )
    this.store = createStore<AppHotkeysState<T>>({
      appHotkeys: applyCustomHotkeys(appHotkeys, customHotkeys),
      customHotkeys,
    })
  }

  /** The platform this store compares hotkeys on: the `platform` option, or detection. */
  get platform(): HotkeyPlatform {
    return this.#options.platform ?? detectPlatform()
  }

  /** Effective app hotkeys. */
  get appHotkeys(): T {
    return this.store.state.appHotkeys
  }

  /** The user's hotkeys that differ from the defaults. */
  get customHotkeys(): CustomHotkeys<T> {
    return this.store.state.customHotkeys
  }

  /**
   * Updates options. Providers call it with their props on every update.
   *
   * When `customHotkeys` differs from the value last passed in, it replaces
   * the current custom hotkeys. An equal value, such as the same saved data
   * parsed again, keeps changes the user made since. `undefined` changes
   * nothing, such as while saved data loads; `null` clears them, such as on
   * sign-out. Replacing does not call `onCustomHotkeysChange`, because the
   * data came from the app.
   */
  setOptions(options: AppHotkeysStoreOptions<T>): void {
    const { customHotkeys, ...rest } = options
    const platformChanged =
      'platform' in rest && rest.platform !== this.#options.platform
    this.#options = { ...this.#options, ...rest }
    // `isCustom` in `getList` depends on the platform, so notify subscribers
    // once, after any saved custom hotkeys are applied.
    if (!this.#applySavedCustomHotkeys(customHotkeys) && platformChanged) {
      this.store.setState((state) => ({ ...state }))
    }
  }

  /** Replaces the custom hotkeys with saved data. Returns whether they changed. */
  #applySavedCustomHotkeys(
    customHotkeys: CustomHotkeys<T> | null | undefined,
  ): boolean {
    if (customHotkeys === undefined) return false
    if (sameSavedCustomHotkeys(customHotkeys, this.#savedCustomHotkeys)) {
      return false
    }
    this.#savedCustomHotkeys = copySavedCustomHotkeys(customHotkeys)
    const next = sanitizeCustomHotkeys(this.#declarations, customHotkeys)
    // Compared exactly, not on the current platform, so a binding such as
    // Meta+S stays as saved if the platform changes later.
    if (sameSavedValue(next, this.store.state.customHotkeys)) return false
    this.store.setState(() => ({
      appHotkeys: applyCustomHotkeys(
        this.#declarations,
        next,
        this.store.state.appHotkeys,
      ),
      customHotkeys: next,
    }))
    return true
  }

  /**
   * Replaces the declarations, for example after hot module replacement.
   * Custom hotkeys for ids that still exist are kept.
   */
  setAppHotkeys(appHotkeys: T): void {
    if (appHotkeys === this.#declarations) return
    this.#declarations = appHotkeys
    const customHotkeys = sanitizeCustomHotkeys(
      appHotkeys,
      this.store.state.customHotkeys,
    )
    this.store.setState(() => ({
      appHotkeys: applyCustomHotkeys(appHotkeys, customHotkeys),
      customHotkeys,
    }))
  }

  /** Effective app hotkey for an id, or `undefined` when it is not declared. */
  get(id: string): AppHotkey | undefined {
    const { appHotkeys } = this.store.state
    return ownValue(appHotkeys, id)
  }

  /**
   * Other app hotkeys that would collide if `id` used `hotkey`. App hotkeys
   * collide when their scopes match or either is `'global'`, and their
   * hotkeys are equal or one sequence starts with the other.
   *
   * Pass the recorder's `context` for a recorded hotkey. Two hotkeys written
   * differently can fire for one key press, such as `Shift+[Slash]` recorded
   * by code and a declared `?` on a US keyboard. Only the key press shows that.
   *
   * @example
   * ```ts
   * const recorder = new HotkeyRecorder({
   *   validate: (hotkey, context) =>
   *     store.findConflicts('doc.save', hotkey, context).length === 0 ||
   *     'Already in use',
   *   onRecord: (hotkey, context) =>
   *     store.setCustomHotkey('doc.save', hotkey, context),
   * })
   * ```
   */
  findConflicts(
    id: keyof T & string,
    hotkey: Hotkey,
    recordedWith?: RecordedKeyPresses,
  ): Array<AppHotkey> {
    const self = this.get(id)
    if (!self) return []
    const candidate = simplifyHotkey(hotkey)
    const events =
      recordedWith?.events ?? (recordedWith?.event && [recordedWith.event])
    const platform = this.platform
    return Object.values(this.store.state.appHotkeys).filter((other) => {
      return (
        other.id !== id &&
        scopesOverlap(self, other) &&
        // Its hotkey for the platform, or any of its alternates.
        resolveHotkeys(other.hotkey, platform).some((theirs) =>
          hotkeysOverlap(candidate, theirs, platform, events),
        )
      )
    })
  }

  /**
   * Sets the user's hotkey for an app hotkey. `null` unbinds it. A hotkey
   * equal to the default removes the customization. Pass the recorder's
   * `context` for a recorded hotkey, as for `findConflicts`.
   *
   * @returns Conflicting app hotkeys. When any exist, nothing changes.
   * Nothing changes either for an unknown id or a value that isn't a valid
   * hotkey, such as `''`, and both return an empty array.
   */
  setCustomHotkey(
    id: keyof T & string,
    hotkey: Hotkey | null,
    recordedWith?: RecordedKeyPresses,
  ): Array<AppHotkey> {
    const appHotkey = this.get(id)
    // Loading drops what it can't parse, so refuse to save it
    const next = parseCustomHotkey(hotkey)
    if (!appHotkey || next === undefined) {
      // Dev-only guard: see `canWarn`
      if (canWarn && process.env.NODE_ENV !== 'production') {
        console.warn(
          appHotkey
            ? `[hotkeys] setCustomHotkey('${id}') ignored an invalid hotkey: ${JSON.stringify(hotkey)}`
            : `[hotkeys] setCustomHotkey ignored an unknown app hotkey id: '${id}'`,
        )
      }
      return []
    }
    if (next !== null) {
      const conflicts = this.findConflicts(id, next, recordedWith)
      if (conflicts.length > 0) return conflicts
    }
    const { [id]: _previous, ...rest } = this.store.state
      .customHotkeys as Record<string, Hotkey | null>
    this.#commit(
      (hotkeysEqual(next, appHotkey.defaultHotkey, this.platform)
        ? rest
        : { ...rest, [id]: next }) as CustomHotkeys<T>,
    )
    return []
  }

  /** Restores the default hotkey for an app hotkey. */
  resetCustomHotkey(id: keyof T & string): void {
    const { [id]: _previous, ...rest } = this.store.state
      .customHotkeys as Record<string, Hotkey | null>
    this.#commit(rest as CustomHotkeys<T>)
  }

  /** Restores every default hotkey. */
  resetCustomHotkeys(): void {
    this.#commit({})
  }

  #commit(customHotkeys: CustomHotkeys<T>): void {
    this.store.setState(() => ({
      appHotkeys: applyCustomHotkeys(
        this.#declarations,
        customHotkeys,
        this.store.state.appHotkeys,
      ),
      customHotkeys,
    }))
    this.#options.onCustomHotkeysChange?.(customHotkeys)
  }

  /**
   * Joins app hotkeys with live registrations, in object key order (array index IDs first, in ascending order).
   * Adapters call this with the manager's registration views.
   */
  getList(
    registrations: Iterable<HotkeyRegistrationView>,
  ): Array<AppHotkeyListItem<T[keyof T]>> {
    const byId = new Map<string, Array<HotkeyRegistrationView>>()
    for (const registration of registrations) {
      const id = registration.options.appHotkeyId
      if (id === undefined) continue
      const list = byId.get(id)
      if (list) list.push(registration)
      else byId.set(id, [registration])
    }

    return Object.values(this.store.state.appHotkeys).map((appHotkey) => {
      const registered = byId.get(appHotkey.id) ?? []
      const has = (status: HotkeyRegistrationStatus) =>
        registered.some((r) => r.status === status)
      return {
        appHotkey: appHotkey as T[keyof T],
        status:
          resolveHotkeys(appHotkey.hotkey, this.platform).length === 0
            ? 'unbound'
            : registered.length === 0
              ? 'inactive'
              : has('active')
                ? 'active'
                : has('suspended')
                  ? 'suspended'
                  : 'disabled',
        isCustom: isCustomHotkey(appHotkey, this.platform),
        registrations: registered,
      }
    })
  }
}

/**
 * Returns the provider's version of an app hotkey, so custom hotkeys apply
 * even when a component imports the declaration directly. Falls back to the
 * given app hotkey when no store declares it.
 */
export function resolveAppHotkey(
  appHotkey: AppHotkey,
  store: AppHotkeysStore | null | undefined,
): AppHotkey {
  return store?.get(appHotkey.id) ?? appHotkey
}

/**
 * Options that adapters pass to the manager when registering an app hotkey:
 * declared options, scope, meta, and the app hotkey id. The manager drops options
 * that do not apply to the effective hotkey's kind.
 */
export function getAppHotkeyRegistrationOptions(
  appHotkey: AppHotkey,
): AppHotkeyOptions & {
  meta?: HotkeyMeta
  appHotkeyId: string
  scope?: string
} {
  return {
    ...appHotkey.options,
    // Omitted when undeclared, so the provider's scope applies.
    ...(appHotkey.scope !== undefined && { scope: appHotkey.scope }),
    meta: appHotkey.meta,
    appHotkeyId: appHotkey.id,
  }
}

/**
 * Publishes a provider's store on the HotkeyManager so devtools can list
 * declared hotkeys. Returns a cleanup function that unpublishes it if it is
 * still the published store.
 */
export function publishAppHotkeysStore(store: AppHotkeysStore): () => void {
  const manager = getHotkeyManager()
  manager.appHotkeys.setState(() => store)
  return () => {
    if (manager.appHotkeys.state === store) {
      manager.appHotkeys.setState(() => null)
    }
  }
}

/**
 * Creates an app hotkeys store and publishes it on the HotkeyManager, for
 * adapters without a provider component (such as Lit and Alpine). Hotkey
 * APIs in those adapters resolve app hotkeys and custom hotkeys from the
 * published store. Call it once at startup. Returns the store and a function
 * that unpublishes it.
 *
 * @example
 * ```ts
 * provideAppHotkeys(appHotkeys, {
 *   customHotkeys: JSON.parse(localStorage.getItem('hotkeys') ?? '{}'),
 *   onCustomHotkeysChange: (custom) =>
 *     localStorage.setItem('hotkeys', JSON.stringify(custom)),
 * })
 * ```
 */
export function provideAppHotkeys<T extends AppHotkeys>(
  appHotkeys: T,
  options: AppHotkeysStoreOptions<T> = {},
): { store: AppHotkeysStore<T>; dispose: () => void } {
  const store = new AppHotkeysStore(appHotkeys, options)
  const dispose = publishAppHotkeysStore(store)
  return { store, dispose }
}
