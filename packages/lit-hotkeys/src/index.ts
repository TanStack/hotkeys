// Re-export everything from the core package
export * from '@tanstack/hotkeys'

// Lit-specific exports
export * from './decorators'
// Replaces the core `hotkey` helper with the method decorator of the same
// name. Import the helper from `@tanstack/hotkeys`.
export { hotkey } from './decorators'
export * from './controllers'
// Replaces the core export, to point elements to the controller
export { formatForDisplay } from './format-for-display'
export { formatForAria } from './format-for-aria'
