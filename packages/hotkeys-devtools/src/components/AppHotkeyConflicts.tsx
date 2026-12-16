import clsx from 'clsx'
import { For, Show, createMemo } from 'solid-js'
import { useHotkeysDevtoolsState } from '../HotkeysContextProvider'
import {
  appHotkeySelectionId,
  describeConflictPlatforms,
} from '../_app-hotkeys'
import { useStyles } from '../styles/use-styles'
import type { AppHotkeyConflictEntry } from '../_app-hotkeys'

type SetSelectedId = (id: string | null) => void

const NO_CONFLICTS: ReadonlyArray<AppHotkeyConflictEntry> = []

/** The app hotkey's name, or its id without one. */
function useAppHotkeyName() {
  const state = useHotkeysDevtoolsState()
  return (id: string) =>
    state.appHotkeyById().get(id)?.appHotkey.meta?.name ?? id
}

/** An app hotkey's name, as a button that selects it. */
function AppHotkeyLink(props: { id: string; setSelectedId: SetSelectedId }) {
  const styles = useStyles()
  const state = useHotkeysDevtoolsState()
  const nameOf = useAppHotkeyName()
  return (
    <button
      type="button"
      class={styles().linkButton}
      title={props.id}
      onClick={(event) => {
        // A row around the link would select itself instead.
        event.stopPropagation()
        // A registered app hotkey selects its registration.
        const item = state.appHotkeyById().get(props.id)
        props.setSelectedId(
          item?.registrations[0]?.id ?? appHotkeySelectionId(props.id),
        )
      }}
    >
      {nameOf(props.id)}
    </button>
  )
}

/**
 * Every pair of app hotkeys that collide on some platform, above the list.
 * Renders nothing without conflicts.
 */
export function AppHotkeyConflictList(props: { setSelectedId: SetSelectedId }) {
  const styles = useStyles()
  const state = useHotkeysDevtoolsState()
  return (
    <Show when={state.appHotkeyConflicts().length > 0}>
      <div data-app-hotkey-conflicts>
        <div class={styles().panelHeader}>
          App hotkey conflicts ({state.appHotkeyConflicts().length})
        </div>
        <div class={styles().appConflictList}>
          <For each={state.appHotkeyConflicts()}>
            {(pair) => (
              <div class={styles().issueItem} data-app-hotkey-conflict>
                <AppHotkeyLink
                  id={pair.ids[0]}
                  setSelectedId={props.setSelectedId}
                />{' '}
                and{' '}
                <AppHotkeyLink
                  id={pair.ids[1]}
                  setSelectedId={props.setSelectedId}
                />{' '}
                collide on {describeConflictPlatforms(pair.platforms)}
              </div>
            )}
          </For>
        </div>
      </div>
    </Show>
  )
}

/**
 * The app hotkeys one app hotkey collides with. The list changes only when
 * the app hotkeys do, so its rows stay put while hotkeys fire.
 */
function useConflictsOf(id: () => string) {
  const state = useHotkeysDevtoolsState()
  return createMemo(
    () => state.appHotkeyConflictsById().get(id()) ?? NO_CONFLICTS,
  )
}

/** The app hotkeys one app hotkey collides with, in its details. */
export function AppHotkeyConflictsSection(props: {
  id: string
  setSelectedId: SetSelectedId
}) {
  const styles = useStyles()
  const conflicts = useConflictsOf(() => props.id)
  return (
    <Show when={conflicts().length > 0}>
      <div class={styles().detailSection}>
        <div class={styles().detailSectionHeader}>
          App hotkey conflicts ({conflicts().length})
        </div>
        <div class={styles().conflictList}>
          <For each={conflicts()}>
            {(conflict) => (
              <div class={styles().issueItem} data-app-hotkey-conflict>
                Collides with{' '}
                <AppHotkeyLink
                  id={conflict.other}
                  setSelectedId={props.setSelectedId}
                />{' '}
                on {describeConflictPlatforms(conflict.platforms)}
              </div>
            )}
          </For>
        </div>
      </div>
    </Show>
  )
}

/** A row badge for an app hotkey that collides with another. */
export function AppHotkeyConflictBadge(props: { id: string }) {
  const styles = useStyles()
  const conflicts = useConflictsOf(() => props.id)
  const nameOf = useAppHotkeyName()
  return (
    <Show when={conflicts().length > 0}>
      <span
        class={clsx(styles().badge, styles().badgeConflict, styles().tooltip)}
        data-app-conflict
      >
        conflict
        <span class={styles().tooltipText} data-tooltip>
          This app hotkey collides with{' '}
          {conflicts()
            .map((conflict) => nameOf(conflict.other))
            .join(', ')}
          . Select it to see the platforms
        </span>
      </span>
    </Show>
  )
}
