import { useStyles } from '../styles/use-styles'
import type { HotkeyRegistrationView } from '@tanstack/hotkeys'

type ActionButtonsProps = {
  registration: HotkeyRegistrationView
}

export function ActionButtons(props: ActionButtonsProps) {
  const styles = useStyles()

  return (
    <div class={styles().actionsRow}>
      {/* trigger() checks `enabled` itself, including a getter whose result
          changed since this view was made, and does nothing while disabled. */}
      <button
        class={styles().actionButton}
        onMouseDown={() => props.registration.trigger()}
      >
        <span class={styles().actionDotGreen} />
        Trigger
      </button>
    </div>
  )
}
