import {
  DEFAULT_SEQUENCE_TIMEOUT,
  detectPlatform,
  formatForDisplay,
  isPlatformHotkeys,
  normalizeHotkey,
  parseHotkey,
  resolveHotkeyAlternates,
} from '@tanstack/hotkeys'
import clsx from 'clsx'
import { For, Show, createMemo } from 'solid-js'
import { useHotkeysDevtoolsState } from '../HotkeysContextProvider'
import { describeHotkeyIssues } from '../_issues'
import {
  PLATFORM_ROWS,
  differsByPlatform,
  listedByPlatform,
  platformLabel,
  shownHotkey,
} from '../_platforms'
import {
  formatRegistration,
  getBindingKind,
  useRegistrationConflicts,
} from '../_registrations'
import { describeSuspension, getScopeStatus } from '../_scopes'
import { getTargetSelector } from '../_targets'
import { effectiveSequenceMatchedSteps } from '../sequence-progress'
import { useStyles } from '../styles/use-styles'
import { ActionButtons } from './ActionButtons'
import { AppHotkeyConflictsSection } from './AppHotkeyConflicts'
import { KeyboardLayoutDetails } from './KeyboardLayoutDetails'
import type {
  AppHotkeyListItem,
  ConflictBehavior,
  Hotkey,
  HotkeyChordRegistrationView,
  HotkeyPlatform,
  HotkeyRegistrationView,
  HotkeySequenceRegistrationView,
  ParsedHotkeyChord,
  PlatformHotkeys,
  Target,
} from '@tanstack/hotkeys'

function KeyBreakdownPlatformTable(props: {
  getParsed: () => ParsedHotkeyChord
  /** Platform used when the parsed hotkey was produced (registration `options.platform`). */
  getCanonicalPlatform: () => HotkeyPlatform
  /**
   * Whether the chord came from a hotkey per platform. Other platforms then
   * have their own entry, so only the registration's platform is shown.
   */
  perPlatform?: boolean
  styles: ReturnType<typeof useStyles>
}) {
  const st = () => props.styles()
  const rows = () =>
    props.perPlatform
      ? PLATFORM_ROWS.filter((row) => row.id === props.getCanonicalPlatform())
      : PLATFORM_ROWS
  return (
    <div class={st().platformBreakdown}>
      <For each={rows()}>
        {(row) => (
          <div class={st().platformBreakdownRow}>
            <span class={st().platformBreakdownLabel}>{row.label}</span>
            <span class={st().platformBreakdownPretty}>
              {formatForDisplay(
                normalizeHotkey(
                  props.getParsed(),
                  props.getCanonicalPlatform(),
                ),
                {
                  platform: row.id,
                },
              )}
            </span>
          </div>
        )}
      </For>
    </div>
  )
}

/** A title for the hotkeys of a hotkey object, by what it varies. */
function entriesTitle(hotkeys: PlatformHotkeys): string {
  return differsByPlatform(hotkeys) ? 'Per platform' : 'Alternates'
}

/** The hotkey and the alternates of each platform in a hotkey object. */
function PlatformEntriesSection(props: {
  title: string
  hotkeys: PlatformHotkeys
  /** The platform in use, which is marked. */
  platform: HotkeyPlatform
  styles: ReturnType<typeof useStyles>
}) {
  const st = () => props.styles()
  const format = (hotkey: Hotkey, platform: HotkeyPlatform) =>
    formatForDisplay(hotkey, { platform, sequenceSeparator: ' → ' })
  const entry = (platform: HotkeyPlatform) => {
    const hotkey = shownHotkey(props.hotkeys, platform)
    return hotkey ? format(hotkey as Hotkey, platform) : 'None'
  }
  const alternates = (platform: HotkeyPlatform) =>
    resolveHotkeyAlternates(props.hotkeys, platform)
      .map((hotkey) => format(hotkey as Hotkey, platform))
      .join(', ')
  return (
    <div class={st().detailSection} data-platform-entries>
      <div class={st().detailSectionHeader}>{props.title}</div>
      <div class={st().platformBreakdown}>
        <For each={PLATFORM_ROWS}>
          {(row) => (
            <div
              class={clsx(
                st().platformBreakdownRow,
                row.id === props.platform && st().platformBreakdownRowCurrent,
              )}
            >
              <span class={st().platformBreakdownLabel}>{row.label}</span>
              {/* One cell: the row is a grid of two columns. */}
              <span class={st().platformBreakdownPretty}>
                {entry(row.id)}
                <Show when={alternates(row.id)}>
                  {(list) => (
                    <span class={st().platformBreakdownLabel}>
                      {' '}
                      also {list()}
                    </span>
                  )}
                </Show>
              </span>
            </div>
          )}
        </For>
      </div>
    </div>
  )
}

