// Re-export everything from the core package
export * from '@tanstack/hotkeys'

// Provider
export * from './hotkeys-provider'

// Angular-specific primitives
export * from './injectHotkey'
export * from './injectHotkeys'
export * from './injectHeldKeys'
export * from './injectHeldKeyCodes'
export * from './injectKeyHold'
export * from './injectKeyLockState'
export * from './injectHotkeyRecorder'
export * from './injectHotkeyRegistrations'
export * from './injectHotkeyScopesState'
export * from './injectHotkeyHint'
export * from './injectHotkeyHints'
export * from './injectHotkeyHintMode'
export * from './injectSuspendCharacterKeys'
export * from './injectAppHotkeys'
export * from './injectFormatForDisplay'
export * from './injectFormatForAria'
// Replaces the core export, to point components to `injectFormatForDisplay`
export { formatForDisplay } from './formatForDisplay'
export { formatForAria } from './formatForAria'
export * from './injectKeyboardLayout'
