import type {
  AppHotkey,
  CustomHotkeyActions,
  CustomHotkeys,
  HeldModifierOptions,
  Hotkey,
  HotkeyCallback,
  HotkeyCallbackContext,
  HotkeyChord,
  HotkeyChordRecorderOptions,
  HotkeyPlatform,
  HotkeyRecorderActions,
  HotkeyRecorderOptions,
  HotkeyRecorderState,
  HotkeyRegistrationsResult,
  HotkeyScopesState,
  HotkeySequenceRecorderOptions,
  IfTypeParameter,
  IndividualKey,
  KeyboardLayoutMap,
  KnownHotkey,
  LockKey,
  MaybeGetter,
  RegisteredAppHotkeyListItem,
  RegisteredAppHotkeys,
  Target,
  formatForAria,
  formatForDisplay,
} from '@tanstack/hotkeys'
import type {
  AdapterAppHotkeyOptions,
  AdapterCallbackContextFor,
  AdapterCommonOptions,
  AdapterHotkeyDefinition,
  AdapterHotkeyInput,
  AdapterHotkeyOptions,
  AdapterOptionsFor,
  FormatDisplayDefaults,
  HotkeyRecorderDefaults,
} from '@tanstack/hotkeys/adapter'

/** A reactive value. Read `.value` where the framework tracks dependencies. */
export interface AlpineHotkeyState<T> {
  readonly value: T
}

/**
 * The element to listen on. A `null` or `undefined` target skips registration
 * until it is set. Omit `target` for the document.
 */
export type AlpineHotkeyTarget = Target | null

/** One hotkey for `createHotkeys`: a chord, a sequence, or an app hotkey. */
export type AlpineHotkeyDefinition = AdapterHotkeyDefinition<AlpineHotkeyTarget>

/** Options for every kind; each applies to the kinds that support it. */
export type AlpineHotkeyCommonOptions = AdapterCommonOptions<AlpineHotkeyTarget>

/** The options type for a hotkey: chord options for chords, sequence options for sequences. */
export type AlpineHotkeyOptionsFor<T> = AdapterOptionsFor<T, AlpineHotkeyTarget>

/** Call-site options for an app hotkey, typed by its declared default kind. */
export type AlpineAppHotkeyOptions<T extends AppHotkey = AppHotkey> =
  AdapterAppHotkeyOptions<T, AlpineHotkeyTarget>

/** Recording state and controls owned by the containing scope. */
export interface AlpineHotkeyRecorder<THotkey extends Hotkey = Hotkey>
  extends Readonly<HotkeyRecorderState<THotkey>>, HotkeyRecorderActions {}

/** Custom hotkey state and actions. */
export interface AlpineCustomHotkeys extends CustomHotkeyActions {
  /** The user's hotkeys that differ from the defaults. */
  readonly value: CustomHotkeys
}

/** Registers a hotkey: a chord, a sequence, or an app hotkey. */
export interface AlpineCreateHotkey {
  <const T extends AdapterHotkeyInput>(
    hotkey: IfTypeParameter<
      T,
      MaybeGetter<T | null | undefined>,
      KnownHotkey<T, MaybeGetter<T | null | undefined>>
    >,
    callback: HotkeyCallback<
      IfTypeParameter<T, HotkeyCallbackContext, AdapterCallbackContextFor<T>>
    >,
    options?: IfTypeParameter<
      T,
      MaybeGetter<AdapterHotkeyOptions<AlpineHotkeyTarget>>,
      MaybeGetter<
        [T] extends [AppHotkey]
          ? AlpineAppHotkeyOptions<Extract<T, AppHotkey>>
          : AlpineHotkeyOptionsFor<T>
      >
    >,
  ): void
}

/** `$hotkeyRecorder`: creates a recorder; `maxSteps` (default 1) selects chords or sequences. */
export interface AlpineCreateHotkeyRecorder {
  (options: HotkeyChordRecorderOptions): AlpineHotkeyRecorder<HotkeyChord>
  (options: HotkeySequenceRecorderOptions): AlpineHotkeyRecorder
  // Getter overloads list sequences first: TypeScript keeps a lambda's
  // parameter types from the first overload it tries, and sequence types also
  // fit chords.
  (options: () => HotkeySequenceRecorderOptions): AlpineHotkeyRecorder
  (options: () => HotkeyChordRecorderOptions): AlpineHotkeyRecorder<HotkeyChord>
  (options: () => HotkeyRecorderOptions): AlpineHotkeyRecorder
}

