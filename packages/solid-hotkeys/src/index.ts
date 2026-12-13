// Re-export everything from the core package
export * from '@tanstack/hotkeys'

// Provider
export * from './HotkeysProvider'

// SolidJS-specific primitives
export * from './createHotkey'
export * from './createHotkeys'
export * from './createHotkeyRecorder'
export * from './createHotkeyRegistrations'
export * from './createHotkeyScopesState'
export * from './createHotkeyHint'
export * from './createHotkeyHints'
export * from './createHotkeyHintMode'
export * from './createSuspendCharacterKeys'
export * from './createFormatForDisplay'
export * from './createFormatForAria'
// Replaces the core export, to point components to the primitive
export { formatForDisplay } from './formatForDisplay'
export { formatForAria } from './formatForAria'
export * from './createKeyboardLayout'
export * from './appHotkeys'
export * from './createHeldKeys'
export * from './createHeldKeyCodes'
export * from './createKeyHold'
export * from './createKeyLockState'
