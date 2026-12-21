import { createAngularPanel } from '@tanstack/devtools-utils/angular'
import {
  HOTKEYS_DEVTOOLS_DEFAULT_PROPS,
  HotkeysDevtoolsCore,
} from '@tanstack/hotkeys-devtools/production'
import type { HotkeysDevtoolsPanelProps } from '@tanstack/hotkeys-devtools/production'

export interface HotkeysDevtoolsAngularInit extends Partial<HotkeysDevtoolsPanelProps> {}

type AngularPanelRender = (
  inputs: () => HotkeysDevtoolsAngularInit,
  host: HTMLElement,
) => () => void

const [createPanel] = createAngularPanel(HotkeysDevtoolsCore)

// Angular Devtools distinguishes render factories from components by prototype.
export const HotkeysDevtoolsPanel = () => {
  // Typed to match the no-op panel, but the real panel is always a function.
  const render = createPanel() as AngularPanelRender
  return (inputs: () => HotkeysDevtoolsAngularInit, host: HTMLElement) =>
    render(() => {
      const props = inputs()
      return {
        ...props,
        theme: props.theme ?? HOTKEYS_DEVTOOLS_DEFAULT_PROPS.theme,
        devtoolsOpen:
          props.devtoolsOpen ?? HOTKEYS_DEVTOOLS_DEFAULT_PROPS.devtoolsOpen,
      }
    }, host)
}