/** Readable validation problems, such as a key name in the wrong case. */
function IssuesSection(props: {
  hotkey: Hotkey
  styles: ReturnType<typeof useStyles>
}) {
  const issues = createMemo(() => describeHotkeyIssues(props.hotkey))
  return (
    <Show when={issues().length > 0}>
      <div class={props.styles().detailSection}>
        <div class={props.styles().detailSectionHeader}>
          Issues ({issues().length})
        </div>
        <div class={props.styles().conflictList}>
          <For each={issues()}>
            {(issue) => <div class={props.styles().issueItem}>{issue}</div>}
          </For>
        </div>
      </div>
    </Show>
  )
}

/** The registration's status, for the info grid: a label cell and a value cell. */
function StatusCells(props: {
  registration: HotkeyRegistrationView
  styles: ReturnType<typeof useStyles>
}) {
  return (
    <>
      <div class={props.styles().infoLabel}>Status</div>
      <div class={props.styles().infoValueMono}>
        {props.registration.status}
      </div>
    </>
  )
}

/** Why a registration is suspended, under its info grid. */
function SuspensionNote(props: {
  registration: HotkeyRegistrationView
  styles: ReturnType<typeof useStyles>
}) {
  const state = useHotkeysDevtoolsState()
  return (
    <Show when={describeSuspension(props.registration, state.scopes())}>
      {(reason) => (
        <div class={props.styles().statusNote} data-status-reason>
          {reason()}
        </div>
      )}
    </Show>
  )
}

/** App hotkey conflicts for a registration of an app hotkey. */
function RegistrationAppHotkeyConflicts(props: {
  registration: HotkeyRegistrationView
  setSelectedId: (id: string | null) => void
}) {
  const id = createMemo(() => props.registration.options.appHotkeyId)
  return (
    <Show when={id() !== undefined}>
      <AppHotkeyConflictsSection
        id={id()!}
        setSelectedId={props.setSelectedId}
      />
    </Show>
  )
}

/** What the details panel shows: a live registration, a declared app hotkey, or the keyboard layout. */
export type DetailsSelection =
  | { type: 'registration'; registration: HotkeyRegistrationView }
  | { type: 'appHotkey'; item: AppHotkeyListItem }
  | { type: 'keyboardLayout' }

type DetailsPanelProps = {
  selection: () => DetailsSelection | null
  setSelectedId: (id: string | null) => void
}

