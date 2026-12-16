export * from '@tanstack/hotkeys'

export * from './createHotkeysScope'
export * from './defineHotkeyEntry'
// Replaces the core export, to point components to the scope's function
export { formatForDisplay } from './formatForDisplay'
export { formatForAria } from './formatForAria'
export * from './hotkeysPlugin'
export { hotkeyDirective } from './hotkeyDirective'
export { createHotkeyRecorder } from './createHotkeyRecorder'
export * from './hotkeyRecorderPlugin'

export * from './types'
