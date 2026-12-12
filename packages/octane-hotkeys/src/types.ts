import type {
  CustomHotkeyActions,
  CustomHotkeys,
  Hotkey,
  HotkeyRecorderActions,
  HotkeyRecorderState,
} from '@tanstack/hotkeys'

/** Recording state and controls owned by the containing component. */
export interface OctaneHotkeyRecorder<THotkey extends Hotkey = Hotkey>
  extends HotkeyRecorderState<THotkey>, HotkeyRecorderActions {}

/** Custom hotkey state and actions returned by `useCustomHotkeys`. */
export interface UseCustomHotkeysResult extends CustomHotkeyActions {
  /** The user's hotkeys that differ from the defaults. */
  customHotkeys: CustomHotkeys
}