function HotkeyDetails(props: {
  registration: HotkeyChordRegistrationView
  getTargetDescription: (t: Target) => string
  setSelectedId: (id: string | null) => void
  styles: ReturnType<typeof useStyles>
}) {
  const state = useHotkeysDevtoolsState()
  const reg = () => props.registration
  const parsed = () => reg().parsedChord
  const conflicts = useRegistrationConflicts(reg)
  const targetConflicts = () => conflicts().overlapping
  const scopeConflicts = () => conflicts().separate
  const allConflicts = () => [...targetConflicts(), ...scopeConflicts()]
  const conflictBehavior = (): ConflictBehavior =>
    reg().options.conflictBehavior ?? 'warn'

  const registrationPlatform = () => reg().options.platform ?? detectPlatform()

  const keyParts = createMemo(() =>
    formatForDisplay(parsed(), {
      platform: registrationPlatform(),
      parts: true,
    }),
  )

  const styles = props.styles

  return (
    <>
      <div class={styles().stateHeader}>
        <div class={styles().stateTitle}>{formatRegistration(reg())}</div>
        <div class={styles().infoGrid}>
          <div class={styles().infoLabel}>ID</div>
          <div class={styles().infoValueMono}>{reg().id}</div>
          <StatusCells registration={reg()} styles={styles} />
          <div class={styles().infoLabel}>Matches</div>
          <div class={styles().infoValueMono}>{getBindingKind(reg())}</div>
          <div class={styles().infoLabel}>Raw</div>
          <div class={styles().infoValueMono}>{reg().hotkey}</div>
          <div class={styles().infoLabel}>Target</div>
          <div class={styles().infoValueMono}>
            {props.getTargetDescription(reg().target)}
          </div>
        </div>
        <SuspensionNote registration={reg()} styles={styles} />
      </div>

      <div class={styles().detailsGrid}>
        <div class={styles().detailSection}>
          <div class={styles().detailSectionHeader}>Key Breakdown</div>
          <div class={styles().keyBreakdownSplitRow}>
            <div class={styles().keyBreakdownSplitLeft}>
              <div class={styles().keyBreakdown}>
                <For each={keyParts()}>
                  {(part, i) => (
                    <>
                      <Show when={i() > 0}>
                        <span class={styles().keyBreakdownPlus}>+</span>
                      </Show>
                      <span class={styles().keyCapLarge}>{part}</span>
                    </>
                  )}
                </For>
              </div>
            </div>
            <span class={styles().keyBreakdownSplitArrow} aria-hidden="true">
              {'->'}
            </span>
            <div class={styles().keyBreakdownSplitRight}>
              <KeyBreakdownPlatformTable
                getParsed={() => parsed()}
                getCanonicalPlatform={registrationPlatform}
                perPlatform={differsByPlatform(reg().platformHotkeys)}
                styles={props.styles}
              />
            </div>
          </div>
        </div>

        <Show when={listedByPlatform(reg().platformHotkeys)}>
          {(hotkeys) => (
            <PlatformEntriesSection
              title={entriesTitle(hotkeys())}
              hotkeys={hotkeys()}
              platform={registrationPlatform()}
              styles={props.styles}
            />
          )}
        </Show>

        <div class={styles().detailSection}>
          <div class={styles().detailSectionHeader}>Actions</div>
          <ActionButtons registration={reg()} />
        </div>

        <div class={styles().detailSection}>
          <div class={styles().detailSectionHeader}>Meta</div>
          <div>
            <div class={styles().optionRow}>
              <span class={styles().optionLabel}>name</span>
              <span class={styles().optionValue}>
                {reg().options.meta?.name ?? '—'}
              </span>
            </div>
            <div class={styles().optionRow}>
              <span class={styles().optionLabel}>description</span>
              <span class={styles().optionValue}>
                {reg().options.meta?.description ?? '—'}
              </span>
            </div>
            <Show
              when={
                reg().options.meta &&
                Object.keys(reg().options.meta!).filter(
                  (k) => k !== 'name' && k !== 'description',
                ).length > 0
              }
            >
              <For
                each={Object.entries(reg().options.meta ?? {}).filter(
                  ([k]) => k !== 'name' && k !== 'description',
                )}
              >
                {([key, value]) => (
                  <div class={styles().optionRow}>
                    <span class={styles().optionLabel}>{key}</span>
                    <span class={styles().optionValue}>{String(value)}</span>
                  </div>
                )}
              </For>
            </Show>
          </div>
        </div>

        <div class={styles().detailSection}>
          <div class={styles().detailSectionHeader}>Options</div>
          <div>
            <div class={styles().optionRow}>
              <span class={styles().optionLabel}>enabled</span>
              <span
                class={
                  reg().status !== 'disabled'
                    ? styles().optionValueTrue
                    : styles().optionValueFalse
                }
              >
                {String(reg().status !== 'disabled')}
              </span>
            </div>
            <div class={styles().optionRow}>
              <span class={styles().optionLabel}>scope</span>
              <span class={styles().optionValue}>
                {reg().options.scope ?? 'global'} (
                {getScopeStatus(
                  reg().options.scope ?? 'global',
                  state.scopes(),
                )}
                )
              </span>
            </div>
            <div class={styles().optionRow}>
              <span class={styles().optionLabel}>eventType</span>
              <span class={styles().optionValue}>
                {reg().options.eventType ?? 'keydown'}
              </span>
            </div>
            <div class={styles().optionRow}>
              <span class={styles().optionLabel}>preventDefault</span>
              <span
                class={
                  reg().options.preventDefault
                    ? styles().optionValueTrue
                    : styles().optionValueFalse
                }
              >
                {reg().options.preventDefault === 'always'
                  ? 'always'
                  : String(!!reg().options.preventDefault)}
              </span>
            </div>
            <div class={styles().optionRow}>
              <span class={styles().optionLabel}>stopPropagation</span>
              <span
                class={
                  reg().options.stopPropagation
                    ? styles().optionValueTrue
                    : styles().optionValueFalse
                }
              >
                {String(!!reg().options.stopPropagation)}
              </span>
            </div>
            <div class={styles().optionRow}>
              <span class={styles().optionLabel}>ignoreInputs</span>
              <span
                class={
                  reg().options.ignoreInputs !== false
                    ? styles().optionValueTrue
                    : styles().optionValueFalse
                }
              >
                {String(reg().options.ignoreInputs ?? 'auto')}
              </span>
            </div>
            <div class={styles().optionRow}>
              <span class={styles().optionLabel}>requireReset</span>
              <span
                class={
                  reg().options.requireReset
                    ? styles().optionValueTrue
                    : styles().optionValueFalse
                }
              >
                {String(!!reg().options.requireReset)}
              </span>
            </div>
            <div class={styles().optionRow}>
              <span class={styles().optionLabel}>conflictBehavior</span>
              <span class={styles().optionValue}>{conflictBehavior()}</span>
            </div>
            <div class={styles().optionRow}>
              <span class={styles().optionLabel}>hasFired</span>
              <span
                class={
                  reg().hasFired
                    ? styles().optionValueTrue
                    : styles().optionValueFalse
                }
              >
                {String(reg().hasFired)}
              </span>
            </div>
          </div>
        </div>

        <IssuesSection hotkey={reg().hotkey} styles={styles} />

        <RegistrationAppHotkeyConflicts
          registration={reg()}
          setSelectedId={props.setSelectedId}
        />

        <Show when={allConflicts().length > 0}>
          <div class={styles().detailSection}>
            <div class={styles().detailSectionHeader}>
              Conflicts ({allConflicts().length})
            </div>
            <div class={styles().conflictList}>
              <For each={targetConflicts()}>
                {(conflict) => {
                  return (
                    <div class={styles().conflictItem}>
                      <span>overlap</span> {conflict.id}:{' '}
                      {formatRegistration(conflict)} (
                      {conflict.options.eventType ?? 'keydown'}) on{' '}
                      {props.getTargetDescription(conflict.target)}
                    </div>
                  )
                }}
              </For>
              <For each={scopeConflicts()}>
                {(conflict) => (
                  <div class={styles().conflictItemScope}>
                    <span>scope</span> {conflict.id}:{' '}
                    {formatRegistration(conflict)} (
                    {conflict.options.eventType ?? 'keydown'}) on{' '}
                    {props.getTargetDescription(conflict.target)}
                  </div>
                )}
              </For>
            </div>
          </div>
        </Show>
      </div>
    </>
  )
}

