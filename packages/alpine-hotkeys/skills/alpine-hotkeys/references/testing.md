# Testing hotkeys

- **Pin the platform.** Test DOMs do not report a real OS (`happy-dom` on macOS detects `'windows'`), so `Mod` behaves inconsistently across machines. Pass `platform: 'mac'` (or `'windows'` / `'linux'`) in the provider's `defaultOptions` or on the hotkey.
- **Reset singletons between tests.** Call `HotkeyManager.resetInstance()` (and `KeyStateTracker.resetInstance()` for held-key or lock-state tests) in `afterEach`, so registrations and scopes from failed tests do not leak.
- **Dispatch realistic `KeyboardEvent`s.** Use `new KeyboardEvent('keydown', { key: 's', code: 'KeyS', metaKey: true, bubbles: true, cancelable: true })`. Physical bindings like `[KeyS]` match `code`. Assert `event.defaultPrevented` to verify browser defaults were blocked.
- **Focus the target before dispatching.** For element-targeted hotkeys or input-filtering tests, focus the element and dispatch on it with `bubbles: true`.
- **Press before releasing for `keyup`.** A `eventType: 'keyup'` hotkey only fires for the release of a press it saw, so dispatch `keydown` before `keyup`.
- **Simulate repeat and sequence timeouts.** Dispatch with `repeat: true` to test auto-repeat (ignored by `requireReset: true` chords and never advances sequences). A `keydown` without `repeat` counts as a fresh press. Use fake timers to test sequence `timeout` (1000 ms default).
- **Testing lock keys in `happy-dom`.** `KeyStateTracker` reads `CapsLock`/`NumLock`/`ScrollLock` only from trusted events, and `happy-dom` ignores `modifierCapsLock` in event init. Define `isTrusted: true` and an own `getModifierState` on the event before dispatching (note real browsers do not allow redefining `isTrusted`).