/** Registrations and reactive state owned by one Alpine component. */
export interface AlpineHotkeys {
  /**
   * Bind punctuation by character, such as `?` for Help. Use physical codes
   * only for fixed positions.
   *
   * Register one hotkey: a chord such as `'Mod+S'`, a sequence such as
   * `['G', 'G']`, or an app hotkey. Getters track changing hotkeys and options.
   * `undefined`, `null`, or `''` registers nothing, for an optional shortcut.
   */
  createHotkey: AlpineCreateHotkey
  /** Reconcile a list of hotkeys. Definition options override common options. */
  createHotkeys: (
    definitions: MaybeGetter<ReadonlyArray<AlpineHotkeyDefinition>>,
    options?: MaybeGetter<AlpineHotkeyCommonOptions>,
  ) => void
  /** Read held logical key names through `.value`. */
  createHeldKeys: () => AlpineHotkeyState<Array<string>>
  /** Read the mapping of held logical names to physical codes through `.value`. */
  createHeldKeyCodes: () => AlpineHotkeyState<Record<string, string>>
  /** Read whether a key is held through `.value`. Use `createKeyLockState` to check whether Caps Lock is on. */
  createKeyHold: (key: MaybeGetter<IndividualKey>) => AlpineHotkeyState<boolean>
  /**
   * Read whether a lock key, such as Caps Lock, is on through `.value`: `true`
   * when the lock is on, `false` when it is off, or `null`. Pass
   * `'CapsLock'`, `'NumLock'`, or `'ScrollLock'`, or a getter.
   *
   * Lock keys toggle instead of being held, so this reads the lock state that
   * the browser reports on key and mouse events. `.value` is `null` until the
   * user presses a key, clicks, or moves the mouse, after the window loses
   * focus or the page is hidden, and always for Num Lock and Scroll Lock on macOS and iOS.
   *
   * @example
   * ```ts
   * Alpine.data('passwordField', () => {
   *   const hotkeys = createHotkeysScope()
   *   const capsLock = hotkeys.createKeyLockState('CapsLock')
   *
   *   return {
   *     get capsLockOn() {
   *       return capsLock.value === true
   *     },
   *     destroy() {
   *       hotkeys.destroy()
   *     },
   *   }
   * })
   * ```
   *
   * ```html
   * <label x-data="passwordField">
   *   Password
   *   <input type="password" />
   *   <span x-show="capsLockOn" role="status">Caps Lock is on</span>
   * </label>
   * ```
   */
  createKeyLockState: (
    key: MaybeGetter<LockKey>,
  ) => AlpineHotkeyState<boolean | null>
  /**
   * Read whether held modifiers reveal a hotkey through `.value`. No hotkey
   * (`undefined`, `null`, or `''`) is never visible.
   */
  createHotkeyHint: <const T extends AdapterHotkeyInput>(
    hotkey: IfTypeParameter<
      T,
      MaybeGetter<T | null | undefined>,
      KnownHotkey<T, MaybeGetter<T | null | undefined>>
    >,
    options?: MaybeGetter<HeldModifierOptions>,
  ) => AlpineHotkeyState<boolean>
  /** Read mounted registrations in `.hotkeys`. Check `status` for disabled or suspended shortcuts. A core `enabled` getter can change without notifying subscribers. */
  createHotkeyRegistrations: () => HotkeyRegistrationsResult
  /** Read the active, exclusive, allowed, and suspended scopes through `.value`. */
  createHotkeyScopesState: () => AlpineHotkeyState<HotkeyScopesState>
  /**
   * Returns `formatForDisplay` with the scope's `platform` as the default, or
   * the detected platform without one. A `platform` passed to the returned
   * function wins.
   *
   * The scope's `formatForDisplay` defaults, such as `useSymbols` or
   * `keyLabels`, apply to every label. Options passed to the returned
   * function win.
   *
   * Physical bindings such as `[KeyQ]` are labeled with the character the key
   * types for this user in Chromium browsers, once the keyboard layout has
   * loaded. A getter or an `x-text` expression that calls the function runs
   * again when the layout arrives. See `createKeyboardLayout`. A `layoutMap`
   * passed to the returned function wins. To never ask the browser for the
   * layout, set `keyboardLayout: false` in the scope's default options. Firefox
   * and Safari report no layout, so labels there keep the key's US character.
   *
   * Create it once, then call the returned function anywhere.
   *
   * @example
   * ```ts
   * Alpine.data('saveButton', () => {
   *   const hotkeys = createHotkeysScope()
   *   const formatForDisplay = hotkeys.createFormatForDisplay()
   *
   *   return {
   *     get label() {
   *       return formatForDisplay('Mod+S')
   *     },
   *     destroy() {
   *       hotkeys.destroy()
   *     },
   *   }
   * })
   * ```
   */
  createFormatForDisplay: () => typeof formatForDisplay
  /**
   * Returns `formatForAria` with the scope's `platform` as the default, or the
   * detected platform without one. Use its value for `aria-keyshortcuts`, so
   * screen readers announce the shortcut. It returns `undefined` for a
   * multi-step sequence, no hotkey, or a hotkey that can't fire right now (one
   * that is disabled, in a suspended scope, a suspended character key, or not
   * registered), so `x-bind` omits the attribute. An explicit `platform`
   * option wins.
   *
   * Physical bindings such as `[KeyQ]` name the key the user presses in
   * Chromium browsers, once the keyboard layout has loaded, the same way as
   * `createFormatForDisplay`. A `layoutMap` passed to the returned function
   * wins.
   *
   * Create it once, then call the returned function anywhere.
   *
   * @example
   * ```ts
   * Alpine.data('searchButton', () => {
   *   const hotkeys = createHotkeysScope()
   *   const formatForAria = hotkeys.createFormatForAria()
   *
   *   return {
   *     get shortcut() {
   *       return formatForAria('Mod+K')
   *     },
   *     destroy() {
   *       hotkeys.destroy()
   *     },
   *   }
   * })
   * ```
   *
   * ```html
   * <button x-data="searchButton" :aria-keyshortcuts="shortcut">Search</button>
   * ```
   */
  createFormatForAria: () => typeof formatForAria
  /**
   * Read the browser's keyboard layout through `.value`, or `null` until it
   * loads and in browsers that don't report one. The layout maps each physical
   * code to the character it types, such as `KeyQ` to `a` on a French AZERTY
   * keyboard. Only Chromium browsers report one.
   *
   * Creating it is what loads the layout. The layout is read again when the
   * window regains focus, until the scope is destroyed.
   * `createFormatForDisplay` uses it, so you only need it for labels you draw
   * yourself.
   *
   * To never ask the browser for the layout, set `keyboardLayout: false` in
   * the scope's default options. `.value` is then `null`.
   *
   * @example
   * ```ts
   * Alpine.data('moveKeys', () => {
   *   const hotkeys = createHotkeysScope()
   *   const layout = hotkeys.createKeyboardLayout()
   *
   *   return {
   *     label(code: string) {
   *       return (layout.value?.get(code) ?? code).toUpperCase()
   *     },
   *     destroy() {
   *       hotkeys.destroy()
   *     },
   *   }
   * })
   * ```
   */
  createKeyboardLayout: () => AlpineHotkeyState<KeyboardLayoutMap | null>
  /** Read the effective app hotkeys from `provideAppHotkeys` through `.value`. */
  createAppHotkeys: () => AlpineHotkeyState<RegisteredAppHotkeys>
  /** Read all catalog rows through `.value`, including unmounted actions. Each row has `appHotkey` and `status`. */
  createAppHotkeyList: () => AlpineHotkeyState<
    Array<RegisteredAppHotkeyListItem>
  >
  /** Manage shortcut overrides. Pass the recording context to `findConflicts` and `setCustomHotkey`. */
  createCustomHotkeys: () => AlpineCustomHotkeys
  /** Release every registration, subscription, effect, and recorder. Idempotent. */
  destroy: () => void
}

/** Shared defaults; call-specific options take precedence. */
export interface DefaultHotkeysOptions {
  /**
   * The user's platform, for labels from `createFormatForDisplay`, hotkeys,
   * and recorders. `hotkey.platform` and `hotkeyRecorder.platform` win.
   * Detected when unset.
   */
  platform?: HotkeyPlatform
  /**
   * Whether labels from `createFormatForDisplay` follow the user's keyboard
   * layout, so `[KeyQ]` reads `A` on a French AZERTY keyboard. The layout
   * loads from the browser when the first `createFormatForDisplay` or
   * `createKeyboardLayout` runs. Only Chromium browsers report one. Set
   * `false` to never ask the browser for it. Default: `true`.
   */
  keyboardLayout?: boolean
  /** Defaults for every hotkey. `requireReset` applies to chords and `timeout` to sequences. */
  hotkey?: AlpineHotkeyCommonOptions
  /** Defaults for every recorder. */
  hotkeyRecorder?: HotkeyRecorderDefaults
  /**
   * Defaults for every label from `createFormatForDisplay`, such as
   * `useSymbols`, `keyLabels`, or `alternatesSeparator`. Options passed to
   * the formatter win.
   */
  formatForDisplay?: FormatDisplayDefaults
}