function SequenceDetails(props: {
  registration: HotkeySequenceRegistrationView
  state: ReturnType<typeof useHotkeysDevtoolsState>
  getTargetDescription: (t: Target) => string
  setSelectedId: (id: string | null) => void
  styles: ReturnType<typeof useStyles>
}) {
  const reg = () => props.registration
  const liveReg = createMemo((): HotkeySequenceRegistrationView => {
    const live = props.state.registrations().find((r) => r.id === reg().id)
    return live?.kind === 'sequence' ? live : reg()
  })
  const matchedSteps = createMemo(() =>
    effectiveSequenceMatchedSteps(liveReg(), props.state.sequenceProgressNow()),
  )
  const conflicts = useRegistrationConflicts(liveReg)
  const targetConflicts = () => conflicts().overlapping
  const scopeConflicts = () => conflicts().separate
  const allConflicts = () => [...targetConflicts(), ...scopeConflicts()]
  const conflictBehavior = (): ConflictBehavior =>
    liveReg().options.conflictBehavior ?? 'warn'

  const sequenceCanonicalPlatform = createMemo(
    () => liveReg().options.platform ?? detectPlatform(),
  )

  const styles = props.styles

  return (
    <>
      <div class={styles().stateHeader}>
        <div class={styles().stateTitle}>
          <For each={liveReg().hotkey}>
            {(step, i) => (
              <span>
                <Show when={i() > 0}> </Show>
                <span
                  class={
                    i() < matchedSteps()
                      ? styles().sequenceStepMatched
                      : undefined
                  }
                >
                  {formatForDisplay(step, {
                    platform: sequenceCanonicalPlatform(),
                  })}
                </span>
              </span>
            )}
          </For>
        </div>
        <div class={styles().infoGrid}>
          <div class={styles().infoLabel}>ID</div>
          <div class={styles().infoValueMono}>{liveReg().id}</div>
          <StatusCells registration={liveReg()} styles={styles} />
          <div class={styles().infoLabel}>Matches</div>
          <div class={styles().infoValueMono}>{getBindingKind(liveReg())}</div>
          <div class={styles().infoLabel}>Raw</div>
          <div class={styles().infoValueMono}>
            {liveReg().hotkey.join(' → ')}
          </div>
          <div class={styles().infoLabel}>Sequence</div>
          <div class={styles().infoValueMono}>
            <For each={liveReg().hotkey}>
              {(step, i) => (
                <span>
                  <Show when={i() > 0}> </Show>
                  <span
                    class={
                      i() < matchedSteps()
                        ? styles().sequenceStepMatched
                        : undefined
                    }
                  >
                    {formatForDisplay(step, {
                      platform: sequenceCanonicalPlatform(),
                    })}
                  </span>
                </span>
              )}
            </For>
          </div>
          <div class={styles().infoLabel}>Target</div>
          <div class={styles().infoValueMono}>
            {props.getTargetDescription(liveReg().target)}
          </div>
        </div>
        <SuspensionNote registration={liveReg()} styles={styles} />
      </div>

      <div class={styles().detailsGrid}>
        <div class={styles().detailSection}>
          <div class={styles().detailSectionHeader}>Key Breakdown</div>
          <div class={styles().keyBreakdown}>
            <For each={liveReg().hotkey}>
              {(step, i) => (
                <>
                  <Show when={i() > 0}>
                    <span class={styles().keyBreakdownPlus}>→</span>
                  </Show>
                  <span
                    class={clsx(
                      styles().keyCapLarge,
                      i() < matchedSteps() && styles().keyCapLargeInProgress,
                    )}
                  >
                    {formatForDisplay(step, {
                      platform: sequenceCanonicalPlatform(),
                    })}
                  </span>
                </>
              )}
            </For>
          </div>

          <div class={styles().keyBreakdownSubHeader}>Each chord</div>
          <For each={liveReg().hotkey}>
            {(step, stepIdx) => {
              const stepParsed = () =>
                parseHotkey(step, sequenceCanonicalPlatform())
              const stepParts = () =>
                formatForDisplay(stepParsed(), {
                  platform: sequenceCanonicalPlatform(),
                  parts: true,
                })
              return (
                <div class={styles().sequenceChordDetail}>
                  <div class={styles().keyBreakdownSubHeader}>
                    Step {stepIdx() + 1} —{' '}
                    {stepParsed().code !== undefined ? 'Code' : 'Key'}
                  </div>
                  <div class={styles().keyBreakdownSplitRow}>
                    <div class={styles().keyBreakdownSplitLeft}>
                      <div class={styles().keyBreakdown}>
                        <For each={stepParts()}>
                          {(part, i) => (
                            <>
                              <Show when={i() > 0}>
                                <span class={styles().keyBreakdownPlus}>+</span>
                              </Show>
                              <span class={styles().keyCapLarge}>{part}</span>
                            </>
                          )}
                        </For>
                      </div>
                    </div>
                    <span
                      class={styles().keyBreakdownSplitArrow}
                      aria-hidden="true"
                    >
                      {'->'}
                    </span>
                    <div class={styles().keyBreakdownSplitRight}>
                      <KeyBreakdownPlatformTable
                        getParsed={stepParsed}
                        getCanonicalPlatform={() => sequenceCanonicalPlatform()}
                        perPlatform={differsByPlatform(
                          liveReg().platformHotkeys,
                        )}
                        styles={props.styles}
                      />
                    </div>
                  </div>
                </div>
              )
            }}
          </For>
        </div>

        <Show when={listedByPlatform(liveReg().platformHotkeys)}>
          {(hotkeys) => (
            <PlatformEntriesSection
              title={entriesTitle(hotkeys())}
              hotkeys={hotkeys()}
              platform={sequenceCanonicalPlatform()}
              styles={props.styles}
            />
          )}
        </Show>

        <div class={styles().detailSection}>
          <div class={styles().detailSectionHeader}>Actions</div>
          <ActionButtons registration={liveReg()} />
        </div>

        <div class={styles().detailSection}>
          <div class={styles().detailSectionHeader}>Meta</div>
          <div>
            <div class={styles().optionRow}>
              <span class={styles().optionLabel}>name</span>
              <span class={styles().optionValue}>
                {liveReg().options.meta?.name ?? '—'}
              </span>
            </div>
            <div class={styles().optionRow}>
              <span class={styles().optionLabel}>description</span>
              <span class={styles().optionValue}>
                {liveReg().options.meta?.description ?? '—'}
              </span>
            </div>
            <Show
              when={
                liveReg().options.meta &&
                Object.keys(liveReg().options.meta!).filter(
                  (k) => k !== 'name' && k !== 'description',
                ).length > 0
              }
            >
              <For
                each={Object.entries(liveReg().options.meta ?? {}).filter(
                  ([k]) => k !== 'name' && k !== 'description',
                )}
              >
                {([key, value]) => (
                  <div class={styles().optionRow}>
                    <span class={styles().optionLabel}>{key}</span>
                    <span class={styles().optionValue}>{String(value)}</span>
                  </div>
                )}
              </For>
            </Show>
          </div>
        </div>

        <div class={styles().detailSection}>
          <div class={styles().detailSectionHeader}>Options</div>
          <div>
            <div class={styles().optionRow}>
              <span class={styles().optionLabel}>enabled</span>
              <span
                class={
                  liveReg().status !== 'disabled'
                    ? styles().optionValueTrue
                    : styles().optionValueFalse
                }
              >
                {String(liveReg().status !== 'disabled')}
              </span>
            </div>
            <div class={styles().optionRow}>
              <span class={styles().optionLabel}>scope</span>
              <span class={styles().optionValue}>
                {liveReg().options.scope ?? 'global'} (
                {getScopeStatus(
                  liveReg().options.scope ?? 'global',
                  props.state.scopes(),
                )}
                )
              </span>
            </div>
            <div class={styles().optionRow}>
              <span class={styles().optionLabel}>eventType</span>
              <span class={styles().optionValue}>
                {liveReg().options.eventType ?? 'keydown'}
              </span>
            </div>
            <div class={styles().optionRow}>
              <span class={styles().optionLabel}>timeout</span>
              <span class={styles().optionValue}>
                {liveReg().options.timeout ?? DEFAULT_SEQUENCE_TIMEOUT}ms
              </span>
            </div>
            <div class={styles().optionRow}>
              <span class={styles().optionLabel}>preventDefault</span>
              <span
                class={
                  liveReg().options.preventDefault
                    ? styles().optionValueTrue
                    : styles().optionValueFalse
                }
              >
                {liveReg().options.preventDefault === 'always'
                  ? 'always'
                  : String(!!liveReg().options.preventDefault)}
              </span>
            </div>
            <div class={styles().optionRow}>
              <span class={styles().optionLabel}>stopPropagation</span>
              <span
                class={
                  liveReg().options.stopPropagation
                    ? styles().optionValueTrue
                    : styles().optionValueFalse
                }
              >
                {String(!!liveReg().options.stopPropagation)}
              </span>
            </div>
            <div class={styles().optionRow}>
              <span class={styles().optionLabel}>ignoreInputs</span>
              <span
                class={
                  liveReg().options.ignoreInputs !== false
                    ? styles().optionValueTrue
                    : styles().optionValueFalse
                }
              >
                {String(liveReg().options.ignoreInputs ?? 'auto')}
              </span>
            </div>
            <div class={styles().optionRow}>
              <span class={styles().optionLabel}>conflictBehavior</span>
              <span class={styles().optionValue}>{conflictBehavior()}</span>
            </div>
          </div>
        </div>

        <IssuesSection hotkey={liveReg().hotkey} styles={styles} />

        <RegistrationAppHotkeyConflicts
          registration={liveReg()}
          setSelectedId={props.setSelectedId}
        />

        <Show when={allConflicts().length > 0}>
          <div class={styles().detailSection}>
            <div class={styles().detailSectionHeader}>
              Conflicts ({allConflicts().length})
            </div>
            <div class={styles().conflictList}>
              <For each={targetConflicts()}>
                {(conflict) => {
                  return (
                    <div class={styles().conflictItem}>
                      <span>overlap</span> {conflict.id}:{' '}
                      {formatRegistration(conflict)} (
                      {conflict.options.eventType ?? 'keydown'}) on{' '}
                      {props.getTargetDescription(conflict.target)}
                    </div>
                  )
                }}
              </For>
              <For each={scopeConflicts()}>
                {(conflict) => (
                  <div class={styles().conflictItemScope}>
                    <span>scope</span> {conflict.id}:{' '}
                    {formatRegistration(conflict)} (
                    {conflict.options.eventType ?? 'keydown'}) on{' '}
                    {props.getTargetDescription(conflict.target)}
                  </div>
                )}
              </For>
            </div>
          </div>
        </Show>
      </div>
    </>
  )
}

function AppHotkeyDetails(props: {
  item: AppHotkeyListItem
  setSelectedId: (id: string | null) => void
  styles: ReturnType<typeof useStyles>
}) {
  const styles = props.styles
  const state = useHotkeysDevtoolsState()
  const appHotkey = () => props.item.appHotkey
  const platform = () => state.appHotkeysPlatform()
  // A hotkey per platform shows its entry for the store's platform.
  const format = (hotkey: AppHotkeyListItem['appHotkey']['hotkey']) => {
    const resolved = shownHotkey(hotkey, platform())
    return resolved
      ? formatForDisplay(resolved, {
          sequenceSeparator: ' → ',
          platform: platform(),
        })
      : differsByPlatform(hotkey)
        ? `No hotkey on ${platformLabel(platform())}`
        : 'Unassigned'
  }
  // A custom hotkey replaces the whole object, so the default may be the
  // only one that differs by platform.
  const perPlatform = () => {
    const { hotkey, defaultHotkey } = appHotkey()
    const listed = listedByPlatform(hotkey)
    const listedDefault = listedByPlatform(defaultHotkey)
    return isPlatformHotkeys(listed)
      ? { title: entriesTitle(listed), hotkeys: listed }
      : isPlatformHotkeys(listedDefault)
        ? {
            title: `Default ${entriesTitle(listedDefault).toLowerCase()}`,
            hotkeys: listedDefault,
          }
        : undefined
  }
  const row = (label: string, value: string) => (
    <div class={styles().optionRow}>
      <span class={styles().optionLabel}>{label}</span>
      <span class={styles().optionValue}>{value}</span>
    </div>
  )

  return (
    <>
      <div class={styles().stateHeader}>
        <div class={styles().stateTitle}>{format(appHotkey().hotkey)}</div>
        <div class={styles().infoGrid}>
          <div class={styles().infoLabel}>App hotkey</div>
          <div class={styles().infoValueMono}>{appHotkey().id}</div>
          <div class={styles().infoLabel}>Status</div>
          <div class={styles().infoValueMono}>{props.item.status}</div>
          <div class={styles().infoLabel}>Default</div>
          <div class={styles().infoValueMono}>
            {format(appHotkey().defaultHotkey)}
            {props.item.isCustom ? ' (customized)' : ''}
          </div>
          <div class={styles().infoLabel}>Scope</div>
          <div class={styles().infoValueMono}>
            {appHotkey().scope ?? 'global'}
          </div>
        </div>
      </div>
      <div class={styles().detailsGrid}>
        <Show when={shownHotkey(appHotkey().hotkey, platform())}>
          {(hotkey) => <IssuesSection hotkey={hotkey()} styles={styles} />}
        </Show>
        <AppHotkeyConflictsSection
          id={appHotkey().id}
          setSelectedId={props.setSelectedId}
        />
        <Show when={perPlatform()}>
          {(entries) => (
            <PlatformEntriesSection
              title={entries().title}
              hotkeys={entries().hotkeys}
              platform={platform()}
              styles={styles}
            />
          )}
        </Show>
        <div class={styles().detailSection}>
          <div class={styles().detailSectionHeader}>Meta</div>
          <div>
            <For each={Object.entries(appHotkey().meta ?? {})}>
              {([key, value]) => row(key, String(value))}
            </For>
            <Show when={!appHotkey().meta}>{row('meta', '—')}</Show>
          </div>
        </div>
        <div class={styles().detailSection}>
          <div class={styles().detailSectionHeader}>Declared options</div>
          <div>
            <For each={Object.entries(appHotkey().options ?? {})}>
              {([key, value]) => row(key, String(value))}
            </For>
            <Show when={!appHotkey().options}>{row('options', '—')}</Show>
          </div>
        </div>
      </div>
    </>
  )
}

export function DetailsPanel(props: DetailsPanelProps) {
  const styles = useStyles()
  const state = useHotkeysDevtoolsState()

  // Re-render when a different hotkey is selected; live updates to the same
  // hotkey flow through the props below.
  const selectionKey = createMemo(() => {
    const selection = props.selection()
    if (!selection) return null
    if (selection.type === 'keyboardLayout') return 'layout'
    return selection.type === 'appHotkey'
      ? `app:${selection.item.appHotkey.id}`
      : `${selection.registration.kind}:${selection.registration.id}`
  })
  const appHotkeyItem = () => {
    const selection = props.selection()
    return selection?.type === 'appHotkey' ? selection.item : undefined
  }
  const registration = () => {
    const selection = props.selection()
    return selection?.type === 'registration'
      ? selection.registration
      : undefined
  }

  return (
    <div class={styles().stateDetails}>
      <Show
        when={selectionKey()}
        keyed
        fallback={
          <div class={styles().noSelection}>
            Select a hotkey from the list to view its details
          </div>
        }
      >
        {(key) =>
          key === 'layout' ? (
            <KeyboardLayoutDetails />
          ) : key.startsWith('app:') ? (
            <AppHotkeyDetails
              item={appHotkeyItem()!}
              setSelectedId={props.setSelectedId}
              styles={styles}
            />
          ) : key.startsWith('sequence:') ? (
            <SequenceDetails
              registration={registration() as HotkeySequenceRegistrationView}
              state={state}
              getTargetDescription={getTargetSelector}
              setSelectedId={props.setSelectedId}
              styles={styles}
            />
          ) : (
            <HotkeyDetails
              registration={registration() as HotkeyChordRegistrationView}
              getTargetDescription={getTargetSelector}
              setSelectedId={props.setSelectedId}
              styles={styles}
            />
          )
        }
      </Show>
    </div>
  )
}
